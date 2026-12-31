import { Play, Repeat, Square, TrainFront } from 'lucide-react';
import type { ConvoySequenceMode } from '../sim/convoyOrder/index.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../sim/eduAutoDirector.ts';

interface ConvoyOrderPanelProps {
  active: boolean;
  sequenceMode: ConvoySequenceMode;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  autoLoop: boolean;
  onChangeSequenceMode: (mode: ConvoySequenceMode) => void;
  onChangeLang: (lang: EpisodeLang) => void;
  onChangeFormat: (format: EpisodeFormatPreset) => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

const SEQ_OPTIONS: Array<{ id: ConvoySequenceMode; label: string }> = [
  { id: 'numbers_10', label: 'Angka 1–10' },
  { id: 'numbers_20', label: 'Angka 1–20' },
  { id: 'letters_az', label: 'Huruf A–Z' },
];

export function ConvoyOrderPanel({
  active, sequenceMode, lang, format, autoLoop,
  onChangeSequenceMode, onChangeLang, onChangeFormat, onToggleAutoLoop, onStart, onStop,
}: ConvoyOrderPanelProps) {
  return (
    <div className="space-y-2 rounded-lg border border-amber-400/35 bg-slate-900/70 p-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
        <TrainFront className="h-3.5 w-3.5" />
        <span>Konvoi Rakit (E4)</span>
      </div>

      <div className="space-y-1">
        <span className="block text-[10px] font-medium text-slate-400">Urutan Gerbong</span>
        <div className="grid grid-cols-3 gap-1">
          {SEQ_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeSequenceMode(opt.id)}
              className={`rounded-md border py-1 text-[9.5px] font-bold transition ${
                sequenceMode === opt.id
                  ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {opt.label}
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
                    ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="block text-[10px] font-medium text-slate-400">Panjang</span>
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
              6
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
              10+
            </button>
          </div>
        </div>
      </div>

      <p className="rounded-md bg-slate-800/60 px-2 py-1 text-[9.5px] leading-snug text-slate-300">
        Kendaraan mengumpulkan balok berurutan menjadi kereta gerbong panjang dengan suara angka/huruf &amp; banner Reklame rapi di gerbang akhir.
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
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Mulai Konvoi Rakit!</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStop}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-[0.98]"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
          <span>Stop Konvoi Rakit</span>
        </button>
      )}
    </div>
  );
}
