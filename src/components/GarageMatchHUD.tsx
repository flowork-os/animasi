import { CheckCircle2, Square, Warehouse, XCircle } from 'lucide-react';
import type { GarageMatchHudSnapshot } from '../sim/garageMatch/index.ts';

interface GarageMatchHUDProps {
  hud: GarageMatchHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  onStop?: () => void;
}

export function GarageMatchHUD({ hud, shortMode = false, compactTop = false, onStop }: GarageMatchHUDProps) {
  const isId = hud.lang === 'id';
  const themeTag =
    hud.theme === 'role'
      ? (isId ? 'FUNGSI' : 'ROLE')
      : hud.theme === 'color'
        ? (isId ? 'WARNA' : 'COLOR')
        : (isId ? 'UKURAN' : 'SIZE');

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1 rounded-xl border bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm ${
            shortMode ? 'max-w-[74%]' : 'max-w-md'
          }`}
          style={{ borderColor: hud.accentHex }}
        >
          <div className="flex items-center gap-2">
            <Warehouse className="h-4 w-4 shrink-0 text-sky-300" />
            <span className="text-xs font-extrabold tracking-wide text-white sm:text-sm">
              {isId ? 'PARKIR GARASI' : 'GARAGE MATCH'}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-200">
              {hud.roundIndex + 1}/{hud.roundCount}
            </span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950"
              style={{ backgroundColor: hud.accentHex }}
            >
              {themeTag}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${Math.round(Math.max(0.04, Math.min(1, hud.progress)) * 100)}%`,
                backgroundColor: hud.accentHex,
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

      {/* Bottom 9:16-safe round card + 3 bay chips */}
      <div className={`mx-auto w-full space-y-2 ${shortMode ? 'max-w-[340px]' : 'max-w-lg'}`}>
        <div className="grid grid-cols-3 gap-1.5">
          {hud.bays.map((b) => (
            <div
              key={b.bayIndex}
              className={`flex items-center justify-center gap-1 rounded-xl border-2 px-2 py-1.5 text-center text-[11px] font-extrabold text-white shadow-lg backdrop-blur-sm transition-transform ${
                b.state === 'right'
                  ? 'scale-105 bg-emerald-600/90 border-emerald-200'
                  : b.state === 'wrong'
                    ? 'scale-95 bg-rose-600/90 border-rose-200'
                    : 'bg-[#0d131c]/88'
              }`}
              style={b.state === 'idle' ? { borderColor: b.colorHex } : undefined}
            >
              {b.state === 'right' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : b.state === 'wrong' ? (
                <XCircle className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <span className="shrink-0">{b.icon}</span>
              )}
              <span className="truncate">{b.label}</span>
            </div>
          ))}
        </div>

        <div
          className="flex items-center gap-3 rounded-2xl border-2 bg-[#0d131c]/92 px-4 py-2.5 shadow-2xl backdrop-blur-sm"
          style={{ borderColor: hud.accentHex }}
        >
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white/80 text-2xl shadow-md"
            style={{ backgroundColor: hud.accentHex }}
          >
            <span>{hud.vehicleEmoji}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
              {hud.vehicleLabel}
            </div>
            <div className="truncate text-sm font-black text-white sm:text-base">
              {hud.headline}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
