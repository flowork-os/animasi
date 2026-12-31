import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import {
  buildCrashRacePlan,
  type CrashRaceHudSnapshot,
  type CrashRacePlan,
} from '../../sim/crashRace/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import { resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';
import type { AppMode, CameraMode, TerrainState } from '../../sim/types.ts';

interface UseCrashRaceParams {
  audioEngine: StudioAudioEngine;
  terrain: TerrainState;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  setRecordAspect: Dispatch<SetStateAction<'16:9' | '9:16'>>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useCrashRace(p: UseCrashRaceParams) {
  const [heroAssetId, setHeroAssetId] = useState<string>('supercar_svj');
  const [mapId, setMapId] = useState<string>('mega_ramp');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plan, setPlan] = useState<CrashRacePlan | null>(null);
  const [hud, setHud] = useState<CrashRaceHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);

  const launchRace = useCallback(
    (opts?: { hero?: string; map?: string; nextAspect?: '16:9' | '9:16'; nextLang?: 'id' | 'en' }) => {
      const nextHero = opts?.hero ?? heroAssetId;
      const nextMap = opts?.map ?? mapId;
      const nextAspect = opts?.nextAspect ?? aspect;
      const nextLang = opts?.nextLang ?? lang;

      p.audioEngine.unlock();
      p.deactivateAllModesExcept('challenge_crash_race');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('challenge_crash_race').audio);

      const seed = (Date.now() ^ Math.floor(Math.random() * 0xfffffff)) || 2026;
      const resolvedMapId = resolveOfflineMapPreset(nextMap || p.terrain.presetId || 'mega_ramp', seed);
      const nextPlan = buildCrashRacePlan({
        seed,
        mapId: resolvedMapId,
        heroAssetId: nextHero,
        lang: nextLang,
        durationSec: 50,
      });

      seqRef.current += 1;
      setPaused(false);
      setRunSeq(seqRef.current);
      setPlan(nextPlan);
      setHud(null);
      p.setRecordAspect(nextAspect);
      p.setCameraMode('cinematic');
      p.setMode('play');
    },
    [aspect, heroAssetId, lang, mapId, p],
  );

  const handleStartCrashRace = useCallback(() => {
    launchRace();
    p.showToast('Stunt Crash Race dimulai!');
  }, [launchRace, p]);

  const handleRestartCrashRace = useCallback(() => {
    launchRace();
  }, [launchRace]);

  const handleStopCrashRace = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    setPlan(null);
    setHud(null);
    setPaused(false);
    p.setMode('editor');
  }, [p]);

  return {
    heroAssetId,
    setHeroAssetId,
    mapId,
    setMapId,
    aspect,
    setAspect,
    lang,
    setLang,
    paused,
    setPaused,
    muted,
    setMuted,
    plan,
    setPlan,
    hud,
    setHud,
    runSeq,
    handleStartCrashRace,
    handleRestartCrashRace,
    handleStopCrashRace,
  };
}
