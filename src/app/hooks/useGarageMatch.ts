import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../../sim/eduAutoDirector.ts';
import {
  buildGarageMatchEpisodePlan,
  type GarageMatchEpisodePlan,
  type GarageMatchHudSnapshot,
  type GarageMatchTheme,
} from '../../sim/garageMatch/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, SceneObject, TerrainState } from '../../sim/types.ts';
import type { RandomModeKey } from '../defaults.ts';

interface UseGarageMatchParams {
  audioEngine: StudioAudioEngine;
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

export function useGarageMatch(p: UseGarageMatchParams) {
  const [theme, setTheme] = useState<GarageMatchTheme>('role');
  const [lang, setLang] = useState<EpisodeLang>('id');
  const [format, setFormat] = useState<EpisodeFormatPreset>('short_9_16');
  const [autoLoop, setAutoLoop] = useState(true);
  const [plan, setPlan] = useState<GarageMatchEpisodePlan | null>(null);
  const [hud, setHud] = useState<GarageMatchHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;

  const launchEpisode = useCallback(
    (opts: { nextTheme: GarageMatchTheme; nextLang: EpisodeLang; nextFormat: EpisodeFormatPreset; shuffleMap: boolean }) => {
      p.audioEngine.unlock();
      if (opts.shuffleMap) p.prepareRandomMapAndActor('quiz');
      p.deactivateAllModesExcept('edu_garage_match');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_garage_match').audio);
      const nextPlan = buildGarageMatchEpisodePlan({
        seed: Date.now() ^ Math.floor(Math.random() * 0xffffffff),
        theme: opts.nextTheme,
        lang: opts.nextLang,
        format: opts.nextFormat,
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

  const handleStartGarageMatch = useCallback(() => {
    launchEpisode({ nextTheme: theme, nextLang: lang, nextFormat: format, shuffleMap: true });
    p.showToast(`Parkir Garasi dimulai (${format === 'short_9_16' ? '4 ronde' : '6 ronde'})!`);
  }, [format, lang, launchEpisode, p, theme]);

  const handleStopGarageMatch = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    setPlan(null);
    setHud(null);
    p.setMode('editor');
  }, [p]);

  const handleGarageMatchLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Semua ronde Parkir Garasi selesai!');
      setPlan(null);
      setHud(null);
      p.setMode('editor');
      return;
    }
    launchEpisode({ nextTheme: theme, nextLang: lang, nextFormat: format, shuffleMap: false });
  }, [format, lang, launchEpisode, p, theme]);

  return {
    theme, setTheme, lang, setLang, format, setFormat, autoLoop, setAutoLoop,
    plan, setPlan, hud, setHud, runSeq,
    handleStartGarageMatch, handleStopGarageMatch, handleGarageMatchLoopNext,
  };
}
