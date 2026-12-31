import { Play, Square, Trophy } from 'lucide-react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { TUG_VEHICLE_ROSTER, type TugClashStyle, type TugMatchFormat } from '../../sim/tugOfWar/index.ts';

interface TugOfWarPanelProps {
  active: boolean;
  heroAssetId: string;
  rivalAssetId: string;
  mapId: string;
  format: TugMatchFormat;
  clashStyle: TugClashStyle;
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  autoLoop: boolean;
  onChangeHero: (id: string) => void;
  onChangeRival: (id: string) => void;
  onChangeMap: (id: string) => void;
  onChangeFormat: (f: TugMatchFormat) => void;
  onChangeClashStyle: (s: TugClashStyle) => void;
  onChangeAspect: (a: '16:9' | '9:16') => void;
  onChangeLang: (l: 'id' | 'en') => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

const SELECT_CLS = 'w-full rounded bg-slate-900 border border-slate-600/60 px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-amber-400';

export function TugOfWarPanel(p: TugOfWarPanelProps) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        <select value={p.format} onChange={(e) => p.onChangeFormat(e.target.value as TugMatchFormat)} className={SELECT_CLS}>
          <option value="tournament">Turnamen 8</option>
          <option value="duel">Duel 1v1 VS</option>
        </select>
        <select value={p.clashStyle} onChange={(e) => p.onChangeClashStyle(e.target.value as TugClashStyle)} className={SELECT_CLS}>
          <option value="tug">Tarik Tambang</option>
          <option value="push">Adu Dorong</option>
        </select>
      </div>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Kendaraan / Tank Kiri</span>
        <select value={p.heroAssetId} onChange={(e) => p.onChangeHero(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random)</option>
          {TUG_VEHICLE_ROSTER.map((v) => (
            <option key={v.assetId} value={v.assetId}>
              {v.label} ({v.weightTons}t)
            </option>
          ))}
        </select>
      </label>

      {p.format === 'duel' && (
        <label className="block space-y-1">
          <span className="text-[10px] font-bold text-slate-300">Lawan Kanan</span>
          <select value={p.rivalAssetId} onChange={(e) => p.onChangeRival(e.target.value)} className={SELECT_CLS}>
            <option value="random">Acak (Random)</option>
            {TUG_VEHICLE_ROSTER.map((v) => (
              <option key={v.assetId} value={v.assetId}>
                {v.label} ({v.weightTons}t)
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Peta Arena</span>
        <select value={p.mapId} onChange={(e) => p.onChangeMap(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random Map)</option>
          {MAP_IDS.map((id) => (
            <option key={id} value={id}>{MAP_MANIFESTS[id]?.name ?? id}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <select value={p.aspect} onChange={(e) => p.onChangeAspect(e.target.value as '16:9' | '9:16')} className={SELECT_CLS}>
          <option value="16:9">16:9 Desktop</option>
          <option value="9:16">9:16 Shorts</option>
        </select>
        <select value={p.lang} onChange={(e) => p.onChangeLang(e.target.value as 'id' | 'en')} className={SELECT_CLS}>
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
          className="h-3.5 w-3.5 accent-amber-500 cursor-pointer"
        />
      </label>

      {p.active ? (
        <button
          type="button"
          onClick={p.onStop}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>Stop Tarik Tambang</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={p.onStart}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Mulai Tarik Tambang</span>
          <Play className="w-3 h-3 fill-current" />
        </button>
      )}

      <p className="text-[10px] text-slate-400 leading-snug">
        Duel adu dorong atau tarik tambang 14 kendaraan &amp; tank berdasarkan bobot dan torsi di atas jembatan aspal. Mendukung Turnamen 8 Besar, Auto-Loop map random, dan export MP4.
      </p>
    </div>
  );
}
