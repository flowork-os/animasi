import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type RefObject, type SetStateAction } from 'react';
import { TIME_OF_DAY_PRESETS } from '../../sim/catalog.ts';
import {
  buildBattleBatchShortQueue, buildOneClickShortConfig, canBeBattleHero, clampRecordDurationSec,
  type BattleBatchShortItem, type BattleHudState, type BattleSettings, type BattleZoneId,
  type ConcreteBattleZoneId, type HeroSkinId,
} from '../../sim/battle.ts';
import type { SceneThemeEffect } from '../../sim/studioPro.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { AppMode, RecordResolution, RunSettings, SceneObject, TerrainState, TimeOfDay, VisualSettings } from '../../sim/types.ts';
import { buildBattleLaunchScene } from '../battleLaunchHelper.ts';
import type { RandomModeKey } from '../defaults.ts';

interface BattleOverrideCfg {
  zoneId?: BattleZoneId; battleMode?: BattleSettings['battleMode']; waveMode?: boolean; waveNumber?: number;
  autoDirector?: boolean; killCamSlowMo?: boolean; spawnCoverProps?: boolean; heroWeaponId?: string;
  heroSkin?: HeroSkinId; recordAspect?: '16:9' | '9:16'; timeOfDay?: TimeOfDay; weatherEffect?: SceneThemeEffect;
}

interface UseBattleSessionParams {
  objects: SceneObject[]; setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  setVisual: Dispatch<SetStateAction<VisualSettings>>; setThemeEffect: Dispatch<SetStateAction<SceneThemeEffect>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>; setRecordAspect: Dispatch<SetStateAction<'16:9' | '9:16'>>;
  recordResolution: RecordResolution; setIsRecordingVideo: Dispatch<SetStateAction<boolean>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setEduPopup: Dispatch<SetStateAction<{ tag: string; big: string; label: string; color: string; seq: number } | null>>;
  setToastMsg: Dispatch<SetStateAction<string | null>>;
  battleSettings: BattleSettings; setBattleSettings: Dispatch<SetStateAction<BattleSettings>>;
  battleActiveRef: MutableRefObject<boolean>; isRecordingRef: MutableRefObject<boolean>;
  battleAutoDownloadRef: MutableRefObject<boolean>; battleRecordFormatRef: MutableRefObject<'mp4' | 'webm'>;
  lastBattleZoneRef: MutableRefObject<ConcreteBattleZoneId | null>;
  eduPopupTimerRef: MutableRefObject<number | null>; toastTimerRef: MutableRefObject<number | null>;
  ensureMusicPlayingForRecordingRef: MutableRefObject<() => void>;
  showToastRef: MutableRefObject<(msg: string, durationMs?: number) => void>;
  audioEngine: StudioAudioEngine; viewportRef: RefObject<SimulatorViewportHandle | null>;
  prepareRandomMapAndActor: (subMode: RandomModeKey) => { nextTerrain: TerrainState; nextObjects: SceneObject[]; pickedActor: SceneObject | null; mapChanged: boolean };
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useBattleSession(p: UseBattleSessionParams) {
  const lastHeroSkinRef = useRef<HeroSkinId | null>(null);
  const battleAutoRecTimerRef = useRef<number | null>(null);
  const battleRecTickRef = useRef<number | null>(null);
  const battleLoopActiveRef = useRef(false);
  const battleClipSeqRef = useRef(0);
  const battleRecEndAtRef = useRef(0);
  const battleBatchTimerRef = useRef<number | null>(null);
  const battleBatchQueueRef = useRef<BattleBatchShortItem[]>([]);
  const launchBattleSessionRef = useRef<((overrideCfg?: BattleOverrideCfg) => void) | null>(null);
  const battleRecordAspectRef = useRef<'9:16' | '16:9'>(p.battleSettings.recordAspect === '16:9' ? '16:9' : '9:16');
  battleRecordAspectRef.current = p.battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';

  const [autoRecStatus, setAutoRecStatus] = useState({ active: false, remainingSec: 0, clipNum: 0, looping: false });
  const [battleBatchStatus, setBattleBatchStatus] = useState({ running: false, index: 0, total: 0 });
  const [battleHud, setBattleHud] = useState<BattleHudState | null>(null);
  const [heroHitMarker, setHeroHitMarker] = useState<{ kind: 'hit' | 'kill'; seq: number } | null>(null);
  const hitMarkerTimerRef = useRef<number | null>(null);

  const triggerHeroHitMarker = useCallback((kind: 'hit' | 'kill') => {
    setHeroHitMarker((prev) => ({ kind, seq: (prev?.seq ?? 0) + 1 }));
    if (hitMarkerTimerRef.current !== null) window.clearTimeout(hitMarkerTimerRef.current);
    hitMarkerTimerRef.current = window.setTimeout(() => { setHeroHitMarker(null); hitMarkerTimerRef.current = null; }, kind === 'kill' ? 320 : 180);
  }, []);

  useEffect(() => {
    try {
      const a: '9:16' | '16:9' = p.battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';
      window.localStorage.setItem('flow_battle_username_v1', (p.battleSettings.heroUsername ?? '').slice(0, 16));
      window.localStorage.setItem('flow_battle_rec_aspect_v1', a);
      window.localStorage.setItem('flow_battle_rec_dur_v1', String(clampRecordDurationSec(p.battleSettings.recordDurationSec, a)));
      window.localStorage.setItem('flow_battle_rec_loop_v1', p.battleSettings.recordLoop ? '1' : '0');
      window.localStorage.setItem('flow_battle_rec_fmt_v1', p.battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4');
      window.localStorage.setItem('flow_battle_auto_dl_v1', p.battleSettings.autoDownload !== false ? '1' : '0');
    } catch { /* ignore */ }
  }, [p.battleSettings.heroUsername, p.battleSettings.recordAspect, p.battleSettings.recordDurationSec, p.battleSettings.recordLoop, p.battleSettings.recordFormat, p.battleSettings.autoDownload]);

  useEffect(() => {
    p.audioEngine.setTtsSuppressed(p.battleSettings.active);
    if (p.battleSettings.active) {
      p.setEduPopup(null); p.setToastMsg(null);
      if (p.eduPopupTimerRef.current !== null) { window.clearTimeout(p.eduPopupTimerRef.current); p.eduPopupTimerRef.current = null; }
      if (p.toastTimerRef.current !== null) { window.clearTimeout(p.toastTimerRef.current); p.toastTimerRef.current = null; }
    }
    return () => { p.audioEngine.setTtsSuppressed(false); };
  }, [p.audioEngine, p.battleSettings.active]); // eslint-disable-line react-hooks/exhaustive-deps

  const launchBattleSession = useCallback((overrideCfg?: BattleOverrideCfg) => {
    p.audioEngine.unlock();
    const prepared = p.prepareRandomMapAndActor('battle');
    const hero = (prepared.pickedActor && canBeBattleHero(prepared.pickedActor) ? prepared.pickedActor : null)
      ?? prepared.nextObjects.find((o) => o.isMainVehicle && canBeBattleHero(o))
      ?? prepared.nextObjects.find((o) => canBeBattleHero(o));
    if (!hero) { p.showToast('Pilih kendaraan atau karakter (Roblox/Ninja) sebagai Utama terlebih dahulu.'); return; }
    if (overrideCfg?.recordAspect) p.setRecordAspect(overrideCfg.recordAspect);
    if (overrideCfg?.timeOfDay) p.setVisual((v) => ({ ...v, timeOfDay: overrideCfg.timeOfDay!, ...TIME_OF_DAY_PRESETS[overrideCfg.timeOfDay!] }));
    if (overrideCfg?.weatherEffect) p.setThemeEffect(overrideCfg.weatherEffect);
    const built = buildBattleLaunchScene({ effTerrain: prepared.nextTerrain, effObjects: prepared.nextObjects, hero, battleSettings: p.battleSettings, lastZoneId: p.lastBattleZoneRef.current, lastSkinId: lastHeroSkinRef.current, overrideCfg });
    p.lastBattleZoneRef.current = built.chosenZone.id; lastHeroSkinRef.current = built.chosenSkin.id;
    p.setObjects(built.nextObjects); p.deactivateAllModesExcept('battle');
    p.setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false, autoTraffic: false }));
    p.setBattleSettings((b) => ({
      ...b, active: true, battleMode: built.effMode, waveMode: built.effWaveMode, waveNumber: built.effWaveNum,
      autoDirector: overrideCfg?.autoDirector ?? b.autoDirector, killCamSlowMo: overrideCfg?.killCamSlowMo ?? b.killCamSlowMo,
      spawnCoverProps: built.effSpawnCover, airDrops: b.airDrops !== false, airstrikeMode: b.airstrikeMode !== false,
      ragdollKo: b.ragdollKo !== false, openingHook: b.openingHook !== false, heroSkin: built.chosenSkin.id,
      sniperMode: overrideCfg?.heroWeaponId ? overrideCfg.heroWeaponId === 'sniper_rail' : b.sniperMode,
      cameraPreset: overrideCfg?.heroWeaponId ? 'sniper' : b.cameraPreset,
      activeZoneId: built.chosenZone.id, activeZoneLabel: built.chosenZone.label, zoneVersion: (b.zoneVersion ?? 0) + 1,
    }));
    p.viewportRef.current?.switchActiveVehicle(hero.id); p.setMode('play');
  }, [p]);
  launchBattleSessionRef.current = launchBattleSession;

  const clearBattleAutoRecTimers = useCallback(() => {
    if (battleAutoRecTimerRef.current !== null) { window.clearTimeout(battleAutoRecTimerRef.current); battleAutoRecTimerRef.current = null; }
    if (battleRecTickRef.current !== null) { window.clearInterval(battleRecTickRef.current); battleRecTickRef.current = null; }
    battleLoopActiveRef.current = false; setAutoRecStatus({ active: false, remainingSec: 0, clipNum: 0, looping: false });
  }, []);

  const startRecTick = useCallback((dur: number, clipNum: number, looping: boolean) => {
    battleRecEndAtRef.current = Date.now() + dur * 1000; setAutoRecStatus({ active: true, remainingSec: dur, clipNum, looping });
    if (battleRecTickRef.current !== null) window.clearInterval(battleRecTickRef.current);
    battleRecTickRef.current = window.setInterval(() => setAutoRecStatus((prev) => ({ ...prev, remainingSec: Math.max(0, Math.ceil((battleRecEndAtRef.current - Date.now()) / 1000)) })), 250);
  }, []);

  const launchTimedBattleShort = useCallback((looping: boolean, durationSec: number, res: RecordResolution, aspectOverride?: '9:16' | '16:9') => {
    const targetAspect: '9:16' | '16:9' = aspectOverride ?? battleRecordAspectRef.current;
    const isLandscape = targetAspect === '16:9';
    const safeDur = clampRecordDurationSec(durationSec, targetAspect);
    const nextClipNum = ++battleClipSeqRef.current; battleLoopActiveRef.current = looping;
    if (battleAutoRecTimerRef.current !== null) window.clearTimeout(battleAutoRecTimerRef.current);
    if (battleRecTickRef.current !== null) window.clearInterval(battleRecTickRef.current);
    const preset = buildOneClickShortConfig(Date.now() * 0.001 + Math.random() * 100, p.lastBattleZoneRef.current, lastHeroSkinRef.current);
    const clipName = `${isLandscape ? 'yt-long' : 'short'}-${nextClipNum}-${preset.battleMode}-${preset.zone.id}-${safeDur}s-${res}`;
    launchBattleSessionRef.current?.({ zoneId: preset.zone.id, battleMode: preset.battleMode, waveMode: preset.battleMode !== 'chase', waveNumber: 1, autoDirector: true, killCamSlowMo: true, spawnCoverProps: true, heroWeaponId: preset.heroWeaponId, heroSkin: preset.heroSkin.id, recordAspect: targetAspect, timeOfDay: preset.timeOfDay, weatherEffect: preset.weatherEffect });
    battleAutoRecTimerRef.current = window.setTimeout(() => {
      p.ensureMusicPlayingForRecordingRef.current();
      const ok = p.viewportRef.current?.startVideoRecording(targetAspect, res, clipName, p.battleRecordFormatRef.current) ?? false;
      if (!ok) { clearBattleAutoRecTimers(); return; }
      p.setIsRecordingVideo(true); p.isRecordingRef.current = true; p.setToastMsg(null); startRecTick(safeDur, nextClipNum, looping);
      battleAutoRecTimerRef.current = window.setTimeout(() => {
        if (battleRecTickRef.current !== null) { window.clearInterval(battleRecTickRef.current); battleRecTickRef.current = null; }
        p.viewportRef.current?.stopVideoRecording(); p.setIsRecordingVideo(false); p.isRecordingRef.current = false;
        if (battleLoopActiveRef.current) battleAutoRecTimerRef.current = window.setTimeout(() => { if (battleLoopActiveRef.current) launchTimedBattleShort(true, safeDur, res, targetAspect); }, 750);
        else { setAutoRecStatus({ active: false, remainingSec: 0, clipNum: 0, looping: false }); p.showToastRef.current(`Rekaman ${isLandscape ? 'Landscape 16:9 ' : ''}${safeDur} dtk selesai! Cek daftar klip video untuk unduh.`); }
      }, safeDur * 1000);
    }, 240);
  }, [clearBattleAutoRecTimers, startRecTick, p]);

  const handleStopBatchBattleShorts = useCallback(() => {
    if (battleBatchTimerRef.current !== null) { window.clearTimeout(battleBatchTimerRef.current); battleBatchTimerRef.current = null; }
    clearBattleAutoRecTimers(); battleBatchQueueRef.current = [];
    p.viewportRef.current?.stopVideoRecording(); p.setIsRecordingVideo(false); p.isRecordingRef.current = false;
    setBattleBatchStatus({ running: false, index: 0, total: 0 });
  }, [clearBattleAutoRecTimers, p]);

  const runNextBattleBatchItem = useCallback((items: BattleBatchShortItem[], idx: number, aspect: '9:16' | '16:9' = '9:16') => {
    if (idx >= items.length) { handleStopBatchBattleShorts(); p.showToastRef.current(aspect === '16:9' ? 'Batch 5× Video Panjang 16:9 selesai! Buka daftar klip video untuk unduh.' : 'Batch 5× Short selesai! Buka daftar klip video untuk unduh.'); return; }
    const item = items[idx]; const cfg = item.config; const dur = clampRecordDurationSec(item.durationSec, aspect);
    setBattleBatchStatus({ running: true, index: idx + 1, total: items.length });
    launchBattleSessionRef.current?.({ zoneId: cfg.zone.id, battleMode: cfg.battleMode, waveMode: cfg.battleMode !== 'chase', waveNumber: 1, autoDirector: true, killCamSlowMo: true, spawnCoverProps: true, heroWeaponId: cfg.heroWeaponId, heroSkin: cfg.heroSkin.id, recordAspect: aspect, timeOfDay: cfg.timeOfDay, weatherEffect: cfg.weatherEffect });
    battleBatchTimerRef.current = window.setTimeout(() => {
      p.ensureMusicPlayingForRecordingRef.current();
      const ok = p.viewportRef.current?.startVideoRecording(aspect, p.recordResolution, `${item.filename}-${dur}s-${p.recordResolution}`, p.battleRecordFormatRef.current) ?? false;
      if (ok) { p.setIsRecordingVideo(true); p.isRecordingRef.current = true; startRecTick(dur, idx + 1, true); }
      battleBatchTimerRef.current = window.setTimeout(() => {
        if (battleRecTickRef.current !== null) { window.clearInterval(battleRecTickRef.current); battleRecTickRef.current = null; }
        p.viewportRef.current?.stopVideoRecording(); p.setIsRecordingVideo(false); p.isRecordingRef.current = false;
        battleBatchTimerRef.current = window.setTimeout(() => runNextBattleBatchItem(items, idx + 1, aspect), 700);
      }, dur * 1000);
    }, 280);
  }, [handleStopBatchBattleShorts, startRecTick, p]);

  const handleOneClickShort = useCallback(() => {
    p.audioEngine.unlock(); clearBattleAutoRecTimers(); battleClipSeqRef.current = 0;
    const aspect: '9:16' | '16:9' = p.battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';
    launchTimedBattleShort(Boolean(p.battleSettings.recordLoop), clampRecordDurationSec(p.battleSettings.recordDurationSec, aspect), p.recordResolution, aspect);
  }, [clearBattleAutoRecTimers, launchTimedBattleShort, p]);

  const handleStartBatchBattleShorts = useCallback(() => {
    if (!p.objects.find((o) => o.isMainVehicle && canBeBattleHero(o))) { p.showToast('Pilih kendaraan atau karakter (Roblox/Ninja) sebagai Utama terlebih dahulu.'); return; }
    p.audioEngine.unlock(); handleStopBatchBattleShorts();
    const aspect: '9:16' | '16:9' = p.battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';
    const items = buildBattleBatchShortQueue(5, Date.now() * 0.001 + Math.random() * 100, p.lastBattleZoneRef.current, clampRecordDurationSec(p.battleSettings.recordDurationSec, aspect), aspect);
    battleBatchQueueRef.current = items; runNextBattleBatchItem(items, 0, aspect);
  }, [handleStopBatchBattleShorts, runNextBattleBatchItem, p]);

  const handleStopBattle = useCallback(() => {
    clearBattleAutoRecTimers();
    if (battleBatchTimerRef.current !== null) handleStopBatchBattleShorts();
    else if (p.isRecordingRef.current) { p.viewportRef.current?.stopVideoRecording(); p.setIsRecordingVideo(false); p.isRecordingRef.current = false; }
    p.setBattleSettings((b) => ({ ...b, active: false })); setBattleHud(null); setHeroHitMarker(null);
    p.setObjects((prev) => prev.filter((o) => !o.isBattleProp && !o.isBoss));
  }, [clearBattleAutoRecTimers, handleStopBatchBattleShorts, p]);

  return {
    battleBatchTimerRef, autoRecStatus, battleBatchStatus, battleHud, setBattleHud,
    heroHitMarker, setHeroHitMarker, triggerHeroHitMarker, clearBattleAutoRecTimers,
    handleStartBattle: useCallback(() => launchBattleSession(), [launchBattleSession]),
    handleStopBattle, handleOneClickShort, handleStartBatchBattleShorts, handleStopBatchBattleShorts,
  };
}
