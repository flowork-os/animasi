import { MapPin, Play, RotateCcw, Sparkles, Square, Volume2 } from 'lucide-react';
import type { EpisodeFormatPreset, EpisodeLang } from '../sim/eduAutoDirector.ts';
import {
  getGuessSoundLaneLabel,
  type GuessSoundHudSnapshot,
  type SoundQuizTheme,
} from '../sim/eduModes/guessSound.ts';

interface GuessSoundControlsProps {
  active: boolean;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  theme?: SoundQuizTheme;
  historyCount: number;
  lastSeedCode: string | null;
  lastTitle: string | null;
  onLangChange: (lang: EpisodeLang) => void;
  onFormatChange: (format: EpisodeFormatPreset) => void;
  onThemeChange?: (theme: SoundQuizTheme) => void;
  onStartRandom: () => void;
  onStop: () => void;
  onResetHistory: () => void;
}

export function GuessSoundControls({
  active,
  lang,
  format,
  theme = 'mixed',
  historyCount,
  lastSeedCode,
  lastTitle,
  onLangChange,
  onFormatChange,
  onThemeChange,
  onStartRandom,
  onStop,
  onResetHistory,
}: GuessSoundControlsProps) {
  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
          <Volume2 className="w-3.5 h-3.5" />
          <span>Tebak Suara! (Stop Garasi)</span>
        </div>
        <span className="font-mono-num text-[10px] text-slate-400">
          {historyCount} unik
        </span>
      </div>

      {/* Category Theme Selector */}
      {onThemeChange && (
        <div className="grid grid-cols-3 rounded-lg border border-slate-700/80 overflow-hidden bg-slate-900/70">
          {([
            { id: 'mixed', label: 'Campur' },
            { id: 'animals_birds', label: 'Burung/Hewan' },
            { id: 'vehicles_heroes', label: 'Kendaraan' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onThemeChange(opt.id)}
              className={`py-1.5 px-1 text-[10px] font-semibold transition cursor-pointer ${
                theme === opt.id
                  ? 'bg-emerald-500/30 text-emerald-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5">
        <div className="flex rounded-lg border border-slate-700/80 overflow-hidden bg-slate-900/70">
          {(['id', 'en'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onLangChange(code)}
              className={`flex-1 py-1 text-[11px] font-semibold transition cursor-pointer ${
                lang === code
                  ? 'bg-amber-500/30 text-amber-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg border border-slate-700/80 overflow-hidden bg-slate-900/70">
          {([
            { id: 'short_9_16', label: '9:16' },
            { id: 'long_16_9', label: '16:9' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onFormatChange(opt.id)}
              className={`flex-1 py-1 text-[11px] font-semibold transition cursor-pointer ${
                format === opt.id
                  ? 'bg-sky-500/30 text-sky-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onStartRandom}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow transition cursor-pointer"
        >
          {active ? <Sparkles className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          <span>{active ? 'Episode Acak Baru' : 'Mulai Tebak Suara'}</span>
        </button>
        {active && (
          <button
            type="button"
            onClick={onStop}
            aria-label="Hentikan Tebak Suara"
            className="px-2.5 py-2 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/50 text-rose-100 transition cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        )}
        <button
          type="button"
          onClick={onResetHistory}
          aria-label="Reset Riwayat Anti-Duplikat"
          title="Reset riwayat episode unik"
          className="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600/60 text-slate-300 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {lastSeedCode && (
        <div className="rounded-lg border border-slate-700/70 bg-slate-950/60 px-2.5 py-1.5 text-[10px] leading-relaxed text-slate-300">
          <div className="flex items-center justify-between font-mono-num text-amber-300/90">
            <span>{lastSeedCode}</span>
            <span>{format === 'short_9_16' ? 'Shorts' : 'Long-Form'}</span>
          </div>
          {lastTitle && <div className="truncate text-slate-200 font-medium">{lastTitle}</div>}
        </div>
      )}
    </div>
  );
}

interface GuessSoundHUDProps {
  hud: GuessSoundHudSnapshot | null;
  onNextRandom?: () => void;
}

export function GuessSoundHUD({ hud, onNextRandom }: GuessSoundHUDProps) {
  if (!hud || !hud.active || hud.phase === 'IDLE') return null;

  const isEn = hud.lang === 'en';
  const showReveal = hud.phase === 'REVEAL' || hud.phase === 'CELEBRATE';
  const isApproaching = hud.phase === 'HOOK' || hud.phase === 'SETUP';
  const laneLabel = getGuessSoundLaneLabel(hud.lanePreset, hud.lang);

  return (
    <div
      data-testid="guess-sound-hud"
      className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between py-6 px-4"
    >
      {/* Top Quiz Header */}
      <div className="flex flex-col items-center gap-2 max-w-lg text-center">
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
            <div className="text-2xl sm:text-3xl font-black text-white drop-shadow">
              {hud.title}
            </div>
            <div className="text-xs font-semibold text-amber-300 mt-1">
              {isEn
                ? 'Watch it roll in, stop at the garage, and guess its name!'
                : 'Tonton melaju, berhenti di garasi, lalu tebak namanya!'}
            </div>
          </div>
        )}

        {hud.phase === 'SETUP' && (
          <div className="mt-1 rounded-2xl bg-slate-950/85 border border-amber-400/60 px-5 py-2 shadow-xl">
            <div className="text-sm sm:text-base font-extrabold text-amber-200">
              {isEn ? 'Approaching Mystery Garage...' : 'Menuju Garasi Misteri...'}
            </div>
          </div>
        )}

        {(hud.phase === 'ACTION' || hud.phase === 'COUNTDOWN') && (
          <div className="mt-1 rounded-2xl bg-sky-950/90 border border-sky-400/70 px-5 py-2 shadow-xl">
            <div className="text-[10px] font-black uppercase tracking-widest text-rose-300">
              {hud.stoppedAtGarage
                ? isEn
                  ? 'STOPPED AT GARAGE'
                  : 'BERHENTI DI GARASI!'
                : isApproaching
                  ? isEn
                    ? 'APPROACHING'
                    : 'MELAJU...'
                  : ''}
            </div>
            <div className="text-base sm:text-lg font-extrabold text-sky-100">
              {isEn ? 'Listen & Guess the Name!' : 'Dengarkan & Tebak Namanya!'}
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
              <div className="text-xs font-extrabold text-amber-300 mt-0.5">
                {hud.winnerSoundHint}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Center Countdown / CTA */}
      <div className="flex flex-col items-center">
        {hud.phase === 'COUNTDOWN' && hud.countdownValue > 0 && (
          <div className="w-28 h-28 rounded-full bg-amber-500 border-4 border-white shadow-2xl flex items-center justify-center animate-bounce">
            <span className="font-mono-num text-6xl font-black text-slate-950">
              {hud.countdownValue}
            </span>
          </div>
        )}

        {(hud.phase === 'CTA' || hud.phase === 'DONE') && (
          <div className="pointer-events-auto rounded-2xl bg-slate-950/90 border-2 border-amber-400 px-6 py-4 text-center shadow-2xl max-w-sm">
            <div className="text-xl font-black text-white">
              {isEn ? 'Great Job!' : 'Hebat Sekali!'}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {isEn
                ? 'Follow for more unique sound quizzes!'
                : 'Jangan lupa like & subscribe untuk kuis suara berikutnya!'}
            </div>
            <div className="font-mono-num text-[10px] text-amber-300 mt-1.5">
              Seed: {hud.seedCode}
            </div>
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

      {/* Bottom 3 Name Choice Cards (no emoji spoiler until REVEAL!) */}
      <div className="flex flex-col items-center gap-2 w-full max-w-2xl">
        <div className="grid grid-cols-3 gap-2.5 w-full">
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
          <div
            className="h-full bg-amber-400 transition-all duration-150"
            style={{ width: `${Math.round(hud.progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
