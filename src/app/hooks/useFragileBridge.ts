import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import { resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';
import {
  buildFragileBridgePlan,
  type BridgeSurfaceKind,
  type FragileBridgeHudSnapshot,
  type FragileBridgePlan,
} from '../../sim/fragileBridge/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, MapPresetId, TerrainState } from '../../sim/types.ts';
import { pickRandomPresetId } from '../defaults.ts';

interface UseFragileBridgeParams {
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

export function useFragileBridge(p: UseFragileBridgeParams) {
  const [surfaceKind, setSurfaceKind] = useState<BridgeSurfaceKind | 'random'>('random');
  const [mapId, setMapId] = useState<string>('pesisir');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('9:16');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [autoLoop, setAutoLoop] = useState<boolean>(true);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plan, setPlan] = useState<FragileBridgePlan | null>(null);
  const [hud, setHud] = useState<FragileBridgeHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const roundRef = useRef(1);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;
  const lastMapIdRef = useRef<MapPresetId>('pesisir');

  const launch = useCallback(
    (opts?: { forceRandomMap?: boolean; resetRound?: boolean }) => {
      p.audioEngine.unlock();
      p.deactivateAllModesExcept('challenge_fragile_bridge');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('challenge_fragile_bridge').audio);

      const seed = (Date.now() ^ Math.floor(Math.random() * 0xfffffff)) || 2026;
      const currentMap = lastMapIdRef.current || p.terrain.presetId || 'pesisir';
      const resolvedMapId: MapPresetId = opts?.forceRandomMap
        ? pickRandomPresetId(currentMap)
        : resolveOfflineMapPreset(mapId || p.terrain.presetId || 'pesisir', seed);

      let mapLabel: string | null = null;
      if (resolvedMapId !== p.terrain.presetId || opts?.forceRandomMap) {
        const loaded = p.applyLoadedPreset(resolvedMapId, true, { skipAutoFocus: true });
        mapLabel = loaded.preset.name;
      }
      lastMapIdRef.current = resolvedMapId;
      roundRef.current = opts?.resetRound ? 1 : roundRef.current + 1;

      const nextPlan = buildFragileBridgePlan({
        seed,
        mapId: resolvedMapId,
        lang,
        surfaceKind,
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
    [aspect, lang, mapId, p, surfaceKind],
  );

  const handleStartFragileBridge = useCallback(() => {
    const res = launch({ resetRound: true });
    p.showToast(res.mapLabel ? `Jembatan Rapuh dimulai — ${res.mapLabel}!` : 'Jembatan Rapuh dimulai!');
  }, [launch, p]);

  const handleRestartFragileBridge = useCallback(() => {
    const res = launch({ forceRandomMap: autoLoopRef.current, resetRound: true });
    p.showToast(res.mapLabel ? `Main lagi — ${res.mapLabel}!` : 'Jembatan Rapuh dimulai ulang!');
  }, [launch, p]);

  const handleStopFragileBridge = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    roundRef.current = 1;
    setPlan(null);
    setHud(null);
    setPaused(false);
    p.setMode('editor');
  }, [p]);

  const handleFragileBridgeLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Jembatan Rapuh selesai!');
      handleStopFragileBridge();
      return;
    }
    const res = launch({ forceRandomMap: true, resetRound: false });
    p.showToast(`Ronde ${res.round} — Map Acak: ${res.mapLabel ?? res.resolvedMapId}!`);
  }, [handleStopFragileBridge, launch, p]);

  return {
    surfaceKind, setSurfaceKind,
    mapId, setMapId,
    aspect, setAspect,
    lang, setLang,
    autoLoop, setAutoLoop,
    paused, setPaused,
    muted, setMuted,
    plan, setPlan,
    hud, setHud,
    runSeq,
    handleStartFragileBridge,
    handleRestartFragileBridge,
    handleStopFragileBridge,
    handleFragileBridgeLoopNext,
  };
}
