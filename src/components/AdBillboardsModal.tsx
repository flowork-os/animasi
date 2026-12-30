import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Image as ImageIcon,
  Megaphone,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  Type,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  AD_STYLE_DIMS,
  MAX_COPIES_PER_AD,
  MAX_TOTAL_AD_BILLBOARDS,
  countTotalAdInstances,
  createDefaultAdItem,
  type AdBillboardItem,
  type AdBillboardsConfig,
  type AdFrameStyle,
  type AdSpreadPattern,
} from '../sim/adBillboards.ts';
import { deleteAdMediaBlob, resolveAdMediaUrl, saveAdMediaBlob } from '../engine/adMediaStore.ts';

interface AdBillboardsModalProps {
  open: boolean;
  config: AdBillboardsConfig;
  onChange: (next: AdBillboardsConfig) => void;
  onResetFallen: () => void;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

const FRAME_SWATCHES = ['#f59e0b', '#38bdf8', '#a855f7', '#ef4444', '#10b981', '#ec4899', '#f8fafc'];

function AdPreviewBox({ item }: { item: AdBillboardItem }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (item.kind === 'text' || !item.mediaId) {
      setUrl(null);
      return;
    }
    resolveAdMediaUrl(item.mediaId).then((resolved) => {
      if (alive) setUrl(resolved);
    });
    return () => {
      alive = false;
    };
  }, [item.kind, item.mediaId]);

  const isPortrait = item.style === 'totem';
  const boxCls = isPortrait ? 'w-20 h-28' : 'w-32 h-20';

  if (item.kind === 'image' && url) {
    return (
      <div
        className={`${boxCls} rounded-md overflow-hidden shrink-0 border-2 bg-slate-950`}
        style={{ borderColor: item.frameColor }}
      >
        <img src={url} alt={item.text || 'Preview gambar reklame'} className="w-full h-full object-cover" />
      </div>
    );
  }

  if (item.kind === 'video' && url) {
    return (
      <div
        className={`${boxCls} rounded-md overflow-hidden shrink-0 border-2 bg-slate-950 relative`}
        style={{ borderColor: item.frameColor }}
      >
        <video
          src={url}
          muted
          loop
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />
        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 text-[9px] font-bold text-white uppercase">
          VID
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${boxCls} rounded-md overflow-hidden shrink-0 border-2 flex flex-col items-center justify-center px-2 text-center select-none`}
      style={{
        borderColor: item.frameColor,
        backgroundColor: item.bgColor,
        color: item.textColor,
      }}
    >
      <div className="text-[10px] font-extrabold leading-tight line-clamp-2 uppercase tracking-tight">
        {item.text || 'PROMO BISNIS'}
      </div>
      {item.subtext && (
        <div
          className="text-[8px] font-semibold leading-tight mt-0.5 line-clamp-1"
          style={{ color: item.frameColor }}
        >
          {item.subtext}
        </div>
      )}
    </div>
  );
}

export function AdBillboardsModal({
  open,
  config,
  onChange,
  onResetFallen,
  onClose,
  onNotify,
}: AdBillboardsModalProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const totalInstances = countTotalAdInstances(config);
  const remainingSlots = Math.max(0, MAX_TOTAL_AD_BILLBOARDS - totalInstances);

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
      await saveAdMediaBlob(mediaId, file);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || (kind === 'video' ? 'Video Iklan' : 'Gambar Iklan');
      const nextItem = createDefaultAdItem(kind, {
        text: cleanName,
        mediaId,
        mediaName: file.name,
        mediaMime: file.type || (kind === 'video' ? 'video/mp4' : 'image/png'),
        frameColor: kind === 'video' ? '#a855f7' : '#38bdf8',
      });
      onChange({ ...config, enabled: true, items: [...config.items, nextItem] });
      onNotify?.(`Reklame ${kind === 'video' ? 'video' : 'gambar'} "${file.name}" ditambahkan.`);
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
      const mediaId = `admedia_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`;
      await saveAdMediaBlob(mediaId, file);
      updateItem(targetId, {
        kind: isVideo ? 'video' : 'image',
        mediaId,
        mediaName: file.name,
        mediaMime: file.type || (isVideo ? 'video/mp4' : 'image/png'),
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Manajer Reklame Bisnis"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-[#0b111b]/98 border border-slate-600/40 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight flex items-center gap-2">
                Reklame Bisnis
                <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-amber-300">
                  {totalInstances}/{MAX_TOTAL_AD_BILLBOARDS} plang
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                1 reklame = 1 iklan tetap · Aktif di semua map & mode · Patah & jatuh saat ditabrak
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Reklame"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Global Controls */}
        <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-900/40 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-800/80 border border-slate-600/40 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
              className="accent-amber-500"
            />
            <span>Aktif di Semua Map</span>
          </label>

          <div className="flex items-center rounded-md border border-slate-600/40 bg-slate-800/60 p-0.5 text-[11px]">
            {(
              [
                ['random_all', 'Acak Merata'],
                ['center_cluster', 'Area Tengah'],
                ['ring', 'Keliling'],
              ] as Array<[AdSpreadPattern, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ ...config, pattern: val })}
                className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                  config.pattern === val
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800/60 border border-slate-600/40 text-[11px] font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.doubleSided}
              onChange={(e) => onChange({ ...config, doubleSided: e.target.checked })}
              className="accent-amber-500"
            />
            <span>2 Sisi</span>
          </label>

          <label
            title="Jika mati, reklame yang ditabrak akan tetap tergeletak jatuh di tanah"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800/60 border border-slate-600/40 text-[11px] font-medium cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={config.respawnOnHit}
              onChange={(e) => onChange({ ...config, respawnOnHit: e.target.checked })}
              className="accent-amber-500"
            />
            <span>Bangkit Lagi</span>
          </label>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => {
                onChange({ ...config, seed: Math.floor(Math.random() * 1e6) + 1 });
                onResetFallen();
                onNotify?.('Sebaran reklame diacak ulang!');
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-sky-300 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Acak Sebaran</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetFallen();
                onNotify?.('Semua reklame yang jatuh didirikan ulang.');
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-emerald-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Berdirikan Ulang</span>
            </button>
          </div>
        </div>

        {/* Add Buttons */}
        <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-2 bg-[#0d1420]">
          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={handleAddText}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 cursor-pointer"
          >
            <Type className="w-3.5 h-3.5" />
            <span>+ Reklame Teks</span>
          </button>
          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={() => imageInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-45 text-sky-200 border border-sky-400/40 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>+ Upload Gambar</span>
          </button>
          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={() => videoInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-45 text-violet-200 border border-violet-400/40 cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>+ Upload Video</span>
          </button>

          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleUploadNew(f, 'image');
            }}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleUploadNew(f, 'video');
            }}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleReplaceMedia(f);
            }}
          />
          {busy && <span className="text-[11px] text-amber-300 ml-auto">Menyimpan file...</span>}
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {config.items.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center border border-dashed border-slate-700 rounded-xl bg-slate-900/30">
              <Megaphone className="w-9 h-9 text-slate-600 mb-2.5" />
              <div className="text-sm font-semibold text-slate-300">Belum ada reklame dipasang</div>
              <div className="text-xs text-slate-400 mt-1 max-w-sm">
                Tambahkan teks promo, upload gambar banner, atau video iklan. Semua reklame akan
                otomatis tersebar di seluruh map dan jatuh saat ditabrak.
              </div>
              <button
                type="button"
                onClick={handleAddText}
                className="mt-4 flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Reklame Pertama</span>
              </button>
            </div>
          ) : (
            config.items.map((item, idx) => (
              <div
                key={item.id}
                className="p-3 rounded-lg bg-slate-900/75 border border-slate-700/60 flex flex-col sm:flex-row gap-3 items-start"
              >
                <AdPreviewBox item={item} />

                <div className="flex-1 min-w-0 w-full space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600/40 shrink-0">
                        #{idx + 1} · {item.kind === 'video' ? 'VIDEO' : item.kind === 'image' ? 'GAMBAR' : 'TEKS'}
                      </span>
                      <span className="text-xs text-slate-400 truncate">
                        {item.kind === 'text' ? 'Iklan Teks Tetap' : item.mediaName || 'File Media'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(item)}
                        title="Duplikat kartu reklame"
                        className="p-1.5 rounded hover:bg-slate-700/70 text-slate-300 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        title="Hapus reklame"
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {item.kind === 'text' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.text}
                        maxLength={80}
                        placeholder="Judul utama reklame"
                        onChange={(e) => updateItem(item.id, { text: e.target.value })}
                        className="px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        value={item.subtext}
                        maxLength={100}
                        placeholder="Subjudul / Kontak / Website"
                        onChange={(e) => updateItem(item.id, { subtext: e.target.value })}
                        className="px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          replaceTargetRef.current = item.id;
                          replaceInputRef.current?.click();
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-slate-200 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Ganti File Gambar / Video</span>
                      </button>
                      <span className="text-[11px] text-slate-400 truncate">
                        Diputar tetap di plang ini saja
                      </span>
                    </div>
                  )}

                  {/* Frame Style, Color, Scale, Copies */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <div className="flex items-center rounded-md bg-slate-950/70 border border-slate-700/60 p-0.5 text-[10px]">
                      {(Object.keys(AD_STYLE_DIMS) as AdFrameStyle[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateItem(item.id, { style: st })}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            item.style === st
                              ? 'bg-slate-700 text-amber-300'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {st === 'billboard' ? 'Billboard' : st === 'videotron' ? 'Videotron' : 'Totem'}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      {FRAME_SWATCHES.map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          aria-label={`Warna bingkai ${sw}`}
                          onClick={() => updateItem(item.id, { frameColor: sw })}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            item.frameColor.toLowerCase() === sw.toLowerCase()
                              ? 'border-white scale-110'
                              : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: sw }}
                        />
                      ))}
                    </div>

                    {item.kind === 'text' && (
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <span>BG</span>
                          <input
                            type="color"
                            value={item.bgColor}
                            onChange={(e) => updateItem(item.id, { bgColor: e.target.value })}
                            className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                          />
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <span>Teks</span>
                          <input
                            type="color"
                            value={item.textColor}
                            onChange={(e) => updateItem(item.id, { textColor: e.target.value })}
                            className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                          />
                        </label>
                      </div>
                    )}

                    <label className="flex items-center gap-1.5 text-[10px] text-slate-300 ml-auto">
                      <span>Ukuran {item.scale.toFixed(1)}×</span>
                      <input
                        type="range"
                        min={0.7}
                        max={1.6}
                        step={0.1}
                        value={item.scale}
                        onChange={(e) => updateItem(item.id, { scale: Number(e.target.value) })}
                        className="w-16 accent-amber-500"
                      />
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                      <span>Jumlah</span>
                      <select
                        value={item.copies}
                        onChange={(e) => updateItem(item.id, { copies: Number(e.target.value) })}
                        className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-600/60 text-amber-300 font-mono-num text-[11px] cursor-pointer"
                      >
                        {Array.from({ length: MAX_COPIES_PER_AD }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}×
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-700/60 bg-slate-900/70 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Tersimpan otomatis di browser (termasuk gambar & video) — otomatis muncul di semua map.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
