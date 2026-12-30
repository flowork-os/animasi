import { useRef, useState } from 'react';
import {
  AD_STYLE_DIMS,
  MAX_TOTAL_AD_BILLBOARDS,
  createDefaultAdItem,
  type AdBillboardItem,
  type AdBillboardsConfig,
  type AdFrameStyle,
} from '../../sim/adBillboards.ts';
import { deleteAdMediaBlob, saveAdMediaBlob } from '../../engine/adMediaStore.ts';
import { FRAME_SWATCHES, readMediaDimensions } from './utils.ts';

export function useAdBillboardsActions({
  config,
  remainingSlots,
  onChange,
  onNotify,
}: {
  config: AdBillboardsConfig;
  remainingSlots: number;
  onChange: (next: AdBillboardsConfig) => void;
  onNotify?: (msg: string) => void;
}) {
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);

  const updateItem = (id: string, patch: Partial<AdBillboardItem>) => {
    onChange({
      ...config,
      items: config.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const handleAddText = () => {
    if (remainingSlots <= 0) {
      onNotify?.(`Maksimal ${MAX_TOTAL_AD_BILLBOARDS} plang reklame di peta.`);
      return;
    }
    const nextItem = createDefaultAdItem('text', {
      text: `BRAND ANDA #${config.items.length + 1}`,
      subtext: 'Kunjungi Toko Kami',
      frameColor: FRAME_SWATCHES[config.items.length % FRAME_SWATCHES.length],
    });
    onChange({ ...config, enabled: true, items: [...config.items, nextItem] });
  };

  const handleUploadNew = async (file: File | null, kind: 'image' | 'video') => {
    if (!file) return;
    if (remainingSlots <= 0) {
      onNotify?.(`Maksimal ${MAX_TOTAL_AD_BILLBOARDS} plang reklame di peta.`);
      return;
    }
    setBusy(true);
    try {
      const mediaId = `admedia_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`;
      const dims = await readMediaDimensions(file, kind);
      await saveAdMediaBlob(mediaId, file);
      const cleanName =
        file.name.replace(/\.[^.]+$/, '').slice(0, 40) || (kind === 'video' ? 'Video Iklan' : 'Gambar Iklan');
      const autoStyle: AdFrameStyle =
        dims.width && dims.height
          ? dims.width / dims.height < 0.85
            ? 'totem'
            : dims.width / dims.height >= 2.05
              ? 'billboard'
              : 'videotron'
          : kind === 'video'
            ? 'videotron'
            : 'billboard';
      const nextItem = createDefaultAdItem(kind, {
        text: cleanName,
        mediaId,
        mediaName: file.name,
        mediaMime: file.type || (kind === 'video' ? 'video/mp4' : 'image/png'),
        mediaWidth: dims.width,
        mediaHeight: dims.height,
        style: autoStyle,
        fitMode: 'cover',
        frameColor: kind === 'video' ? '#a855f7' : '#38bdf8',
      });
      onChange({ ...config, enabled: true, items: [...config.items, nextItem] });
      onNotify?.(
        `Reklame ${kind === 'video' ? 'video' : 'gambar'} ditambahkan${dims.width && dims.height ? ` (${dims.width}×${dims.height} px · ${AD_STYLE_DIMS[autoStyle].label})` : ''}.`,
      );
    } catch {
      onNotify?.('Gagal menyimpan file reklame (kapasitas browser penuh?).');
    } finally {
      setBusy(false);
    }
  };

  const handleReplaceMedia = async (file: File | null) => {
    const targetId = replaceTargetRef.current;
    replaceTargetRef.current = null;
    if (!file || !targetId) return;
    const target = config.items.find((it) => it.id === targetId);
    if (!target) return;
    const isVideo = file.type.startsWith('video/');
    setBusy(true);
    try {
      if (target.mediaId) {
        const stillUsed = config.items.some((it) => it.id !== targetId && it.mediaId === target.mediaId);
        if (!stillUsed) await deleteAdMediaBlob(target.mediaId);
      }
      const dims = await readMediaDimensions(file, isVideo ? 'video' : 'image');
      const mediaId = `admedia_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`;
      await saveAdMediaBlob(mediaId, file);
      updateItem(targetId, {
        kind: isVideo ? 'video' : 'image',
        mediaId,
        mediaName: file.name,
        mediaMime: file.type || (isVideo ? 'video/mp4' : 'image/png'),
        mediaWidth: dims.width,
        mediaHeight: dims.height,
      });
      onNotify?.(`Media reklame diganti: ${file.name}`);
    } catch {
      onNotify?.('Gagal mengganti file reklame.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = (item: AdBillboardItem) => {
    if (remainingSlots <= 0) {
      onNotify?.(`Maksimal ${MAX_TOTAL_AD_BILLBOARDS} plang reklame di peta.`);
      return;
    }
    const copy: AdBillboardItem = {
      ...item,
      id: `ad_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`,
      copies: 1,
    };
    onChange({ ...config, items: [...config.items, copy] });
  };

  const handleDelete = async (item: AdBillboardItem) => {
    const nextItems = config.items.filter((it) => it.id !== item.id);
    onChange({ ...config, items: nextItems });
    if (item.mediaId && !nextItems.some((it) => it.mediaId === item.mediaId)) {
      await deleteAdMediaBlob(item.mediaId);
    }
  };

  const requestReplace = (id: string) => {
    replaceTargetRef.current = id;
    replaceInputRef.current?.click();
  };

  return {
    busy,
    replaceInputRef,
    updateItem,
    handleAddText,
    handleUploadNew,
    handleReplaceMedia,
    handleDuplicate,
    handleDelete,
    requestReplace,
  };
}
