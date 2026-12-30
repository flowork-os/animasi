import { Play, RotateCcw, Sparkles, Square, Volume2 } from 'lucide-react';
import type { EpisodeFormatPreset, EpisodeLang } from '../../sim/eduAutoDirector.ts';
import type { SoundQuizTheme } from '../../sim/eduModes/guessSound.ts';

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
                theme === opt.id ? 'bg-emerald-500/30 text-emerald-100' : 'text-slate-400 hover:text-slate-200'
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
                lang === code ? 'bg-amber-500/30 text-amber-100' : 'text-slate-400 hover:text-slate-200'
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
                format === opt.id ? 'bg-sky-500/30 text-sky-100' : 'text-slate-400 hover:text-slate-200'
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
