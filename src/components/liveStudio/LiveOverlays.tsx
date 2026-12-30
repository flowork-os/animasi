import { Music2, Star } from 'lucide-react';
import type { LiveStudioSettings, SceneObject } from '../../sim/types.ts';
import { formatEduCardCombined } from '../../sim/edu.ts';

interface LiveOverlaysProps {
  settings: LiveStudioSettings;
  focusedObj: SceneObject | null;
  gateCount: number;
  nowPlayingTitle: string | null;
  onExitLive: () => void;
  onOpenOperator: () => void;
}

export function LiveOverlays({
  settings,
  focusedObj,
  gateCount,
  nowPlayingTitle,
  onExitLive,
  onOpenOperator,
}: LiveOverlaysProps) {
  const edu = focusedObj ? formatEduCardCombined(focusedObj, settings.eduLanguage) : null;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {settings.aspect === '9:16' && (
        <div className="absolute inset-0 flex justify-between">
          <div className="h-full bg-black/80" style={{ width: 'calc((100vw - 56.25vh) / 2)' }} />
          <div className="h-full bg-black/80" style={{ width: 'calc((100vw - 56.25vh) / 2)' }} />
        </div>
      )}

      {settings.showTitleBanner.trim() && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 px-5 py-2 rounded-2xl bg-[#0d131c]/88 border-2 border-amber-400/70 shadow-xl">
          <span className="text-base sm:text-lg font-extrabold tracking-wide text-amber-200">
            {settings.showTitleBanner}
          </span>
        </div>
      )}

      {edu && (
        <div className="absolute top-5 left-5 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#0d131c]/88 border-2 border-white/25 shadow-2xl">
          <span
            className="w-7 h-7 rounded-full border-2 border-white shrink-0"
            style={{ backgroundColor: edu.colorDot }}
          />
          <div className="leading-tight">
            <div className="text-base sm:text-lg font-extrabold text-white tracking-wide">
              {edu.title}
            </div>
            <div className="text-xs font-bold tracking-wider text-amber-300">
              {edu.subtitle}
            </div>
          </div>
        </div>
      )}

      {gateCount > 0 && (
        <div className="absolute top-5 right-5 flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-lg shadow-xl border-2 border-white">
          <Star className="w-5 h-5 fill-slate-950" />
          <span className="font-mono-num">{gateCount}</span>
        </div>
      )}

      {(settings.brandLogoDataUrl || settings.brandWatermark.trim()) && (
        <div className="absolute bottom-5 right-5 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/55 border border-white/20">
          {typeof settings.brandLogoDataUrl === 'string' && settings.brandLogoDataUrl && (
            <img
              src={settings.brandLogoDataUrl}
              alt="Logo Channel"
              className="w-8 h-8 object-contain"
            />
          )}
          {settings.brandWatermark.trim() && (
            <span className="text-xs font-bold text-white/95">{settings.brandWatermark}</span>
          )}
        </div>
      )}

      {nowPlayingTitle && (
        <div className="absolute bottom-5 left-5 flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#0d131c]/82 border border-amber-400/40 text-xs font-semibold text-amber-100 shadow-lg">
          <Music2 className="w-3.5 h-3.5 text-amber-400" />
          <span className="max-w-[260px] truncate">Sedang diputar: {nowPlayingTitle}</span>
        </div>
      )}

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-0 hover:opacity-100 transition-opacity pointer-events-auto">
        <button
          type="button"
          onClick={onOpenOperator}
          className="px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-500/50 text-[11px] font-semibold text-slate-100 cursor-pointer"
        >
          Operator (O)
        </button>
        <button
          type="button"
          onClick={onExitLive}
          className="px-3 py-1 rounded-lg bg-rose-600/90 border border-rose-300/50 text-[11px] font-bold text-white cursor-pointer"
        >
          Keluar Live (L)
        </button>
      </div>
    </div>
  );
}
