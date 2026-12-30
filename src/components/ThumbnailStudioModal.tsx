import { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { GlobalLangCode } from '../sim/studioPro.ts';
import {
  drawYouTubeThumbnail,
  formatMetadataTextFile,
  generateVsMetadata,
  generateYouTubeMetadata,
  type ThumbnailThemeId,
  type YouTubeMetadata,
} from '../sim/youtubeStudio.ts';
import { ThumbnailCanvasControls } from './thumbnailStudio/ThumbnailCanvasControls.tsx';
import { ThumbnailMetaPanel } from './thumbnailStudio/ThumbnailMetaPanel.tsx';

interface ThumbnailStudioModalProps {
  open: boolean;
  onClose: () => void;
  initialAspect: '16:9' | '9:16';
  initialFrameDataUrl?: string;
  initialMeta?: YouTubeMetadata | null;
  globalLang: GlobalLangCode;
  wordsRaw: string;
  presetName: string;
  channelName: string;
  hasBirthday: boolean;
  birthdayName: string;
  hasPlayground: boolean;
  onCaptureNewFrame: () => string | undefined;
  onToast: (msg: string) => void;
}

export function ThumbnailStudioModal({
  open,
  onClose,
  initialAspect,
  initialFrameDataUrl,
  initialMeta,
  globalLang,
  wordsRaw,
  presetName,
  channelName,
  hasBirthday,
  birthdayName,
  hasPlayground,
  onCaptureNewFrame,
  onToast,
}: ThumbnailStudioModalProps) {
  const [aspect, setAspect] = useState<'16:9' | '9:16'>(initialAspect);
  const [lang, setLang] = useState<GlobalLangCode>((initialMeta?.lang as GlobalLangCode) ?? globalLang);
  const [themeId, setThemeId] = useState<ThumbnailThemeId>('rainbow');
  const [layoutMode, setLayoutMode] = useState<'single' | 'vs'>('single');
  const [leftLabel, setLeftLabel] = useState('HERO');
  const [rightLabel, setRightLabel] = useState('MONSTER');
  const [showChannel, setShowChannel] = useState(true);
  const [frameUrl, setFrameUrl] = useState<string | undefined>(initialFrameDataUrl);
  const [rightFrameUrl, setRightFrameUrl] = useState<string | undefined>(undefined);
  const [meta, setMeta] = useState<YouTubeMetadata>(() =>
    initialMeta ??
    generateYouTubeMetadata({
      wordsRaw,
      lang: globalLang,
      aspect: initialAspect,
      presetName,
      channelName,
      hasBirthday,
      birthdayName,
      hasPlayground,
    }),
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setAspect(initialAspect);
    setLang((initialMeta?.lang as GlobalLangCode) ?? globalLang);
    setFrameUrl(initialFrameDataUrl || onCaptureNewFrame());
    setMeta(
      initialMeta ??
        generateYouTubeMetadata({
          wordsRaw,
          lang: globalLang,
          aspect: initialAspect,
          presetName,
          channelName,
          hasBirthday,
          birthdayName,
          hasPlayground,
        }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialFrameDataUrl, initialMeta, initialAspect]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const loadImg = (url?: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!url) return resolve(null);
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = url;
      });
    void Promise.all([loadImg(frameUrl), layoutMode === 'vs' ? loadImg(rightFrameUrl) : Promise.resolve(null)]).then(
      ([leftImg, rightImg]) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = aspect === '9:16' ? 1080 : 1280;
        const h = aspect === '9:16' ? 1920 : 720;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        drawYouTubeThumbnail(ctx, w, h, leftImg, leftImg?.naturalWidth ?? 0, leftImg?.naturalHeight ?? 0, {
          aspect,
          headline: meta.thumbnailHeadline,
          badge: meta.thumbnailBadge,
          channelName,
          showChannel,
          themeId,
          layoutMode,
          leftLabel,
          rightLabel,
          rightImage: rightImg,
          rightW: rightImg?.naturalWidth ?? 0,
          rightH: rightImg?.naturalHeight ?? 0,
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [open, frameUrl, rightFrameUrl, aspect, meta.thumbnailHeadline, meta.thumbnailBadge, channelName, showChannel, themeId, layoutMode, leftLabel, rightLabel]);

  if (!open) return null;

  const regenerateMeta = (nextLang: GlobalLangCode, nextAspect: '16:9' | '9:16') => {
    setLang(nextLang);
    setAspect(nextAspect);
    setMeta(
      generateYouTubeMetadata({
        wordsRaw, lang: nextLang, aspect: nextAspect, presetName,
        channelName, hasBirthday, birthdayName, hasPlayground,
      }),
    );
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const slug = (meta.thumbnailHeadline || 'flowkids-thumb')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `thumbnail-${slug || 'flowkids'}-${aspect === '9:16' ? '9x16' : '16x9'}.png`;
    a.click();
    onToast('Thumbnail PNG siap upload berhasil diunduh!');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([formatMetadataTextFile(meta)], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `youtube-metadata-${lang}-${aspect === '9:16' ? '9x16' : '16x9'}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    onToast('File metadata YouTube (.txt) berhasil diunduh!');
  };

  const copyText = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onToast(`${label} disalin ke clipboard!`);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      onToast(`Gagal menyalin ${label}.`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 pointer-events-auto"
      role="dialog"
      aria-label="Studio Auto-Thumbnail dan Metadata YouTube"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-xl bg-[#0d131c] border border-slate-500/35 shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-amber-400 text-slate-950 flex items-center justify-center font-black">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">Auto-Thumbnail &amp; Metadata YouTube</h2>
              <p className="text-[11px] text-slate-400">
                Hasilkan PNG thumbnail tajam + judul, deskripsi &amp; tag ramah anak siap upload
              </p>
            </div>
          </div>
          <button
            type="button" onClick={onClose} aria-label="Tutup Studio Thumbnail"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <ThumbnailCanvasControls
            canvasRef={canvasRef}
            aspect={aspect}
            layoutMode={layoutMode}
            leftLabel={leftLabel}
            rightLabel={rightLabel}
            themeId={themeId}
            showChannel={showChannel}
            meta={meta}
            onRecapture={() => {
              const next = onCaptureNewFrame();
              if (next) {
                setFrameUrl(next);
                onToast(layoutMode === 'vs' ? 'Frame KIRI diperbarui!' : 'Frame 3D baru diambil untuk thumbnail!');
              }
            }}
            onRecaptureRight={() => {
              const next = onCaptureNewFrame();
              if (next) {
                setRightFrameUrl(next);
                onToast('Frame KANAN (lawan) diperbarui!');
              }
            }}
            onDownloadPng={handleDownloadPng}
            onToggleVsMode={(nextMode) => {
              setLayoutMode(nextMode);
              if (nextMode === 'vs') {
                setMeta(generateVsMetadata(leftLabel, rightLabel, lang, aspect, channelName));
                onToast('Mode VS Split aktif! Arahkan kamera lalu tekan Ambil Kanan untuk lawan.');
              } else {
                regenerateMeta(lang, aspect);
              }
            }}
            onChangeAspect={(ratio) => regenerateMeta(lang, ratio)}
            onChangeLeftLabel={(val) => {
              setLeftLabel(val);
              setMeta(generateVsMetadata(val, rightLabel, lang, aspect, channelName));
            }}
            onChangeRightLabel={(val) => {
              setRightLabel(val);
              setMeta(generateVsMetadata(leftLabel, val, lang, aspect, channelName));
            }}
            onChangeTheme={setThemeId}
            onToggleShowChannel={setShowChannel}
            onChangeMeta={setMeta}
          />
          <ThumbnailMetaPanel
            lang={lang}
            aspect={aspect}
            meta={meta}
            copiedKey={copiedKey}
            onRegenerateMeta={regenerateMeta}
            onChangeMeta={setMeta}
            onCopy={copyText}
            onCopyAll={() => copyText('all', formatMetadataTextFile(meta), 'Semua metadata')}
            onDownloadTxt={handleDownloadTxt}
          />
        </div>
      </div>
    </div>
  );
}
