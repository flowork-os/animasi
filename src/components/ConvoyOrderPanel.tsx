import { Play, Repeat, Square, TrainFront } from 'lucide-react';
import {
  CUSTOM_CONVOY_PRESETS,
  MAX_CUSTOM_CONVOY_CHARS,
  parseCustomConvoyList,
  type ConvoySequenceMode,
} from '../sim/convoyOrder/index.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../sim/eduAutoDirector.ts';

interface ConvoyOrderPanelProps {
  active: boolean;
  sequenceMode: ConvoySequenceMode;
  customText: string;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  autoLoop: boolean;
  onChangeSequenceMode: (mode: ConvoySequenceMode) => void;
  onChangeCustomText: (text: string) => void;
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
  { id: 'custom', label: 'Kustom Kata' },
];

export function ConvoyOrderPanel({
  active, sequenceMode, customText, lang, format, autoLoop,
  onChangeSequenceMode, onChangeCustomText, onChangeLang, onChangeFormat,
  onToggleAutoLoop, onStart, onStop,
}: ConvoyOrderPanelProps) {
  const customList = parseCustomConvoyList(customText);

  return (
    <div className="space-y-2 rounded-lg border border-amber-400/35 bg-slate-900/70 p-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
        <TrainFront className="h-3.5 w-3.5" />
        <span>Konvoi Rakit (E4)</span>
      </div>

      <div className="space-y-1">
        <span className="block text-[10px] font-medium text-slate-400">Urutan Gerbong</span>
        <div className="grid grid-cols-2 gap-1">
          {SEQ_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeSequenceMode(opt.id)}
              className={`rounded-md border py-1 text-[10px] font-bold transition ${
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

      {sequenceMode === 'custom' && (
        <div className="space-y-1.5 rounded-md border border-amber-400/30 bg-slate-950/60 p-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <label htmlFor="convoy-custom-input" className="font-semibold text-amber-200">
              Kata / Nama (pisah koma)
            </label>
            <span className="text-slate-400">
              {customList.length} ronde · maks {MAX_CUSTOM_CONVOY_CHARS}
            </span>
          </div>
          <input
            id="convoy-custom-input"
            type="text"
            value={customText}
            onChange={(e) => onChangeCustomText(e.target.value)}
            maxLength={140}
            placeholder="Contoh: jeruk,angur,durian"
            className="w-full rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-[11px] font-bold text-white outline-none focus:border-amber-400"
          />
          <div className="flex flex-wrap gap-1">
            {customList.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200"
              >
                {idx + 1}. {word}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {CUSTOM_CONVOY_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeCustomText(preset)}
                className={`rounded border px-1.5 py-0.5 text-[9px] font-bold transition ${
                  customText.trim().toLowerCase() === preset.toLowerCase()
                    ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                    : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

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

        {sequenceMode !== 'custom' ? (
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
        ) : (
          <div className="space-y-1">
            <span className="block text-[10px] font-medium text-slate-400">Antrean</span>
            <div className="rounded-md border border-emerald-400/40 bg-emerald-500/15 py-1 text-center text-[10px] font-bold text-emerald-200">
              {customList.length} kata
            </div>
          </div>
        )}
      </div>

      <p className="rounded-md bg-slate-800/60 px-2 py-1 text-[9.5px] leading-snug text-slate-300">
        Kendaraan bebas keliling peta tanpa jalur tetap untuk mencari &amp; merakit balok; gunakan koma untuk beberapa kata berurutan dari awal!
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
