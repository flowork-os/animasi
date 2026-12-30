import { MapPin, Sparkles, Volume2 } from 'lucide-react';
import { getGuessSoundLaneLabel, type GuessSoundHudSnapshot } from '../../sim/eduModes/guessSound.ts';

interface GuessSoundHUDProps {
  hud: GuessSoundHudSnapshot | null;
  shortMode?: boolean;
  onNextRandom?: () => void;
}

export function GuessSoundHUD({ hud, shortMode = false, onNextRandom }: GuessSoundHUDProps) {
  if (!hud || !hud.active || hud.phase === 'IDLE') return null;

  const isEn = hud.lang === 'en';
  const showReveal = hud.phase === 'REVEAL' || hud.phase === 'CELEBRATE';
  const isApproaching = hud.phase === 'HOOK' || hud.phase === 'SETUP';
  const laneLabel = getGuessSoundLaneLabel(hud.lanePreset, hud.lang);

  return (
    <div
      data-testid="guess-sound-hud"
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between pt-16 pb-36 ${shortMode ? 'px-2' : 'px-4'}`}
    >
      <div className={`flex flex-col items-center gap-2 text-center ${shortMode ? 'w-full max-w-[330px]' : 'max-w-lg'}`}>
        <div className="flex items-center gap-2 rounded-full bg-slate-950/85 border border-amber-400/60 px-4 py-1.5 shadow-lg">
          <Volume2 className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-extrabold tracking-wider text-amber-200 uppercase">
            {hud.badge}
          </span>
          <span className="text-[11px] font-mono-num text-slate-300">
            {Math.min(hud.roundIndex + 1, hud.roundCount)}/{hud.roundCount}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-bold tracking-wide text-slate-200/90 bg-slate-950/70 border border-white/15 rounded-full px-3 py-0.5">
          <MapPin className="w-3 h-3 text-sky-300" />
          <span className="uppercase">{hud.mapId.replaceAll('_', ' ')}</span>
          <span className="text-slate-500">•</span>
          <span className="text-amber-200">{laneLabel}</span>
        </div>

        {hud.phase === 'HOOK' && (
          <div className="mt-1 rounded-2xl bg-slate-950/85 border border-white/20 px-6 py-3 shadow-2xl">
            <div className="text-2xl sm:text-3xl font-black text-white drop-shadow">{hud.title}</div>
            <div className="text-xs font-semibold text-amber-300 mt-1">
              {isEn ? 'Drive around the map to each closed garage and guess what is inside!' : 'Keliling map menuju garasi tertutup, lalu tebak suara di dalamnya!'}
            </div>
          </div>
        )}

        {hud.phase === 'SETUP' && (
          <div className="mt-1 rounded-2xl bg-slate-950/85 border border-amber-400/60 px-5 py-2 shadow-xl">
            <div className="text-sm sm:text-base font-extrabold text-amber-200">
              {isEn ? 'Driving to the Closed Mystery Garage...' : 'Melaju ke Garasi Misteri Tertutup...'}
            </div>
          </div>
        )}

        {(hud.phase === 'ACTION' || hud.phase === 'COUNTDOWN') && (
          <div className="mt-1 rounded-2xl bg-sky-950/90 border border-sky-400/70 px-5 py-2 shadow-xl">
            <div className="text-[10px] font-black uppercase tracking-widest text-rose-300">
              {hud.stoppedAtGarage
                ? (isEn ? 'CLOSED GARAGE • SOUND INSIDE!' : 'GARASI TERTUTUP • SUARA KELUAR!')
                : isApproaching
                  ? (isEn ? 'APPROACHING' : 'MELAJU...')
                  : ''}
            </div>
            <div className="text-base sm:text-lg font-extrabold text-sky-100">
              {isEn ? 'What sound is inside the garage?' : 'Suara apa di dalam garasi ini?'}
            </div>
          </div>
        )}

        {showReveal && (
          <div className="mt-1 rounded-2xl bg-emerald-950/90 border-2 border-emerald-400 px-6 py-2.5 shadow-2xl">
            <div className="text-[11px] uppercase tracking-widest text-emerald-300 font-bold">
              {isEn ? 'The answer is' : 'Jawabannya adalah'}
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white">
              {hud.winnerEmoji} {hud.winnerLabel}!
            </div>
            {hud.winnerSoundHint && (
              <div className="text-xs font-extrabold text-amber-300 mt-0.5">{hud.winnerSoundHint}</div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col items-center">
        {hud.phase === 'COUNTDOWN' && hud.countdownValue > 0 && (
          <div className="w-28 h-28 rounded-full bg-amber-500 border-4 border-white shadow-2xl flex items-center justify-center animate-bounce">
            <span className="font-mono-num text-6xl font-black text-slate-950">{hud.countdownValue}</span>
          </div>
        )}

        {(hud.phase === 'CTA' || hud.phase === 'DONE') && (
          <div className="pointer-events-auto rounded-2xl bg-slate-950/90 border-2 border-amber-400 px-6 py-4 text-center shadow-2xl max-w-sm">
            <div className="text-xl font-black text-white">{isEn ? 'Great Job!' : 'Hebat Sekali!'}</div>
            <div className="text-xs text-slate-300 mt-1">
              {isEn ? 'Follow for more unique sound quizzes!' : 'Jangan lupa like & subscribe untuk kuis suara berikutnya!'}
            </div>
            <div className="font-mono-num text-[10px] text-amber-300 mt-1.5">Seed: {hud.seedCode}</div>
            {onNextRandom && (
              <button
                type="button"
                onClick={onNextRandom}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-4 py-2 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isEn ? 'Next Unique Episode' : 'Episode Acak Baru'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className={`flex flex-col items-center gap-2 w-full ${shortMode ? 'max-w-[330px]' : 'max-w-2xl'}`}>
        <div className={`grid grid-cols-3 w-full ${shortMode ? 'gap-1.5' : 'gap-2.5'}`}>
          {hud.gates.map((g) => {
            const revealed = showReveal || hud.phase === 'CTA' || hud.phase === 'DONE';
            const highlight = revealed && g.isWinner;
            const showNames = !isApproaching || revealed;
            return (
              <div
                key={g.slotIndex}
                className={`rounded-xl border-2 px-3 py-2 text-center shadow-lg transition-all ${
                  highlight
                    ? 'scale-105 bg-emerald-950/95 border-emerald-300 text-white'
                    : revealed
                      ? 'opacity-50 bg-slate-950/75 border-slate-700 text-slate-400'
                      : 'bg-slate-950/85 border-white/30 text-white'
                }`}
              >
                <div
                  className="mx-auto w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-slate-950 mb-1"
                  style={{ backgroundColor: g.hex }}
                >
                  {revealed ? g.emoji : g.slotIndex + 1}
                </div>
                <div className="text-[11px] sm:text-xs font-extrabold truncate">
                  {showNames ? g.label : isEn ? `Option ${g.slotIndex + 1}` : `Pilihan ${g.slotIndex + 1}`}
                </div>
              </div>
            );
          })}
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-900/80 overflow-hidden border border-white/15">
          <div className="h-full bg-amber-400 transition-all duration-150" style={{ width: `${Math.round(hud.progress * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}
