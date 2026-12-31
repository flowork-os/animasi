import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import { resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';
import {
  buildDominoPlan,
  type DominoHudSnapshot,
  type DominoPattern,
  type DominoPlan,
} from '../../sim/dominoChain/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, MapPresetId, TerrainState } from '../../sim/types.ts';
import { pickRandomPresetId } from '../defaults.ts';

interface UseDominoChainParams {
  audioEngine: StudioAudioEngine;
  terrain: TerrainState;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  setRecordAspect: Dispatch<SetStateAction<'16:9' | '9:16'>>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  applyLoadedPreset: (
    id: MapPresetId,
    silent?: boolean,
    opts?: { skipAutoFocus?: boolean },
  ) => { preset: { name: string }; nextTerrain: TerrainState };
  showToast: (msg: string, durationMs?: number) => void;
}

export function useDominoChain(p: UseDominoChainParams) {
  const [heroAssetId, setHeroAssetId] = useState<string>('supercar_svj');
  const [pattern, setPattern] = useState<DominoPattern | 'random'>('curve_s');
  const [dominoCount, setDominoCount] = useState<number>(64);
  const [mapId, setMapId] = useState<string>('mega_ramp');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [autoLoop, setAutoLoop] = useState<boolean>(true);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plan, setPlan] = useState<DominoPlan | null>(null);
  const [hud, setHud] = useState<DominoHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const roundRef = useRef(1);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;
  const lastMapIdRef = useRef<MapPresetId>('mega_ramp');

  const launch = useCallback(
    (opts?: { forceRandomMap?: boolean; resetRound?: boolean }) => {
      p.audioEngine.unlock();
      p.deactivateAllModesExcept('challenge_domino_chain');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('challenge_domino_chain').audio);

      const seed = (Date.now() ^ Math.floor(Math.random() * 0xfffffff)) || 2026;
      const currentMap = lastMapIdRef.current || p.terrain.presetId || 'mega_ramp';
      const resolvedMapId: MapPresetId = opts?.forceRandomMap
        ? pickRandomPresetId(currentMap)
        : resolveOfflineMapPreset(mapId || p.terrain.presetId || 'mega_ramp', seed);

      let mapLabel: string | null = null;
      if (resolvedMapId !== p.terrain.presetId || opts?.forceRandomMap) {
        const loaded = p.applyLoadedPreset(resolvedMapId, true, { skipAutoFocus: true });
        mapLabel = loaded.preset.name;
      }
      lastMapIdRef.current = resolvedMapId;
      roundRef.current = opts?.resetRound ? 1 : roundRef.current + 1;

      const nextPlan = buildDominoPlan({
        seed,
        mapId: resolvedMapId,
        lang,
        pattern: opts?.forceRandomMap && pattern === 'random' ? 'random' : pattern,
        heroAssetId,
        dominoCount,
      });

      seqRef.current += 1;
      setPaused(false);
      setRunSeq(seqRef.current);
      setPlan(nextPlan);
      setHud(null);
      p.setRecordAspect(aspect);
      p.setCameraMode('cinematic');
      p.setMode('play');
      return { resolvedMapId, mapLabel, round: roundRef.current };
    },
    [aspect, dominoCount, heroAssetId, lang, mapId, p, pattern],
  );

  const handleStartDominoChain = useCallback(() => {
    const res = launch({ resetRound: true });
    p.showToast(res.mapLabel ? `Domino Chain dimulai — ${res.mapLabel}!` : 'Domino Chain dimulai!');
  }, [launch, p]);

  const handleRestartDominoChain = useCallback(() => {
    const res = launch({ forceRandomMap: autoLoopRef.current && mapId === 'random', resetRound: true });
    p.showToast(res.mapLabel ? `Main lagi — ${res.mapLabel}!` : 'Domino Chain dimulai ulang!');
  }, [launch, mapId, p]);

  const handleStopDominoChain = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    roundRef.current = 1;
    setPlan(null);
    setHud(null);
    setPaused(false);
    p.setMode('editor');
  }, [p]);

  const handleDominoChainLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Domino Chain selesai!');
      handleStopDominoChain();
      return;
    }
    const res = launch({ forceRandomMap: true, resetRound: false });
    p.showToast(`Ronde ${res.round} — Map Acak: ${res.mapLabel ?? res.resolvedMapId}!`);
  }, [handleStopDominoChain, launch, p]);

  return {
    heroAssetId, setHeroAssetId,
    pattern, setPattern,
    dominoCount, setDominoCount,
    mapId, setMapId,
    aspect, setAspect,
    lang, setLang,
    autoLoop, setAutoLoop,
    paused, setPaused,
    muted, setMuted,
    plan, setPlan,
    hud, setHud,
    runSeq,
    handleStartDominoChain,
    handleRestartDominoChain,
    handleStopDominoChain,
    handleDominoChainLoopNext,
  };
}
