import { Palette, Play, Repeat, Square } from 'lucide-react';
import { COLOR_VEHICLE_POOL } from '../sim/colorMode/index.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../sim/eduAutoDirector.ts';

interface ColorModePanelProps {
  active: boolean;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  vehicleChoice: 'random' | string;
  autoLoop: boolean;
  onChangeLang: (lang: EpisodeLang) => void;
  onChangeFormat: (format: EpisodeFormatPreset) => void;
  onChangeVehicle: (choice: 'random' | string) => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

export function ColorModePanel({
  active,
  lang,
  format,
  vehicleChoice,
  autoLoop,
  onChangeLang,
  onChangeFormat,
  onChangeVehicle,
  onToggleAutoLoop,
  onStart,
  onStop,
}: ColorModePanelProps) {
  return (
    <div className="space-y-2 rounded-lg border border-fuchsia-400/35 bg-slate-900/70 p-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-fuchsia-200">
        <Palette className="h-3.5 w-3.5" />
        <span>Belajar Warna (Terowongan Cat)</span>
      </div>

      <div className="space-y-1">
        <label htmlFor="color-veh-select" className="block text-[10px] font-medium text-slate-400">
          Kendaraan Utama
        </label>
        <select
          id="color-veh-select"
          value={vehicleChoice}
          onChange={(e) => onChangeVehicle(e.target.value)}
          className="w-full rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-100 outline-none focus:border-fuchsia-400"
        >
          <option value="random">🎲 Acak (Random)</option>
          {COLOR_VEHICLE_POOL.map((v) => (
            <option key={v.assetId} value={v.assetId}>
              {v.emoji} {lang === 'en' ? v.labelEn : v.labelId}
            </option>
          ))}
        </select>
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
          <span className="block text-[10px] font-medium text-slate-400">Stasiun</span>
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
              4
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
              8
            </button>
          </div>
        </div>
      </div>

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
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-fuchsia-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg transition hover:bg-fuchsia-400 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Mulai Belajar Warna!</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStop}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-[0.98]"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
          <span>Stop Belajar Warna</span>
        </button>
      )}
    </div>
  );
}
