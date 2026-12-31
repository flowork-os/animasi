import { CheckCircle2, MessageCircle, Share2, Sparkles, Square, ThumbsUp } from 'lucide-react';
import type { ShadowQuizHudSnapshot } from '../sim/shadowQuiz/index.ts';

interface ShadowQuizHUDProps {
  hud: ShadowQuizHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  onStop?: () => void;
}

const CTA_META = {
  LIKE: { icon: ThumbsUp, bg: 'bg-sky-400', text: 'text-slate-950' },
  COMMENT: { icon: MessageCircle, bg: 'bg-rose-400', text: 'text-slate-950' },
  SHARE: { icon: Share2, bg: 'bg-amber-400', text: 'text-slate-950' },
} as const;

export function ShadowQuizHUD({ hud, shortMode = false, compactTop = false, onStop }: ShadowQuizHUDProps) {
  const isId = hud.lang !== 'en';
  const showCountdown = hud.phase === 'COUNTDOWN' && hud.countdown > 0;
  const phaseLabel = !hud.stoppedAtStage
    ? (isId ? 'MENUJU PANGGUNG' : 'DRIVING TO STAGE')
    : hud.revealed
      ? (isId ? 'TERUNGKAP!' : 'REVEALED!')
      : hud.phase === 'COUNTDOWN'
        ? (isId ? 'HITUNG MUNDUR!' : 'COUNTDOWN!')
        : (isId ? 'SILUET MISTERI' : 'MYSTERY SHADOW');

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div
            className={`flex flex-col gap-1 rounded-xl border bg-[#0d131c]/90 px-2.5 py-1.5 shadow-xl backdrop-blur-sm sm:px-3 sm:py-2 ${
              hud.revealed ? 'border-emerald-400/70' : 'border-amber-400/60'
            } ${shortMode ? 'max-w-[78%]' : 'max-w-[78%] sm:max-w-md'}`}
          >
            <div className="flex items-center gap-1.5 whitespace-nowrap sm:gap-2">
              <Sparkles className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${hud.revealed ? 'text-emerald-300' : 'animate-pulse text-amber-300'}`} />
              <span className="text-[11px] font-extrabold tracking-wide text-amber-100 sm:text-sm">
                {isId ? 'BAYANGAN 3D' : 'SHADOW 3D'}
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-200">
                {hud.round}/{hud.total}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold sm:text-[10px] ${
                  hud.revealed
                    ? 'bg-emerald-500/25 text-emerald-200'
                    : 'bg-amber-500/25 text-amber-200'
                }`}
              >
                {phaseLabel}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${Math.round(Math.max(0.04, Math.min(1, hud.progress01)) * 100)}%` }}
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

        {hud.revealed && (
          <div className="flex justify-center">
            <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-950/92 px-5 py-2 text-center shadow-2xl backdrop-blur-sm">
              <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 sm:text-[11px]">
                {hud.soundCue}
              </div>
              <div className="mt-0.5 text-base font-black text-white sm:text-xl">
                {hud.praiseText}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BIG center question headline + glowing countdown matching recorded video overlay */}
      <div className="flex flex-1 flex-col items-center justify-start gap-2.5 pt-2 sm:pt-3">
        {hud.stoppedAtStage && !hud.revealed && (
          <div className="rounded-2xl border-2 border-amber-300 bg-[#0d131c]/90 px-5 py-2 text-center shadow-[0_0_32px_rgba(251,191,36,0.45)] backdrop-blur-sm sm:px-7 sm:py-2.5">
            <div className={`font-black tracking-wide text-amber-200 ${shortMode ? 'text-lg' : 'text-xl sm:text-3xl'}`}>
              {isId ? 'TEBAK BAYANGAN APA INI?' : 'WHAT SHADOW IS THIS?'}
            </div>
            <div className="mt-0.5 text-[11px] font-bold text-slate-100 sm:text-xs">
              {hud.hintText}
            </div>
          </div>
        )}
        {showCountdown && (
          <div
            className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-amber-300 bg-[#0d131c]/92 text-6xl font-black text-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.65)] backdrop-blur-sm sm:h-28 sm:w-28 sm:text-7xl"
            aria-label="Countdown"
          >
            {hud.countdown}
          </div>
        )}
      </div>

      <div className={`mx-auto w-full space-y-2 ${shortMode ? 'max-w-[340px]' : 'max-w-2xl'}`}>
        {!hud.revealed && (
          <div className="flex justify-center">
            <div className="rounded-xl border border-amber-300/75 bg-[#0d131c]/90 px-4 py-1 text-center text-xs font-black tracking-wide text-amber-100 shadow-lg sm:text-sm">
              {hud.promptText} · {hud.hintText}
            </div>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {hud.options.map((opt) => {
            const winHighlight = hud.revealed && opt.isWinner;
            const dimWrong = hud.revealed && !opt.isWinner;
            const meta = CTA_META[opt.cta] ?? CTA_META.LIKE;
            const Icon = meta.icon;
            return (
              <div
                key={`${hud.round}_${opt.assetId}`}
                className={`relative flex flex-col items-center justify-center rounded-xl border-2 px-1.5 py-2.5 text-center shadow-xl backdrop-blur-sm transition-all duration-300 sm:px-2 sm:py-3 ${
                  winHighlight
                    ? 'scale-105 border-emerald-300 bg-emerald-600/92 text-white'
                    : dimWrong
                      ? 'border-slate-700/60 bg-[#0d131c]/65 opacity-45 text-slate-300'
                      : 'border-slate-500/75 bg-[#0d131c]/90 text-white'
                }`}
              >
                <span
                  className={`mb-1 flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-black tracking-wide sm:text-[10px] ${
                    winHighlight ? 'bg-emerald-200 text-emerald-950' : `${meta.bg} ${meta.text}`
                  }`}
                >
                  <Icon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  <span>{opt.cta}</span>
                </span>
                <span className={`font-extrabold leading-tight ${shortMode ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
                  {opt.label}
                </span>
                {winHighlight && (
                  <CheckCircle2 className="absolute right-1.5 top-1.5 h-4 w-4 text-emerald-100" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
