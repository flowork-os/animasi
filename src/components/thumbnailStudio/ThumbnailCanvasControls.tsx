import { Camera, Download, Zap } from 'lucide-react';
import { THUMBNAIL_THEMES, type ThumbnailThemeId, type YouTubeMetadata } from '../../sim/youtubeStudio.ts';
import type { RefObject } from 'react';

export function ThumbnailCanvasControls({
  canvasRef,
  aspect,
  layoutMode,
  leftLabel,
  rightLabel,
  themeId,
  showChannel,
  meta,
  onRecapture,
  onRecaptureRight,
  onDownloadPng,
  onToggleVsMode,
  onChangeAspect,
  onChangeLeftLabel,
  onChangeRightLabel,
  onChangeTheme,
  onToggleShowChannel,
  onChangeMeta,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  aspect: '16:9' | '9:16';
  layoutMode: 'single' | 'vs';
  leftLabel: string;
  rightLabel: string;
  themeId: ThumbnailThemeId;
  showChannel: boolean;
  meta: YouTubeMetadata;
  onRecapture: () => void;
  onRecaptureRight: () => void;
  onDownloadPng: () => void;
  onToggleVsMode: (nextMode: 'single' | 'vs') => void;
  onChangeAspect: (ratio: '16:9' | '9:16') => void;
  onChangeLeftLabel: (val: string) => void;
  onChangeRightLabel: (val: string) => void;
  onChangeTheme: (id: ThumbnailThemeId) => void;
  onToggleShowChannel: (v: boolean) => void;
  onChangeMeta: (updater: (m: YouTubeMetadata) => YouTubeMetadata) => void;
}) {
  return (
    <div className="lg:col-span-7 flex flex-col gap-3">
      <div className="rounded-xl bg-[#070b12] border border-slate-700/60 p-3 flex items-center justify-center min-h-[280px]">
        <canvas
          ref={canvasRef}
          data-testid="thumbnail-preview-canvas"
          className={`rounded-lg shadow-2xl border border-slate-600/40 object-contain ${
            aspect === '9:16' ? 'max-h-[420px] w-auto' : 'w-full h-auto max-h-[380px]'
          }`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onRecapture}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-[11px] font-semibold text-slate-100 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-sky-400" />
          <span>{layoutMode === 'vs' ? 'Ambil Kiri' : 'Ambil Frame Baru'}</span>
        </button>
        {layoutMode === 'vs' && (
          <button
            type="button"
            onClick={onRecaptureRight}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-rose-500/50 text-[11px] font-semibold text-rose-200 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-rose-400" />
            <span>Ambil Kanan</span>
          </button>
        )}
        <button
          type="button"
          onClick={onDownloadPng}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Unduh PNG ({aspect === '9:16' ? '9:16' : '16:9'})</span>
        </button>
        <button
          type="button"
          onClick={() => onToggleVsMode(layoutMode === 'vs' ? 'single' : 'vs')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
            layoutMode === 'vs'
              ? 'bg-gradient-to-r from-sky-500 to-rose-500 text-white border-amber-300 shadow-lg'
              : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-amber-500/40'
          }`}
          title="Mode VS Split Merah vs Biru + Petir"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>VS Split</span>
        </button>
        <div className="ml-auto flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg p-0.5">
          {(['16:9', '9:16'] as const).map((ratio) => (
            <button
              key={ratio}
              type="button"
              onClick={() => onChangeAspect(ratio)}
              className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                aspect === ratio ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {ratio}
            </button>
          ))}
        </div>
      </div>

      {layoutMode === 'vs' && (
        <div className="grid grid-cols-2 gap-3 px-3 py-2.5 rounded-lg bg-slate-900/80 border border-amber-500/35">
          <label className="text-xs space-y-1 block">
            <span className="text-sky-300 font-bold">Nama Kubu Kiri (Biru)</span>
            <input
              type="text" value={leftLabel} maxLength={16}
              onChange={(e) => onChangeLeftLabel(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-sky-500/50 text-sky-100 font-bold uppercase text-xs"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span className="text-rose-300 font-bold">Nama Kubu Kanan (Merah)</span>
            <input
              type="text" value={rightLabel} maxLength={16}
              onChange={(e) => onChangeRightLabel(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-rose-500/50 text-rose-100 font-bold uppercase text-xs"
            />
          </label>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-900/70 border border-slate-700/50">
        <label className="text-xs space-y-1 block">
          <span className="text-slate-400">Teks Judul Thumbnail</span>
          <input
            type="text" value={meta.thumbnailHeadline}
            onChange={(e) => onChangeMeta((m) => ({ ...m, thumbnailHeadline: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 font-bold uppercase text-xs"
          />
        </label>
        <label className="text-xs space-y-1 block">
          <span className="text-slate-400">Label Badge Atas</span>
          <input
            type="text" value={meta.thumbnailBadge}
            onChange={(e) => onChangeMeta((m) => ({ ...m, thumbnailBadge: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 font-bold uppercase text-xs"
          />
        </label>
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1">Tema:</span>
            {THUMBNAIL_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                  themeId === t.id
                    ? 'bg-slate-100 text-slate-950 border-white'
                    : 'bg-slate-800 text-slate-200 border-slate-600/50 hover:border-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
            <input type="checkbox" checked={showChannel} onChange={(e) => onToggleShowChannel(e.target.checked)} className="accent-amber-500" />
            <span>Tampilkan nama channel</span>
          </label>
        </div>
      </div>
    </div>
  );
}
