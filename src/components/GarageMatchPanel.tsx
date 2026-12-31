import { Play, Repeat, Square, Warehouse } from 'lucide-react';
import type { EpisodeFormatPreset, EpisodeLang } from '../sim/eduAutoDirector.ts';
import type { GarageMatchTheme } from '../sim/garageMatch/index.ts';

interface GarageMatchPanelProps {
  active: boolean;
  theme: GarageMatchTheme;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  autoLoop: boolean;
  onChangeTheme: (theme: GarageMatchTheme) => void;
  onChangeLang: (lang: EpisodeLang) => void;
  onChangeFormat: (format: EpisodeFormatPreset) => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

const THEME_OPTIONS: Array<{ id: GarageMatchTheme; label: string }> = [
  { id: 'role', label: 'Fungsi' },
  { id: 'color', label: 'Warna' },
  { id: 'size', label: 'Ukuran' },
  { id: 'mixed', label: 'Campur' },
];

export function GarageMatchPanel({
  active, theme, lang, format, autoLoop,
  onChangeTheme, onChangeLang, onChangeFormat, onToggleAutoLoop, onStart, onStop,
}: GarageMatchPanelProps) {
  return (
    <div className="space-y-2 rounded-lg border border-sky-400/35 bg-slate-900/70 p-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
        <Warehouse className="h-3.5 w-3.5" />
        <span>Petualangan Parkir (E3)</span>
      </div>

      <div className="space-y-1">
        <span className="block text-[10px] font-medium text-slate-400">Tema Garasi</span>
        <div className="grid grid-cols-2 gap-1">
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTheme(t.id)}
              className={`rounded-md border py-1 text-[10px] font-bold transition ${
                theme === t.id
                  ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <div className="space-y-1">
          <span className="block text-[10px] font-medium text-slate-400">Bahasa</span>
          <div className="grid grid-cols-2 gap-1">
            {(['id', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`rounded-md border py-1 text-[10px] font-bold uppercase transition ${
                  lang === code
                    ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="block text-[10px] font-medium text-slate-400">Ronde</span>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => onChangeFormat('short_9_16')}
              className={`rounded-md border py-1 text-[10px] font-bold transition ${
                format === 'short_9_16'
                  ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              2
            </button>
            <button
              type="button"
              onClick={() => onChangeFormat('long_16_9')}
              className={`rounded-md border py-1 text-[10px] font-bold transition ${
                format === 'long_16_9'
                  ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              4
            </button>
          </div>
        </div>
      </div>

      <p className="rounded-md bg-slate-800/60 px-2 py-1 text-[9.5px] leading-snug text-slate-300">
        3 garasi terpisah lintas peta dengan papan <span className="font-bold text-sky-300">LIKE</span>,{' '}
        <span className="font-bold text-rose-300">COMMENT</span>,{' '}
        <span className="font-bold text-amber-300">SHARE</span> &amp; Reklame bersih di atas setiap atap garasi.
      </p>

      <button
        type="button"
        onClick={onToggleAutoLoop}
        className={`flex w-full items-center justify-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
          autoLoop
            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
            : 'border-slate-700 bg-slate-800/60 text-slate-400'
        }`}
      >
        <Repeat className="h-3 w-3" />
        <span>{autoLoop ? 'Ulang Episode Otomatis: Aktif' : 'Ulang Episode Otomatis: Mati'}</span>
      </button>

      {!active ? (
        <button
          type="button"
          onClick={onStart}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-sky-400 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Mulai Parkir Garasi!</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStop}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-[0.98]"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
          <span>Stop Parkir Garasi</span>
        </button>
      )}
    </div>
  );
}
