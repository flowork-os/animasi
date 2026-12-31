import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import {
  buildColorEpisodePlan,
  type ColorEpisodePlan,
  type ColorModeHudSnapshot,
} from '../../sim/colorMode/index.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../../sim/eduAutoDirector.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, SceneObject, TerrainState } from '../../sim/types.ts';
import type { RandomModeKey } from '../defaults.ts';

interface UseColorModeParams {
  audioEngine: StudioAudioEngine;
  terrain: TerrainState;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  prepareRandomMapAndActor: (subMode: RandomModeKey) => {
    nextTerrain: TerrainState;
    nextObjects: SceneObject[];
    pickedActor: SceneObject | null;
    mapChanged: boolean;
  };
  showToast: (msg: string, durationMs?: number) => void;
}

export function useColorMode(p: UseColorModeParams) {
  const [lang, setLang] = useState<EpisodeLang>('id');
  const [format, setFormat] = useState<EpisodeFormatPreset>('short_9_16');
  const [vehicleChoice, setVehicleChoice] = useState<'random' | string>('random');
  const [autoLoop, setAutoLoop] = useState(true);
  const [plan, setPlan] = useState<ColorEpisodePlan | null>(null);
  const [hud, setHud] = useState<ColorModeHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;

  const launchEpisode = useCallback(
    (opts: { nextLang: EpisodeLang; nextFormat: EpisodeFormatPreset; nextVehicle: 'random' | string; shuffleMap: boolean }) => {
      p.audioEngine.unlock();
      const mapPrep = opts.shuffleMap ? p.prepareRandomMapAndActor('quiz') : null;
      const targetTerrain = mapPrep ? mapPrep.nextTerrain : p.terrain;
      p.deactivateAllModesExcept('edu_colors');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_colors').audio);
      const nextPlan = buildColorEpisodePlan({
        seed: Date.now() ^ Math.floor(Math.random() * 0xffffffff),
        lang: opts.nextLang,
        format: opts.nextFormat,
        stationCount: opts.nextFormat === 'short_9_16' ? 4 : 8,
        actorAssetId: opts.nextVehicle,
        terrainSize: targetTerrain.size,
      });
      seqRef.current += 1;
      setRunSeq(seqRef.current);
      setPlan(nextPlan);
      setHud(null);
      p.setCameraMode('cinematic');
      p.setMode('play');
    },
    [p],
  );

  const handleStartColorMode = useCallback(() => {
    launchEpisode({ nextLang: lang, nextFormat: format, nextVehicle: vehicleChoice, shuffleMap: true });
    p.showToast(`Belajar Warna dimulai (${format === 'short_9_16' ? '4 stasiun' : '8 stasiun'})!`);
  }, [format, lang, launchEpisode, p, vehicleChoice]);

  const handleStopColorMode = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    setPlan(null);
    setHud(null);
    p.setMode('editor');
  }, [p]);

  const handleColorModeLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Semua stasiun warna selesai!');
      setPlan(null);
      setHud(null);
      p.setMode('editor');
      return;
    }
    launchEpisode({ nextLang: lang, nextFormat: format, nextVehicle: vehicleChoice, shuffleMap: false });
  }, [format, lang, launchEpisode, p, vehicleChoice]);

  return {
    lang,
    setLang,
    format,
    setFormat,
    vehicleChoice,
    setVehicleChoice,
    autoLoop,
    setAutoLoop,
    plan,
    setPlan,
    hud,
    setHud,
    runSeq,
    handleStartColorMode,
    handleStopColorMode,
    handleColorModeLoopNext,
  };
}
