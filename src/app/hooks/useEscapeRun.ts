import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import { resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';
import {
  buildEscapeRunPlan,
  type EscapeChaserKind,
  type EscapeRunHudSnapshot,
  type EscapeRunPlan,
} from '../../sim/escapeRun/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, MapPresetId, TerrainState } from '../../sim/types.ts';
import { pickRandomPresetId } from '../defaults.ts';

interface UseEscapeRunParams {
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

export function useEscapeRun(p: UseEscapeRunParams) {
  const [heroAssetId, setHeroAssetId] = useState<string>('supercar_svj');
  const [mapId, setMapId] = useState<string>('mega_ramp');
  const [chaserKind, setChaserKind] = useState<EscapeChaserKind | 'random'>('random');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [autoLoop, setAutoLoop] = useState<boolean>(true);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plan, setPlan] = useState<EscapeRunPlan | null>(null);
  const [hud, setHud] = useState<EscapeRunHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const roundRef = useRef(1);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;
  const lastMapIdRef = useRef<MapPresetId>('mega_ramp');

  const launchRun = useCallback(
    (opts?: { forceRandomMap?: boolean; resetRound?: boolean }) => {
      p.audioEngine.unlock();
      p.deactivateAllModesExcept('challenge_escape_run');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('challenge_escape_run').audio);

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

      if (opts?.resetRound) {
        roundRef.current = 1;
      } else {
        roundRef.current += 1;
      }

      const nextPlan = buildEscapeRunPlan({
        seed,
        mapId: resolvedMapId,
        heroAssetId,
        chaserKind,
        lang,
        durationSec: 42,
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
    [aspect, chaserKind, heroAssetId, lang, mapId, p],
  );

  const handleStartEscapeRun = useCallback(() => {
    const res = launchRun({ resetRound: true });
    p.showToast(res.mapLabel ? `Escape Run dimulai — ${res.mapLabel}!` : 'Escape Run dimulai!');
  }, [launchRun, p]);

  const handleRestartEscapeRun = useCallback(() => {
    const res = launchRun({ forceRandomMap: autoLoopRef.current && mapId === 'random', resetRound: true });
    p.showToast(res.mapLabel ? `Main lagi — ${res.mapLabel}!` : 'Escape Run dimulai ulang!');
  }, [launchRun, mapId, p]);

  const handleStopEscapeRun = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    roundRef.current = 1;
    setPlan(null);
    setHud(null);
    setPaused(false);
    p.setMode('editor');
  }, [p]);

  const handleEscapeRunLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Escape Run selesai!');
      handleStopEscapeRun();
      return;
    }
    const res = launchRun({ forceRandomMap: true, resetRound: false });
    p.showToast(`Ronde ${res.round} — Map Acak: ${res.mapLabel ?? res.resolvedMapId}!`);
  }, [handleStopEscapeRun, launchRun, p]);

  return {
    heroAssetId,
    setHeroAssetId,
    mapId,
    setMapId,
    chaserKind,
    setChaserKind,
    aspect,
    setAspect,
    lang,
    setLang,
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
    handleStartEscapeRun,
    handleRestartEscapeRun,
    handleStopEscapeRun,
    handleEscapeRunLoopNext,
  };
}
