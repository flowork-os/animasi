import { useMemo } from 'react';
import { Flame, Play, Square } from 'lucide-react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { listVideoGenActorOptions } from '../../engine/videoGen/actorHelper.ts';

interface CrashRacePanelProps {
  active: boolean;
  heroAssetId: string;
  mapId: string;
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  onChangeHero: (assetId: string) => void;
  onChangeMap: (mapId: string) => void;
  onChangeAspect: (aspect: '16:9' | '9:16') => void;
  onChangeLang: (lang: 'id' | 'en') => void;
  onStart: () => void;
  onStop: () => void;
}

const SELECT_CLS = 'w-full rounded bg-slate-900 border border-slate-600/60 px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-orange-400';

export function CrashRacePanel({
  active,
  heroAssetId,
  mapId,
  aspect,
  lang,
  onChangeHero,
  onChangeMap,
  onChangeAspect,
  onChangeLang,
  onStart,
  onStop,
}: CrashRacePanelProps) {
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

      {active ? (
        <button
          type="button"
          onClick={onStop}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>Stop Crash Race</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStart}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Flame className="w-3.5 h-3.5" />
          <span>Mulai Crash Race</span>
          <Play className="w-3 h-3 fill-current" />
        </button>
      )}

      <p className="text-[10px] text-slate-400 leading-snug">
        3 pembalap ngebut di lintasan penuh rintangan langsung di viewport utama: lompatan ramp, terbalik slow-mo, api/asap, ban lepas, iklan tepi jalan, dan truk pemadam penyelamat. Bisa direkam atau diunduh ke MP4 lewat tombol MP4 di kanan atas.
      </p>
    </div>
  );
}
