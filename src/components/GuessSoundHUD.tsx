import { CheckCircle2, MessageCircle, Share2, Square, ThumbsUp, Volume2 } from 'lucide-react';
import type { GuessSoundHudSnapshot } from '../sim/eduModes/guessSound.ts';

interface GuessSoundHUDProps {
  hud: GuessSoundHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  onStop?: () => void;
}

const ENGAGE_BADGES = [
  { label: 'LIKE', icon: ThumbsUp, bg: 'bg-sky-400', text: 'text-slate-950' },
  { label: 'SHARE', icon: Share2, bg: 'bg-amber-400', text: 'text-slate-950' },
  { label: 'COMMENT', icon: MessageCircle, bg: 'bg-rose-400', text: 'text-slate-950' },
] as const;

export function GuessSoundHUD({ hud, shortMode = false, compactTop = false, onStop }: GuessSoundHUDProps) {
  const isId = hud.lang === 'id';
  const isMystery = hud.phase === 'ACTION' || hud.phase === 'COUNTDOWN';
  const isReveal = hud.phase === 'REVEAL' || hud.phase === 'CELEBRATE';
  const showCountdown = hud.phase === 'COUNTDOWN' && hud.countdownValue > 0;

  const phaseLabel = isMystery
    ? isId ? 'DENGARKAN!' : 'LISTEN!'
    : isReveal
      ? isId ? 'TERUNGKAP!' : 'REVEALED!'
      : hud.phase === 'SETUP' || hud.phase === 'HOOK'
        ? isId ? 'MENUJU GARASI' : 'DRIVING IN'
        : isId ? 'SELESAI' : 'COMPLETE';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div
            className={`flex flex-col gap-1 rounded-xl border border-amber-400/55 bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm ${
              shortMode ? 'max-w-[72%]' : 'max-w-md'
            }`}
          >
            <div className="flex items-center gap-2">
              <Volume2 className={`h-4 w-4 shrink-0 text-amber-300 ${isMystery ? 'animate-pulse' : ''}`} />
              <span className="text-xs font-extrabold tracking-wide text-amber-200 sm:text-sm">
                {hud.badge}
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-200">
                {hud.roundIndex + 1}/{hud.roundCount}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  isReveal
                    ? 'bg-emerald-500/25 text-emerald-200'
                    : isMystery
                      ? 'bg-amber-500/25 text-amber-200'
                      : 'bg-sky-500/20 text-sky-200'
                }`}
              >
                {phaseLabel}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${Math.round(Math.max(0.03, Math.min(1, hud.progress)) * 100)}%` }}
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

        {isReveal && (
          <div className="flex justify-center">
            <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-950/92 px-5 py-2 text-center shadow-2xl backdrop-blur-sm">
              <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 sm:text-[11px]">
                {isId ? 'Hebat! Jawaban Benar!' : 'Great Job! Correct Answer!'}
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-2 text-base font-black text-white sm:text-xl">
                <span>{hud.winnerEmoji}</span>
                <span>
                  {isId ? `Ini suara ${hud.winnerLabel}!` : `That is ${hud.winnerLabel}!`}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BIG center question headline + glowing countdown matching recorded video overlay */}
      <div className="flex flex-1 flex-col items-center justify-start gap-3 pt-2 sm:pt-4">
        {isMystery && (
          <div className="rounded-2xl border-2 border-amber-300 bg-[#0d131c]/90 px-5 py-2 text-center shadow-[0_0_32px_rgba(251,191,36,0.45)] backdrop-blur-sm sm:px-7 sm:py-2.5">
            <div className={`font-black tracking-wide text-amber-200 ${shortMode ? 'text-lg' : 'text-xl sm:text-3xl'}`}>
              {isId ? 'SUARA APA INI?' : 'WHAT SOUND IS THIS?'}
            </div>
            <div className="mt-0.5 text-[11px] font-bold text-slate-100 sm:text-xs">
              {hud.winnerSoundHint || (isId ? 'Dengarkan suara dari garasi!' : 'Listen closely to the garage!')}
            </div>
          </div>
        )}
        {showCountdown && (
          <div
            className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-amber-300 bg-[#0d131c]/92 text-6xl font-black text-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.65)] backdrop-blur-sm sm:h-28 sm:w-28 sm:text-7xl"
            aria-label="Countdown"
          >
            {hud.countdownValue}
          </div>
        )}
      </div>

      <div className={`mx-auto w-full space-y-2 ${shortMode ? 'max-w-[340px]' : 'max-w-2xl'}`}>
        {isMystery && (
          <div className="flex justify-center">
            <div className="rounded-xl border border-amber-300/75 bg-[#0d131c]/90 px-4 py-1 text-center text-xs font-black tracking-wide text-amber-200 shadow-lg sm:text-sm">
              {isId ? 'Suara apakah di dalam garasi?' : 'What sound is inside the garage?'}
            </div>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {hud.gates.map((gate, idx) => {
            const winHighlight = isReveal && gate.isWinner;
            const dimWrong = isReveal && !gate.isWinner;
            const badge = ENGAGE_BADGES[idx] ?? ENGAGE_BADGES[0];
            const BadgeIcon = badge.icon;
            return (
              <div
                key={`${hud.roundIndex}_${gate.slotIndex}`}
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
                    winHighlight ? 'bg-emerald-200 text-emerald-950' : `${badge.bg} ${badge.text}`
                  }`}
                >
                  <BadgeIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  <span>{badge.label}</span>
                </span>
                <span className={`${shortMode ? 'text-2xl' : 'text-3xl'} leading-none`}>
                  {gate.emoji}
                </span>
                <span className={`mt-1 font-extrabold leading-tight ${shortMode ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
                  {gate.label}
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
