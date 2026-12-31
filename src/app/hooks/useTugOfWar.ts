import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import { resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';
import {
  buildTugPlan,
  type TugClashStyle,
  type TugHudSnapshot,
  type TugMatchFormat,
  type TugPlan,
} from '../../sim/tugOfWar/index.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, MapPresetId, TerrainState } from '../../sim/types.ts';
import { pickRandomPresetId } from '../defaults.ts';

interface UseTugOfWarParams {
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

export function useTugOfWar(p: UseTugOfWarParams) {
  const [heroAssetId, setHeroAssetId] = useState<string>('monster_truck');
  const [rivalAssetId, setRivalAssetId] = useState<string>('tank_abrams');
  const [mapId, setMapId] = useState<string>('mega_ramp');
  const [format, setFormat] = useState<TugMatchFormat>('tournament');
  const [clashStyle, setClashStyle] = useState<TugClashStyle>('tug');
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [autoLoop, setAutoLoop] = useState<boolean>(true);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plan, setPlan] = useState<TugPlan | null>(null);
  const [hud, setHud] = useState<TugHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const roundRef = useRef(1);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;
  const lastMapIdRef = useRef<MapPresetId>('mega_ramp');

  const launch = useCallback(
    (opts?: { forceRandomMap?: boolean; resetRound?: boolean }) => {
      p.audioEngine.unlock();
      p.deactivateAllModesExcept('challenge_tug_of_war');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('challenge_tug_of_war').audio);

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

      const nextPlan = buildTugPlan({
        seed,
        mapId: resolvedMapId,
        lang,
        format,
        clashStyle,
        heroAssetId,
        rivalAssetId,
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
    [aspect, clashStyle, format, heroAssetId, lang, mapId, p, rivalAssetId],
  );

  const handleStartTugOfWar = useCallback(() => {
    const res = launch({ resetRound: true });
    const modeLabel = clashStyle === 'push' ? 'Adu Dorong' : 'Tarik Tambang';
    p.showToast(res.mapLabel ? `${modeLabel} dimulai — ${res.mapLabel}!` : `${modeLabel} dimulai!`);
  }, [clashStyle, launch, p]);

  const handleRestartTugOfWar = useCallback(() => {
    const res = launch({ forceRandomMap: autoLoopRef.current, resetRound: true });
    const modeLabel = clashStyle === 'push' ? 'Adu Dorong' : 'Tarik Tambang';
    p.showToast(res.mapLabel ? `Main lagi — ${res.mapLabel}!` : `${modeLabel} dimulai ulang!`);
  }, [clashStyle, launch, p]);

  const handleStopTugOfWar = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    roundRef.current = 1;
    setPlan(null);
    setHud(null);
    setPaused(false);
    p.setMode('editor');
  }, [p]);

  const handleTugOfWarLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Turnamen Tarik Tambang selesai!');
      handleStopTugOfWar();
      return;
    }
    const res = launch({ forceRandomMap: true, resetRound: false });
    p.showToast(`Seri ${res.round} — Map Acak: ${res.mapLabel ?? res.resolvedMapId}!`);
  }, [handleStopTugOfWar, launch, p]);

  return {
    heroAssetId, setHeroAssetId,
    rivalAssetId, setRivalAssetId,
    mapId, setMapId,
    format, setFormat,
    clashStyle, setClashStyle,
    aspect, setAspect,
    lang, setLang,
    autoLoop, setAutoLoop,
    paused, setPaused,
    muted, setMuted,
    plan, setPlan,
    hud, setHud,
    runSeq,
    handleStartTugOfWar,
    handleRestartTugOfWar,
    handleStopTugOfWar,
    handleTugOfWarLoopNext,
  };
}
