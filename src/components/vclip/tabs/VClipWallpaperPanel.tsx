import { ImagePlus, Lock, Unlock } from 'lucide-react';
import { useRef } from 'react';
import {
  DEFAULT_VCLIP_WALLPAPER_SETTINGS,
  filterWallpaperPool,
  type VClipWallpaperMediaFilter,
  type VClipWallpaperSettings,
} from '../../../sim/vclip/index.ts';
import { VCLIP_WALLPAPERS } from '../../../vclip/wallpapers.generated.ts';

interface Props {
  value: VClipWallpaperSettings | undefined;
  onChange: (next: VClipWallpaperSettings) => void;
}

const FILTERS: readonly { id: VClipWallpaperMediaFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'image', label: 'Gambar' },
  { id: 'video', label: 'Video' },
  { id: 'gradient', label: 'Gradasi' },
];

export function VClipWallpaperPanel({ value, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const wp: VClipWallpaperSettings = { ...DEFAULT_VCLIP_WALLPAPER_SETTINGS, ...(value ?? {}) };
  const activeFilter: VClipWallpaperMediaFilter = wp.mediaFilter ?? (wp.mode === 'gradient' ? 'gradient' : 'all');
  const visiblePool = filterWallpaperPool(VCLIP_WALLPAPERS, activeFilter === 'gradient' ? 'all' : activeFilter);
  const selectVal = wp.mode === 'file' && wp.wallpaperId ? `file:${wp.wallpaperId}` : wp.mode;

  const handleFilter = (f: VClipWallpaperMediaFilter) => {
    if (f === 'gradient') onChange({ ...wp, mediaFilter: 'gradient', mode: 'gradient' });
    else onChange({ ...wp, mediaFilter: f, mode: wp.mode === 'gradient' ? 'auto' : wp.mode });
  };

  const handleSelect = (raw: string) => {
    if (raw.startsWith('file:')) onChange({ ...wp, mode: 'file', wallpaperId: raw.slice(5) });
    else if (raw === 'gradient') onChange({ ...wp, mode: 'gradient', mediaFilter: 'gradient' });
    else if (raw === 'custom' && wp.customUrl) onChange({ ...wp, mode: 'custom' });
    else onChange({ ...wp, mode: 'auto' });
  };

  const handleUpload = (file: File | null) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
    if (isVideo) {
      const url = URL.createObjectURL(file);
      onChange({ ...wp, mode: 'custom', mediaFilter: 'all', locked: true, customUrl: url, customLabel: file.name, customKind: 'video' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ ...wp, mode: 'custom', mediaFilter: 'all', locked: true, customUrl: reader.result, customLabel: file.name, customKind: 'image' });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-2 rounded-lg bg-white/[0.025] border border-white/10 space-y-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-slate-400 font-medium mr-1">Langit / Wallpaper ({VCLIP_WALLPAPERS.length})</span>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => handleFilter(f.id)}
            className={`px-2 py-0.5 rounded-md border text-[10px] cursor-pointer ${
              activeFilter === f.id
                ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Wallpaper Langit"
          value={selectVal}
          onChange={(e) => handleSelect(e.target.value)}
          className="px-2 py-1 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100 max-w-[240px]"
        >
          <option value="auto">Auto Acak ({visiblePool.length} file)</option>
          <option value="gradient">Gradasi Klasik (Tanpa File)</option>
          {wp.customUrl && (
            <option value="custom">Custom [{wp.customKind === 'video' ? 'VIDEO' : 'IMG'}]: {wp.customLabel || 'Upload'}</option>
          )}
          {visiblePool.map((w) => (
            <option key={w.id} value={`file:${w.id}`}>
              [{w.kind === 'video' ? 'VIDEO' : w.isEquirectangular ? '360°' : 'IMG'}] {w.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={Boolean(wp.locked)}
          aria-label="Kunci Wallpaper Langit"
          onClick={() => onChange({ ...wp, locked: !wp.locked })}
          className={`flex items-center gap-1 px-2 py-1 rounded-md border cursor-pointer ${
            wp.locked
              ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/10'
          }`}
        >
          {wp.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3 opacity-60" />}
          <span>Kunci</span>
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-1 px-2 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 cursor-pointer"
        >
          <ImagePlus className="w-3 h-3" />
          <span>Upload</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => handleUpload(e.target.files?.[0] ?? null)}
        />
      </div>

      {wp.mode !== 'gradient' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-300">
          <label className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-slate-400">Rotasi</span>
            <input type="range" min={-180} max={180} step={5} value={wp.rotationOffsetDeg ?? 0}
              onChange={(e) => onChange({ ...wp, rotationOffsetDeg: Number(e.target.value) })}
              className="flex-1 accent-amber-400" />
            <span className="w-9 text-right font-mono-num">{wp.rotationOffsetDeg ?? 0}°</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-slate-400">Elevasi</span>
            <input type="range" min={-0.35} max={0.35} step={0.02} value={wp.horizonOffset ?? 0}
              onChange={(e) => onChange({ ...wp, horizonOffset: Number(e.target.value) })}
              className="flex-1 accent-amber-400" />
            <span className="w-9 text-right font-mono-num">{Math.round((wp.horizonOffset ?? 0) * 100)}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-slate-400">Kabut</span>
            <input type="range" min={0} max={1} step={0.05} value={wp.fogBlend01 ?? 0.45}
              onChange={(e) => onChange({ ...wp, fogBlend01: Number(e.target.value) })}
              className="flex-1 accent-amber-400" />
            <span className="w-9 text-right font-mono-num">{Math.round((wp.fogBlend01 ?? 0.45) * 100)}%</span>
          </label>
        </div>
      )}
    </div>
  );
}
