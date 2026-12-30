import { Palette, Sparkles, Square } from 'lucide-react';
import type { ColorModeHudSnapshot } from '../sim/colorMode/index.ts';

interface ColorModeHUDProps {
  hud: ColorModeHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  onStop?: () => void;
}

export function ColorModeHUD({ hud, shortMode = false, compactTop = false, onStop }: ColorModeHUDProps) {
  const isId = hud.lang === 'id';
  const phaseLabel = hud.spraying
    ? isId ? 'MENGECAT!' : 'PAINTING!'
    : hud.showcase
      ? isId ? 'WARNA BARU!' : 'NEW COLOR!'
      : isId ? 'MENUJU POS' : 'DRIVING IN';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm ${
            shortMode ? 'max-w-[72%]' : 'max-w-md'
          }`}
          style={{ borderColor: hud.colorHex }}
        >
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 shrink-0" style={{ color: hud.colorGlowHex }} />
            <span className="text-xs font-extrabold tracking-wide text-white sm:text-sm">
              {isId ? 'BELAJAR WARNA' : 'LEARN COLORS'}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-200">
              {hud.stationIndex + 1}/{hud.stationCount}
            </span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950"
              style={{ backgroundColor: hud.showcase || hud.spraying ? hud.colorHex : hud.colorGlowHex }}
            >
              {phaseLabel}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${Math.round(Math.max(0.03, Math.min(1, hud.progress)) * 100)}%`,
                backgroundColor: hud.colorHex,
              }}
            />
          </div>
        </div>

        {onStop && (
          <button
            type="button"
            onClick={onStop}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-600/92 px-3 py-2 text-xs font-extrabold text-white shadow-xl transition hover:bg-rose-500 active:scale-95"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop</span>
          </button>
        )}
      </div>

      {/* Big vibrant bottom Color Card safe inside 9:16 Shorts frame */}
      <div className={`mx-auto w-full ${shortMode ? 'max-w-[330px]' : 'max-w-md'}`}>
        <div
          className={`flex items-center gap-3 rounded-2xl border-2 bg-[#0d131c]/92 px-4 py-3 shadow-2xl backdrop-blur-sm transition-transform duration-300 ${
            hud.showcase ? 'scale-105' : 'scale-100'
          }`}
          style={{ borderColor: hud.colorHex }}
        >
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-white/85 text-2xl shadow-lg sm:h-16 sm:w-16 sm:text-3xl"
            style={{ backgroundColor: hud.colorHex }}
          >
            <span>{hud.vehicleEmoji}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-300">
              <span>{hud.vehicleLabel}</span>
              {hud.showcase && (
                <Sparkles className="h-3.5 w-3.5 animate-pulse" style={{ color: hud.colorGlowHex }} />
              )}
            </div>
            {!hud.showcase && hud.targetColorLabel && hud.targetColorLabel !== hud.colorLabel ? (
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-base font-black uppercase leading-tight tracking-wide sm:text-xl">
                <span style={{ color: hud.colorGlowHex }}>{hud.colorLabel}</span>
                <span className="text-sm text-slate-400">→</span>
                <span style={{ color: hud.targetColorGlowHex ?? hud.targetColorHex }}>
                  {hud.targetColorLabel}
                </span>
              </div>
            ) : (
              <div
                className="truncate text-2xl font-black uppercase leading-tight tracking-wide sm:text-3xl"
                style={{ color: hud.colorGlowHex }}
              >
                {hud.colorLabel}
              </div>
            )}
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${Math.round(hud.paintBlend * 100)}%`,
                  backgroundColor: hud.colorHex,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
