import { CheckCircle2, MessageCircle, Share2, Square, ThumbsUp, Warehouse } from 'lucide-react';
import type { GarageMatchHudSnapshot } from '../sim/garageMatch/index.ts';

interface GarageMatchHUDProps {
  hud: GarageMatchHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  onStop?: () => void;
}

function renderCtaIcon(ctaKey: 'like' | 'comment' | 'share') {
  if (ctaKey === 'like') return <ThumbsUp className="h-3 w-3 shrink-0" />;
  if (ctaKey === 'comment') return <MessageCircle className="h-3 w-3 shrink-0" />;
  return <Share2 className="h-3 w-3 shrink-0" />;
}

export function GarageMatchHUD({ hud, shortMode = false, compactTop = false, onStop }: GarageMatchHUDProps) {
  const isId = hud.lang === 'id';
  const themeTag =
    hud.theme === 'role'
      ? (isId ? 'FUNGSI' : 'ROLE')
      : hud.theme === 'color'
        ? (isId ? 'WARNA' : 'COLOR')
        : (isId ? 'UKURAN' : 'SIZE');
  const showIntroTitle = hud.phase === 'INTRO';
  const showCountdown = hud.phase === 'COUNTDOWN' && hud.countdownValue > 0;
  const isReveal = hud.phase === 'PARK' || hud.phase === 'TRAVEL_PARK';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1 rounded-xl border bg-[#0d131c]/92 px-3 py-2 shadow-xl ${
            shortMode ? 'max-w-[74%]' : 'max-w-md'
          }`}
          style={{ borderColor: hud.accentHex }}
        >
          <div className="flex items-center gap-2">
            <Warehouse className="h-4 w-4 shrink-0 text-sky-300" />
            <span className="text-xs font-extrabold tracking-wide text-white sm:text-sm">
              {isId ? 'PETUALANGAN PARKIR' : 'GARAGE ADVENTURE'}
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
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-600/95 px-3 py-2 text-xs font-extrabold text-white shadow-xl transition hover:bg-rose-500 active:scale-95"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop</span>
          </button>
        )}
      </div>

      {/* Centered 3s intro title card OR 3-2-1 countdown inside 9:16 Shorts safe zone */}
      <div className="flex flex-1 items-center justify-center px-3">
        {showIntroTitle && (
          <div
            className={`flex w-full flex-col items-center gap-2 rounded-3xl border-4 border-amber-300 bg-[#0b1220]/94 px-5 py-5 text-center shadow-[0_0_55px_rgba(251,191,36,0.5)] ${
              shortMode ? 'max-w-[330px]' : 'max-w-xl'
            }`}
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white text-4xl shadow-lg"
              style={{ backgroundColor: hud.accentHex }}
            >
              <span>{hud.vehicleEmoji}</span>
            </div>
            <span className="rounded-lg bg-amber-300 px-3 py-0.5 text-[11px] font-black uppercase tracking-widest text-slate-950">
              {isId ? `${hud.vehicleLabel} · RONDE ${hud.roundIndex + 1}` : `${hud.vehicleLabel} · ROUND ${hud.roundIndex + 1}`}
            </span>
            <h2 className="text-2xl font-black uppercase leading-tight tracking-wide text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)] sm:text-4xl">
              {hud.headline}
            </h2>
          </div>
        )}
        {showCountdown && (
          <div
            className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-amber-300 bg-[#0d131c]/92 text-6xl font-black text-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.55)] sm:h-28 sm:w-28 sm:text-7xl"
            aria-label="Countdown"
          >
            {hud.countdownValue}
          </div>
        )}
      </div>

      {/* Bottom 9:16-safe LIKE / COMMENT / SHARE cards + voice prompt banner */}
      <div className={`mx-auto w-full space-y-2 ${shortMode ? 'max-w-[348px]' : 'max-w-xl'}`}>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {hud.bays.map((b) => {
            const isWin = b.state === 'right';
            const isVisiting = b.state === 'visiting';
            const dimWrong = isReveal && !isWin;
            return (
              <div
                key={`${hud.roundIndex}_${b.bayIndex}`}
                className={`relative flex flex-col items-center justify-center rounded-xl border-2 px-1.5 py-2 text-center shadow-lg transition-all duration-200 ${
                  isWin
                    ? 'scale-105 border-emerald-200 bg-emerald-600/95 text-white'
                    : isVisiting
                      ? 'scale-105 bg-[#0d131c]/95 text-white'
                      : dimWrong
                        ? 'border-slate-700/60 bg-[#0d131c]/70 text-slate-400 opacity-50'
                        : 'bg-[#0d131c]/90 text-white'
                }`}
                style={
                  isWin
                    ? undefined
                    : isVisiting
                      ? { borderColor: b.ctaBadgeColor, boxShadow: `0 0 18px ${b.ctaBadgeColor}66` }
                      : { borderColor: b.colorHex }
                }
              >
                <span
                  className="mb-1 flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-black tracking-wide text-slate-950 sm:text-[10px]"
                  style={{ backgroundColor: isWin ? '#a7f3d0' : b.ctaBadgeColor }}
                >
                  {renderCtaIcon(b.ctaKey)}
                  <span>{b.ctaLabel}</span>
                </span>
                <div className="flex items-center gap-1 text-[10px] font-extrabold leading-tight sm:text-xs">
                  <span className="shrink-0">{b.icon}</span>
                  <span className="truncate">{b.label}</span>
                </div>
                {isWin && (
                  <CheckCircle2 className="absolute right-1 top-1 h-3.5 w-3.5 text-emerald-100" />
                )}
              </div>
            );
          })}
        </div>

        <div
          className="flex items-center gap-3 rounded-2xl border-2 bg-[#0d131c]/95 px-4 py-2.5 shadow-2xl"
          style={{ borderColor: hud.accentHex }}
        >
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/80 text-2xl shadow-md"
            style={{ backgroundColor: hud.accentHex }}
          >
            <span>{hud.vehicleEmoji}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
              {hud.vehicleLabel}
            </div>
            <div className="text-sm font-black leading-snug text-white sm:text-base">
              {hud.headline}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
