import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import {
  buildCrashRacePlan,
  type CrashEduCategory,
  type CrashRaceHudSnapshot,
  type CrashRacePlan,
  type CrashRaceVariant,
} from '../../sim/crashRace/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import { resolveNextRandomMapPreset, resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';
import type { AppMode, CameraMode, MapPresetId, TerrainState } from '../../sim/types.ts';

interface UseCrashRaceParams {
  audioEngine: StudioAudioEngine;
  terrain: TerrainState;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  setRecordAspect: Dispatch<SetStateAction<'16:9' | '9:16'>>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  applyLoadedPreset?: (id: MapPresetId, silent?: boolean, opts?: { skipAutoFocus?: boolean }) => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useCrashRace(p: UseCrashRaceParams) {
  const [heroAssetId, setHeroAssetId] = useState<string>('supercar_svj');
  const [mapId, setMapId] = useState<string>('mega_ramp');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('9:16');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [variant, setVariant] = useState<CrashRaceVariant>('stunt');
  const [eduCategory, setEduCategory] = useState<CrashEduCategory>('mixed');
  const [autoLoop, setAutoLoop] = useState(true);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plan, setPlan] = useState<CrashRacePlan | null>(null);
  const [hud, setHud] = useState<CrashRaceHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const lastMapRef = useRef<string>('mega_ramp');

  const launchRace = useCallback(
    (opts?: {
      hero?: string;
      map?: string;
      nextAspect?: '16:9' | '9:16';
      nextLang?: 'id' | 'en';
      nextVariant?: CrashRaceVariant;
      nextEduCategory?: CrashEduCategory;
      forceRandomDifferentMap?: boolean;
    }) => {
      const nextHero = opts?.hero ?? heroAssetId;
      const nextMap = opts?.map ?? mapId;
      const nextAspect = opts?.nextAspect ?? aspect;
      const nextLang = opts?.nextLang ?? lang;
      const nextVariant = opts?.nextVariant ?? variant;
      const nextEduCategory = opts?.nextEduCategory ?? eduCategory;

      p.audioEngine.unlock();
      p.deactivateAllModesExcept('challenge_crash_race');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('challenge_crash_race').audio);

      const seed = (Date.now() ^ Math.floor(Math.random() * 0xfffffff)) || 2026;
      const resolvedMapId = opts?.forceRandomDifferentMap
        ? resolveNextRandomMapPreset(lastMapRef.current || p.terrain.presetId, seed)
        : resolveOfflineMapPreset(nextMap || p.terrain.presetId || 'mega_ramp', seed);
      lastMapRef.current = resolvedMapId;
      if (p.applyLoadedPreset && resolvedMapId !== p.terrain.presetId) {
        p.applyLoadedPreset(resolvedMapId, true, { skipAutoFocus: true });
      }

      const nextPlan = buildCrashRacePlan({
        seed,
        mapId: resolvedMapId,
        heroAssetId: nextHero,
        lang: nextLang,
        durationSec: 50,
        variant: nextVariant,
        eduCategory: nextEduCategory,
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
    [aspect, eduCategory, heroAssetId, lang, mapId, p, variant],
  );

  const handleStartCrashRace = useCallback(() => {
    launchRace();
    p.showToast(variant === 'edu' ? 'Crash Race Edukasi dimulai!' : 'Stunt Crash Race dimulai!');
  }, [launchRace, p, variant]);

  const handleRestartCrashRace = useCallback(() => {
    launchRace();
  }, [launchRace]);

  const handleCrashRaceLoopNext = useCallback(() => {
    if (!autoLoop) return;
    launchRace({ forceRandomDifferentMap: true });
  }, [autoLoop, launchRace]);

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
    variant,
    setVariant,
    eduCategory,
    setEduCategory,
    autoLoop,
    setAutoLoop,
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
    handleCrashRaceLoopNext,
    handleStopCrashRace,
  };
}
