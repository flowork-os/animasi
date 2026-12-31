import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { SCENE_MOOD_LIST } from '../../sim/sceneDirector/moods.ts';
import type { SceneMoodId } from '../../sim/sceneDirector/types.ts';
import type {
  VideoGenAspect,
  VideoGenFps,
  VideoGenMode,
  VideoGenResolution,
} from '../../sim/videoGen/index.ts';

interface VideoGenTourFieldsProps {
  mode: VideoGenMode;
  setMode: (v: VideoGenMode) => void;
  lang: 'id' | 'en';
  setLang: (v: 'id' | 'en') => void;
  customAzInput: string;
  setCustomAzInput: (v: string) => void;
  mapId: string | 'random';
  setMapId: (v: string | 'random') => void;
  moodId: SceneMoodId | '';
  setMoodId: (v: SceneMoodId | '') => void;
  aspect: VideoGenAspect;
  setAspect: (v: VideoGenAspect) => void;
  resolution: VideoGenResolution;
  setResolution: (v: VideoGenResolution) => void;
  fps: VideoGenFps;
  setFps: (v: VideoGenFps) => void;
}

const SELECT_CLS = 'w-full rounded-lg bg-slate-900 border border-slate-600/60 px-2.5 py-2 text-slate-100 focus:outline-none focus:border-amber-400';

export function VideoGenTourFields(p: VideoGenTourFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Mode Tur</span>
          <select value={p.mode} onChange={(e) => p.setMode(e.target.value as VideoGenMode)} className={SELECT_CLS}>
            <option value="az">Auto A→Z (30 Adegan Plugin)</option>
            <option value="shapes">Shape Tour (10 Bentuk 3D)</option>
            <option value="custom_az">Custom Kata A→Z</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Bahasa</span>
          <select value={p.lang} onChange={(e) => p.setLang(e.target.value as 'id' | 'en')} className={SELECT_CLS}>
            <option value="id">Indonesia (ID)</option>
            <option value="en">English (EN)</option>
          </select>
        </label>
      </div>

      {p.mode === 'custom_az' && (
        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Kata Custom (pisahkan dengan koma)</span>
          <input
            type="text"
            value={p.customAzInput}
            onChange={(e) => p.setCustomAzInput(e.target.value)}
            placeholder="Contoh: KUCING, GAJAH, MOBIL"
            className={SELECT_CLS}
          />
        </label>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Peta (25 Map)</span>
          <select value={p.mapId} onChange={(e) => p.setMapId(e.target.value)} className={SELECT_CLS}>
            <option value="random">Acak (Random Map)</option>
            {MAP_IDS.map((id) => (
              <option key={id} value={id}>
                {MAP_MANIFESTS[id]?.name ?? id}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Mood Episode</span>
          <select value={p.moodId} onChange={(e) => p.setMoodId(e.target.value as SceneMoodId | '')} className={SELECT_CLS}>
            <option value="">Otomatis (Acak Bervariasi)</option>
            {SCENE_MOOD_LIST.map((m) => (
              <option key={m.id} value={m.id}>
                {p.lang === 'id' ? m.labelId : m.labelEn}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Rasio</span>
          <select value={p.aspect} onChange={(e) => p.setAspect(e.target.value as VideoGenAspect)} className={SELECT_CLS}>
            <option value="16:9">16:9 Desktop</option>
            <option value="9:16">9:16 Shorts</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Resolusi</span>
          <select value={p.resolution} onChange={(e) => p.setResolution(e.target.value as VideoGenResolution)} className={SELECT_CLS}>
            <option value="720p">720p HD</option>
            <option value="1080p">1080p Full HD</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">FPS</span>
          <select value={p.fps} onChange={(e) => p.setFps(Number(e.target.value) as VideoGenFps)} className={SELECT_CLS}>
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>
        </label>
      </div>
    </>
  );
}
