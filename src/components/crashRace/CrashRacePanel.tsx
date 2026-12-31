import { useMemo, useState } from 'react';
import { Flame, Play } from 'lucide-react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { listVideoGenActorOptions } from '../../engine/videoGen/actorHelper.ts';
import { CrashRaceLiveModal } from './CrashRaceLiveModal.tsx';

interface CrashRacePanelProps {
  defaultMapId: string;
}

const SELECT_CLS = 'w-full rounded bg-slate-900 border border-slate-600/60 px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-orange-400';

export function CrashRacePanel({ defaultMapId }: CrashRacePanelProps) {
  const [heroAssetId, setHeroAssetId] = useState<string>('supercar_svj');
  const [mapId, setMapId] = useState<string>(defaultMapId || 'mega_ramp');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [liveOpen, setLiveOpen] = useState(false);

  const vehicles = useMemo(() => {
    const all = listVideoGenActorOptions();
    return all.filter((a) => a.group === 'vehicle' || a.group === 'aircraft');
  }, []);

  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Kendaraan Jagoan</span>
        <select value={heroAssetId} onChange={(e) => setHeroAssetId(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random)</option>
          {vehicles.map((v) => (
            <option key={v.assetId} value={v.assetId}>{v.name}</option>
          ))}
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Peta Lintasan</span>
        <select value={mapId} onChange={(e) => setMapId(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random Map)</option>
          {MAP_IDS.map((id) => (
            <option key={id} value={id}>{MAP_MANIFESTS[id]?.name ?? id}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <select value={aspect} onChange={(e) => setAspect(e.target.value as '16:9' | '9:16')} className={SELECT_CLS}>
          <option value="16:9">16:9 Desktop</option>
          <option value="9:16">9:16 Shorts</option>
        </select>
        <select value={lang} onChange={(e) => setLang(e.target.value as 'id' | 'en')} className={SELECT_CLS}>
          <option value="id">Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>

      <button
        type="button"
        onClick={() => setLiveOpen(true)}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
      >
        <Flame className="w-3.5 h-3.5" />
        <span>Mulai Crash Race</span>
        <Play className="w-3 h-3 fill-current" />
      </button>

      <p className="text-[10px] text-slate-400 leading-snug">
        3 pembalap ngebut di jalan aspal penuh rintangan, lompatan ramp, terbalik slow-mo, api/asap, ban lepas, iklan tepi jalan, dan truk pemadam penyelamat. Bisa diunduh langsung ke MP4 lewat tombol MP4 di kanan atas.
      </p>

      <CrashRaceLiveModal
        open={liveOpen}
        mapId={mapId}
        heroAssetId={heroAssetId}
        aspect={aspect}
        lang={lang}
        onClose={() => setLiveOpen(false)}
      />
    </div>
  );
}
