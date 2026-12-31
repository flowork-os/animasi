import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import { resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';
import {
  buildSqueezeGatePlan,
  type SqueezeGateHudSnapshot,
  type SqueezeGatePlan,
  type SqueezeGateStyle,
} from '../../sim/squeezeGate/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, MapPresetId, TerrainState } from '../../sim/types.ts';
import { pickRandomPresetId } from '../defaults.ts';

interface UseSqueezeGateParams {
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

export function useSqueezeGate(p: UseSqueezeGateParams) {
  const [style, setStyle] = useState<SqueezeGateStyle | 'random'>('mixed');
  const [vehicleCount, setVehicleCount] = useState<number>(6);
  const [mapId, setMapId] = useState<string>('mega_ramp');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('9:16');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [autoLoop, setAutoLoop] = useState<boolean>(true);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plan, setPlan] = useState<SqueezeGatePlan | null>(null);
  const [hud, setHud] = useState<SqueezeGateHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const roundRef = useRef(1);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;
  const lastMapIdRef = useRef<MapPresetId>('mega_ramp');

  const launch = useCallback(
    (opts?: { forceRandomMap?: boolean; resetRound?: boolean }) => {
      p.audioEngine.unlock();
      p.deactivateAllModesExcept('challenge_squeeze_gate');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('challenge_squeeze_gate').audio);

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

      const nextPlan = buildSqueezeGatePlan({
        seed,
        mapId: resolvedMapId,
        lang,
        style,
        vehicleCount,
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
    [aspect, lang, mapId, p, style, vehicleCount],
  );

  const handleStartSqueezeGate = useCallback(() => {
    const res = launch({ resetRound: true });
    p.showToast(res.mapLabel ? `Bisa Lewat? dimulai — ${res.mapLabel}!` : 'Bisa Lewat? dimulai!');
  }, [launch, p]);

  const handleRestartSqueezeGate = useCallback(() => {
    const res = launch({ forceRandomMap: autoLoopRef.current, resetRound: true });
    p.showToast(res.mapLabel ? `Main lagi — ${res.mapLabel}!` : 'Bisa Lewat? dimulai ulang!');
  }, [launch, p]);

  const handleStopSqueezeGate = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    roundRef.current = 1;
    setPlan(null);
    setHud(null);
    setPaused(false);
    p.setMode('editor');
  }, [p]);

  const handleSqueezeGateLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Bisa Lewat? selesai!');
      handleStopSqueezeGate();
      return;
    }
    const res = launch({ forceRandomMap: true, resetRound: false });
    p.showToast(`Ronde ${res.round} — Map Acak: ${res.mapLabel ?? res.resolvedMapId}!`);
  }, [handleStopSqueezeGate, launch, p]);

  return {
    style, setStyle,
    vehicleCount, setVehicleCount,
    mapId, setMapId,
    aspect, setAspect,
    lang, setLang,
    autoLoop, setAutoLoop,
    paused, setPaused,
    muted, setMuted,
    plan, setPlan,
    hud, setHud,
    runSeq,
    handleStartSqueezeGate,
    handleRestartSqueezeGate,
    handleStopSqueezeGate,
    handleSqueezeGateLoopNext,
  };
}
