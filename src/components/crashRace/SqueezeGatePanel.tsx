import { Play, SlidersHorizontal, Square } from 'lucide-react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { SQUEEZE_STYLE_OPTIONS, type SqueezeGateStyle } from '../../sim/squeezeGate/index.ts';

interface SqueezeGatePanelProps {
  active: boolean;
  style: SqueezeGateStyle | 'random';
  vehicleCount: number;
  mapId: string;
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  autoLoop: boolean;
  onChangeStyle: (s: SqueezeGateStyle | 'random') => void;
  onChangeVehicleCount: (n: number) => void;
  onChangeMap: (id: string) => void;
  onChangeAspect: (a: '16:9' | '9:16') => void;
  onChangeLang: (l: 'id' | 'en') => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

const SELECT_CLS =
  'w-full rounded bg-slate-900 border border-slate-600/60 px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-cyan-400';

export function SqueezeGatePanel(p: SqueezeGatePanelProps) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        <select
          value={p.style}
          onChange={(e) => p.onChangeStyle(e.target.value as SqueezeGateStyle | 'random')}
          className={SELECT_CLS}
          aria-label="Jenis Gerbang"
        >
          <option value="random">Gerbang Acak</option>
          {SQUEEZE_STYLE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.labelId}
            </option>
          ))}
        </select>
        <select
          value={String(p.vehicleCount)}
          onChange={(e) => p.onChangeVehicleCount(Number(e.target.value))}
          className={SELECT_CLS}
          aria-label="Jumlah Kendaraan"
        >
          <option value="4">4 Kendaraan</option>
          <option value="6">6 Kendaraan</option>
          <option value="8">8 Kendaraan</option>
        </select>
      </div>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Peta Arena</span>
        <select value={p.mapId} onChange={(e) => p.onChangeMap(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random Map)</option>
          {MAP_IDS.map((id) => (
            <option key={id} value={id}>
              {MAP_MANIFESTS[id]?.name ?? id}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <select
          value={p.aspect}
          onChange={(e) => p.onChangeAspect(e.target.value as '16:9' | '9:16')}
          className={SELECT_CLS}
          aria-label="Rasio Video"
        >
          <option value="9:16">9:16 Shorts</option>
          <option value="16:9">16:9 Desktop</option>
        </select>
        <select
          value={p.lang}
          onChange={(e) => p.onChangeLang(e.target.value as 'id' | 'en')}
          className={SELECT_CLS}
          aria-label="Bahasa"
        >
          <option value="id">Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>

      <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-slate-900/70 px-2.5 py-1.5 cursor-pointer">
        <span className="text-[10px] font-bold text-slate-200">Auto-Loop (Map Random)</span>
        <input
          type="checkbox"
          checked={p.autoLoop}
          onChange={p.onToggleAutoLoop}
          className="h-3.5 w-3.5 accent-cyan-400 cursor-pointer"
        />
      </label>

      {p.active ? (
        <button
          type="button"
          onClick={p.onStop}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>Stop Bisa Lewat?</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={p.onStart}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Mulai Bisa Lewat?</span>
          <Play className="w-3 h-3 fill-current" />
        </button>
      )}

      <p className="text-[10px] text-slate-400 leading-snug">
        Uji kendaraan kecil hingga raksasa melewati celah &amp; palang menyempit. Dilengkapi intro tebak LIKE/SUBSCRIBE/KOMEN, banner iklan, slow-mo saat nyangkut, dan Auto-Loop map random.
      </p>
    </div>
  );
}
