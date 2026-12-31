import { useMemo } from 'react';
import { Play, ShieldAlert, Square } from 'lucide-react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { listVideoGenActorOptions } from '../../engine/videoGen/actorHelper.ts';
import type { EscapeChaserKind } from '../../sim/escapeRun/index.ts';

interface EscapeRunPanelProps {
  active: boolean;
  heroAssetId: string;
  mapId: string;
  chaserKind: EscapeChaserKind | 'random';
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  autoLoop: boolean;
  onChangeHero: (assetId: string) => void;
  onChangeMap: (mapId: string) => void;
  onChangeChaser: (kind: EscapeChaserKind | 'random') => void;
  onChangeAspect: (aspect: '16:9' | '9:16') => void;
  onChangeLang: (lang: 'id' | 'en') => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

const SELECT_CLS = 'w-full rounded bg-slate-900 border border-slate-600/60 px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-orange-400';

export function EscapeRunPanel({
  active,
  heroAssetId,
  mapId,
  chaserKind,
  aspect,
  lang,
  autoLoop,
  onChangeHero,
  onChangeMap,
  onChangeChaser,
  onChangeAspect,
  onChangeLang,
  onToggleAutoLoop,
  onStart,
  onStop,
}: EscapeRunPanelProps) {
  const vehicles = useMemo(() => {
    const all = listVideoGenActorOptions();
    return all.filter((a) => a.group === 'vehicle' || a.group === 'aircraft');
  }, []);

  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Kendaraan Jagoan</span>
        <select value={heroAssetId} onChange={(e) => onChangeHero(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random)</option>
          {vehicles.map((v) => (
            <option key={v.assetId} value={v.assetId}>{v.name}</option>
          ))}
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Pengejar Raksasa</span>
        <select value={chaserKind} onChange={(e) => onChangeChaser(e.target.value as EscapeChaserKind | 'random')} className={SELECT_CLS}>
          <option value="random">Acak (Batu / Bola)</option>
          <option value="boulder">Batu Raksasa (Boulder)</option>
          <option value="physics_ball">Bola Pelangi Raksasa</option>
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Peta Lintasan</span>
        <select value={mapId} onChange={(e) => onChangeMap(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random Map)</option>
          {MAP_IDS.map((id) => (
            <option key={id} value={id}>{MAP_MANIFESTS[id]?.name ?? id}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <select value={aspect} onChange={(e) => onChangeAspect(e.target.value as '16:9' | '9:16')} className={SELECT_CLS}>
          <option value="16:9">16:9 Desktop</option>
          <option value="9:16">9:16 Shorts</option>
        </select>
        <select value={lang} onChange={(e) => onChangeLang(e.target.value as 'id' | 'en')} className={SELECT_CLS}>
          <option value="id">Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>

      <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-slate-900/70 px-2.5 py-1.5 cursor-pointer">
        <span className="text-[10px] font-bold text-slate-200">Auto-Loop (Map Random)</span>
        <input
          type="checkbox"
          checked={autoLoop}
          onChange={onToggleAutoLoop}
          className="h-3.5 w-3.5 accent-amber-500 cursor-pointer"
        />
      </label>

      {active ? (
        <button
          type="button"
          onClick={onStop}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>Stop Escape Run</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStart}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Mulai Escape Run</span>
          <Play className="w-3 h-3 fill-current" />
        </button>
      )}

      <p className="text-[10px] text-slate-400 leading-snug">
        3 kendaraan lari dikejar bola atau batu raksasa melewati ramp, trampolin, ring turbo, dan tong merah langsung di viewport utama. Saat Auto-Loop aktif, ronde baru otomatis mulai dengan map acak.
      </p>
    </div>
  );
}
