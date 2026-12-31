import { useEffect, useState } from 'react';
import { FolderPlus, Play, Repeat, Sparkles, Square } from 'lucide-react';
import { getCachedCustomQuizItems, subscribeCustomQuizStore } from '../engine/customQuizStore.ts';
import { filterCustomItemsForMode } from '../sim/customQuiz/index.ts';
import type { EpisodeFormatPreset } from '../sim/eduAutoDirector.ts';
import type { ShadowQuizLang, ShadowQuizTheme } from '../sim/shadowQuiz/index.ts';
import { CustomQuizModal } from './CustomQuizModal.tsx';

interface ShadowQuizPanelProps {
  active: boolean;
  theme: ShadowQuizTheme;
  lang: ShadowQuizLang;
  format: EpisodeFormatPreset;
  autoLoop: boolean;
  onChangeTheme: (theme: ShadowQuizTheme) => void;
  onChangeLang: (lang: ShadowQuizLang) => void;
  onChangeFormat: (format: EpisodeFormatPreset) => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

const THEME_OPTIONS: Array<{ id: ShadowQuizTheme; label: string }> = [
  { id: 'mixed', label: 'Campur' },
  { id: 'vehicles', label: 'Kendaraan' },
  { id: 'animals', label: 'Hewan' },
  { id: 'characters', label: 'Hero' },
  { id: 'custom', label: 'Kustom' },
];

export function ShadowQuizPanel({
  active, theme, lang, format, autoLoop,
  onChangeTheme, onChangeLang, onChangeFormat, onToggleAutoLoop, onStart, onStop,
}: ShadowQuizPanelProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customCount, setCustomCount] = useState(() => filterCustomItemsForMode(getCachedCustomQuizItems(), 'shadow').length);

  useEffect(() => subscribeCustomQuizStore(() => {
    setCustomCount(filterCustomItemsForMode(getCachedCustomQuizItems(), 'shadow').length);
  }), []);

  return (
    <div className="space-y-2 rounded-lg border border-amber-400/35 bg-slate-900/75 p-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Tebak Bayangan 3D! (Tur Peta)</span>
      </div>

      <div className="space-y-1">
        <span className="block text-[10px] font-medium text-slate-400">Kategori Siluet</span>
        <div className="grid grid-cols-2 gap-1">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTheme(opt.id)}
              className={`rounded-md border px-1.5 py-1 text-[10px] font-semibold transition ${
                opt.id === 'custom' ? 'col-span-2 ' : ''
              }${
                theme === opt.id
                  ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {opt.id === 'custom' ? `${opt.label} (${customCount})` : opt.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setCustomOpen(true)}
        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-sky-400/45 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200 transition hover:bg-sky-500/25"
      >
        <FolderPlus className="h-3 w-3" />
        <span>Kelola Soal Kustom ({customCount})</span>
      </button>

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
                  lang === code ? 'border-sky-400 bg-sky-500/25 text-sky-100' : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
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
                format === 'short_9_16' ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100' : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              3
            </button>
            <button
              type="button"
              onClick={() => onChangeFormat('long_16_9')}
              className={`rounded-md border py-1 text-[10px] font-bold transition ${
                format === 'long_16_9' ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100' : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              6
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleAutoLoop}
        className={`flex w-full items-center justify-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
          autoLoop ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-slate-700 bg-slate-800/60 text-slate-400'
        }`}
      >
        <Repeat className="h-3 w-3" />
        <span>{autoLoop ? 'Ulang Episode Otomatis: Aktif' : 'Ulang Episode Otomatis: Mati'}</span>
      </button>

      {!active ? (
        <button
          type="button"
          onClick={onStart}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-400 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Mulai Tebak Bayangan!</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStop}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-[0.98]"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
          <span>Stop Tebak Bayangan</span>
        </button>
      )}

      <CustomQuizModal open={customOpen} defaultTarget="both" onClose={() => setCustomOpen(false)} />
    </div>
  );
}
