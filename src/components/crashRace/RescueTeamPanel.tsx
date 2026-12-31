import { Play, Repeat, Square } from 'lucide-react';
import { MAP_PRESETS } from '../../sim/catalog.ts';

interface RescueTeamPanelProps {
  active: boolean;
  mapId: string;
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  autoLoop: boolean;
  onChangeMap: (mapId: string) => void;
  onChangeAspect: (aspect: '16:9' | '9:16') => void;
  onChangeLang: (lang: 'id' | 'en') => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

export function RescueTeamPanel(p: RescueTeamPanelProps) {
  return (
    <div className="space-y-2.5 text-xs">
      <div className="rounded-lg border border-red-400/35 bg-red-950/25 px-2.5 py-2 text-[11px] text-red-100 leading-snug">
        Cerita 3 babak: kecelakaan berasap, lomba <b>Pemadam / Ambulans / Polisi</b> padamkan api, lalu mobil dicuci bersih di <b>Cuci Busa</b>!
      </div>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Peta Awal</span>
        <select
          value={p.mapId}
          onChange={(e) => p.onChangeMap(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
        >
          <option value="random">Acak (Random 25 Map)</option>
          {MAP_PRESETS.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-0.5 border border-slate-700/70">
          {(['9:16', '16:9'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => p.onChangeAspect(r)}
              className={`rounded-md py-1 text-[10px] font-extrabold cursor-pointer ${
                p.aspect === r ? 'bg-red-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-0.5 border border-slate-700/70">
          {(['id', 'en'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => p.onChangeLang(l)}
              className={`rounded-md py-1 text-[10px] font-extrabold uppercase cursor-pointer ${
                p.lang === l ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={p.onToggleAutoLoop}
        aria-pressed={p.autoLoop}
        className={`flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer ${
          p.autoLoop
            ? 'border-emerald-400/60 bg-emerald-950/50 text-emerald-200'
            : 'border-slate-700 bg-slate-900 text-slate-400'
        }`}
      >
        <Repeat className="h-3.5 w-3.5" />
        Auto-Loop Ganti Map: {p.autoLoop ? 'Aktif' : 'Mati'}
      </button>

      {p.active ? (
        <button
          type="button"
          onClick={p.onStop}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2 text-xs font-black text-white shadow hover:bg-rose-500 cursor-pointer"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
          Stop Tim Penyelamat
        </button>
      ) : (
        <button
          type="button"
          onClick={p.onStart}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-400 py-2 text-xs font-black text-slate-950 shadow hover:bg-red-300 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Mulai Tim Penyelamat
        </button>
      )}
    </div>
  );
}
