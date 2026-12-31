import { useMemo } from 'react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { SCENE_MOOD_LIST } from '../../sim/sceneDirector/moods.ts';
import type { SceneMoodId } from '../../sim/sceneDirector/types.ts';
import {
  getVideoGenModeMeta,
  VIDEO_GEN_MODES,
  type VideoGenAspect,
  type VideoGenFps,
  type VideoGenMode,
  type VideoGenResolution,
} from '../../sim/videoGen/index.ts';
import { listVideoGenActorOptions } from '../../engine/videoGen/actorHelper.ts';

interface VideoGenTourFieldsProps {
  mode: VideoGenMode;
  setMode: (v: VideoGenMode) => void;
  actorId: string | 'random';
  setActorId: (v: string | 'random') => void;
  lang: 'id' | 'en';
  setLang: (v: 'id' | 'en') => void;
  customWordInput: string;
  setCustomWordInput: (v: string) => void;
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
  const modeMeta = getVideoGenModeMeta(p.mode);
  const eduModes = useMemo(() => VIDEO_GEN_MODES.filter((m) => m.group === 'edu'), []);
  const actionModes = useMemo(() => VIDEO_GEN_MODES.filter((m) => m.group === 'action'), []);
  const actorGroups = useMemo(() => {
    const all = listVideoGenActorOptions();
    return {
      character: all.filter((a) => a.group === 'character'),
      vehicle: all.filter((a) => a.group === 'vehicle'),
      aircraft: all.filter((a) => a.group === 'aircraft'),
    };
  }, []);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="text-[11px] font-bold text-slate-300">Mode Otomatis (20 Mode)</span>
          <select value={p.mode} onChange={(e) => p.setMode(e.target.value as VideoGenMode)} className={SELECT_CLS}>
            <optgroup label="Edukasi Otomatis">
              {eduModes.map((m) => (
                <option key={m.id} value={m.id}>
                  {p.lang === 'id' ? m.labelId : m.labelEn}
                </option>
              ))}
            </optgroup>
            <optgroup label="Aksi Otomatis">
              {actionModes.map((m) => (
                <option key={m.id} value={m.id}>
                  {p.lang === 'id' ? m.labelId : m.labelEn}
                </option>
              ))}
            </optgroup>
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

      <label className="block space-y-1">
        <span className="text-[11px] font-bold text-slate-300">Karakter / Kendaraan Utama</span>
        <select value={p.actorId} onChange={(e) => p.setActorId(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random dari Peta)</option>
          <optgroup label="Karakter">
            {actorGroups.character.map((a) => (
              <option key={a.assetId} value={a.assetId}>{a.name}</option>
            ))}
          </optgroup>
          <optgroup label="Kendaraan">
            {actorGroups.vehicle.map((a) => (
              <option key={a.assetId} value={a.assetId}>{a.name}</option>
            ))}
          </optgroup>
          <optgroup label="Pesawat &amp; Heli">
            {actorGroups.aircraft.map((a) => (
              <option key={a.assetId} value={a.assetId}>{a.name}</option>
            ))}
          </optgroup>
        </select>
      </label>

      {modeMeta.needsWords && (
        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-300">
            {p.mode === 'convoy_order' ? 'Kata Konvoi (Opsional, kosong = angka 1–5)' : 'Daftar Kata (pisahkan dengan koma)'}
          </span>
          <input
            type="text"
            value={p.customWordInput}
            onChange={(e) => p.setCustomWordInput(e.target.value)}
            placeholder={modeMeta.wordPlaceholder ?? 'Contoh: KUCING, GAJAH, MOBIL'}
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
          <select
            aria-label="Resolusi Export MP4"
            value={p.resolution}
            onChange={(e) => p.setResolution(e.target.value as VideoGenResolution)}
            className={SELECT_CLS}
          >
            <option value="720p">720p HD</option>
            <option value="1080p">1080p Full HD</option>
            <option value="2k">2K QHD (1440p)</option>
            <option value="4k">4K UHD (2160p)</option>
            <option value="8k">8K UHD (4320p)</option>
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
