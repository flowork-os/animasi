import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { buildKidsLivePreset, KIDS_LIVE_PRESETS } from '../../sim/kidsPresets.ts';
import { getKidsThemePatch } from '../../sim/pluggable.ts';
import { formatColoredVehicleName } from '../../sim/edu.ts';
import {
  OPERATOR_CHANNEL_NAME,
  type OperatorCommand,
  type OperatorStateSnapshot,
} from '../../components/RemoteOperatorView.tsx';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type {
  AppMode,
  BrushSettings,
  HudTelemetry,
  KidsPresetId,
  LiveStudioSettings,
  RunSettings,
  SceneObject,
  TerrainState,
  VisualSettings,
} from '../../sim/types.ts';
import { LIVE_SETTINGS_STORAGE_KEY, loadInitialLiveSettings } from '../defaults.ts';

interface UseLiveOperatorParams {
  mode: AppMode;
  mapName: string;
  setMapName: Dispatch<SetStateAction<string>>;
  telemetry: HudTelemetry;
  setTerrain: Dispatch<SetStateAction<TerrainState>>;
  setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  setVisual: Dispatch<SetStateAction<VisualSettings>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setBrush: Dispatch<SetStateAction<BrushSettings>>;
  setSelectedId: Dispatch<SetStateAction<string | null>>;
  setUiHidden: Dispatch<SetStateAction<boolean>>;
  audioEngine: StudioAudioEngine;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useLiveOperator({
  mode,
  mapName,
  setMapName,
  telemetry,
  setTerrain,
  setObjects,
  setVisual,
  setRunSettings,
  setBrush,
  setSelectedId,
  setUiHidden,
  audioEngine,
  viewportRef,
  showToast,
}: UseLiveOperatorParams) {
  const [liveSettings, setLiveSettings] = useState<LiveStudioSettings>(loadInitialLiveSettings);
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [liveFocusedObj, setLiveFocusedObj] = useState<SceneObject | null>(null);
  const [isOperatorRoute, setIsOperatorRoute] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#operator',
  );
  const activeKidsPresetIdxRef = useRef(0);
  const lastSpokenFocusIdRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LIVE_SETTINGS_STORAGE_KEY, JSON.stringify({ ...liveSettings, active: false }));
    } catch { /* ignore */ }
  }, [liveSettings]);

  useEffect(() => {
    document.body.dataset.state = liveSettings.active ? 'live' : mode === 'play' ? 'playing' : 'editor';
  }, [mode, liveSettings.active]);

  useEffect(() => {
    if (!liveSettings.active || liveSettings.eduLanguage === 'off' || !liveFocusedObj) return;
    if (liveFocusedObj.id === lastSpokenFocusIdRef.current) return;
    lastSpokenFocusIdRef.current = liveFocusedObj.id;
    const lang = liveSettings.eduLanguage === 'id' ? 'id' : 'en';
    const phrase = formatColoredVehicleName(liveFocusedObj.assetId, liveFocusedObj.name, liveFocusedObj.color, lang);
    audioEngine.playColoredVehicleVoice(liveFocusedObj.assetId, liveFocusedObj.color, phrase, lang);
  }, [liveSettings.active, liveSettings.eduLanguage, liveFocusedObj, audioEngine]);

  const handleLoadKidsPreset = useCallback(
    (id: KidsPresetId) => {
      const built = buildKidsLivePreset(id);
      const idx = KIDS_LIVE_PRESETS.findIndex((p) => p.id === id);
      if (idx >= 0) activeKidsPresetIdxRef.current = idx;
      setTerrain(built.terrain);
      setObjects(built.objects);
      setMapName(built.name);
      setVisual({ ...built.visual, ...getKidsThemePatch(liveSettings.visualTheme) });
      setRunSettings((r) => ({ ...r, active: true, paused: false, speed: built.runSpeed, loop: true, drawingTrack: false }));
      setSelectedId(null);
      setLiveFocusedObj(built.objects.find((o) => o.isMainVehicle) ?? built.objects[0] ?? null);
      showToast(`Preset "${built.name}" siap siar!`);
    },
    [liveSettings.visualTheme, setTerrain, setObjects, setMapName, setVisual, setRunSettings, setSelectedId, showToast],
  );

  useEffect(() => {
    if (!liveSettings.active || !liveSettings.autoSceneRotation) return;
    const ms = Math.max(1, liveSettings.sceneIntervalMin) * 60 * 1000;
    const id = window.setInterval(() => {
      activeKidsPresetIdxRef.current = (activeKidsPresetIdxRef.current + 1) % KIDS_LIVE_PRESETS.length;
      handleLoadKidsPreset(KIDS_LIVE_PRESETS[activeKidsPresetIdxRef.current].id);
    }, ms);
    return () => window.clearInterval(id);
  }, [liveSettings.active, liveSettings.autoSceneRotation, liveSettings.sceneIntervalMin, handleLoadKidsPreset]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyH') setUiHidden((v) => !v);
      else if (e.code === 'KeyL') {
        audioEngine.unlock();
        setLiveSettings((prev) => {
          const nextActive = !prev.active;
          if (nextActive) {
            setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setLiveModalOpen(false);
          }
          return { ...prev, active: nextActive };
        });
      } else if (e.code === 'KeyO') setLiveModalOpen((v) => !v);
      else if (e.code === 'Digit1') handleLoadKidsPreset('parade_warna');
      else if (e.code === 'Digit2') handleLoadKidsPreset('tanjakan_bola');
      else if (e.code === 'Digit3') handleLoadKidsPreset('kebun_traktor');
      else if (e.code === 'Digit4') handleLoadKidsPreset('pantai_pesawat');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audioEngine, handleLoadKidsPreset, setUiHidden, setRunSettings, setBrush]);

  useEffect(() => {
    const onHash = () => setIsOperatorRoute(window.location.hash === '#operator');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const operatorStateRef = useRef<OperatorStateSnapshot>({
    liveActive: false, banner: '', autoCamera: true, autoDayNight: false,
    eduLanguage: 'bilingual', visualTheme: 'sunny', gateCount: 0, damagePct: 0, mapName: 'Padang Rumput',
  });
  useEffect(() => {
    const snapshot: OperatorStateSnapshot = {
      liveActive: liveSettings.active, banner: liveSettings.showTitleBanner,
      autoCamera: liveSettings.autoCamera, autoDayNight: liveSettings.autoDayNight,
      eduLanguage: liveSettings.eduLanguage, visualTheme: liveSettings.visualTheme,
      gateCount: telemetry.gateCount, damagePct: telemetry.damagePct, mapName,
    };
    operatorStateRef.current = snapshot;
    if (isOperatorRoute || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.postMessage({ type: 'state_sync', payload: snapshot });
    ch.close();
  }, [isOperatorRoute, liveSettings.active, liveSettings.showTitleBanner, liveSettings.autoCamera, liveSettings.autoDayNight, liveSettings.eduLanguage, liveSettings.visualTheme, telemetry.gateCount, telemetry.damagePct, mapName]);

  useEffect(() => {
    if (isOperatorRoute || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.onmessage = (ev) => {
      const cmd = ev.data as OperatorCommand | undefined;
      if (!cmd) return;
      if (cmd.type === 'ping_state') ch.postMessage({ type: 'state_sync', payload: operatorStateRef.current });
      else if (cmd.type === 'toggle_live') {
        audioEngine.unlock();
        setLiveSettings((prev) => {
          const nextActive = cmd.active ?? !prev.active;
          if (nextActive) {
            setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setLiveModalOpen(false);
          }
          return { ...prev, active: nextActive };
        });
      } else if (cmd.type === 'load_preset') handleLoadKidsPreset(cmd.id);
      else if (cmd.type === 'update_settings') {
        setLiveSettings((prev) => {
          if (cmd.patch.visualTheme) setVisual((v) => ({ ...v, ...getKidsThemePatch(cmd.patch.visualTheme!) }));
          return { ...prev, ...cmd.patch };
        });
      } else if (cmd.type === 'reset_destructibles') { viewportRef.current?.resetDestructibles(); showToast('Bola & kotak direset dari Remote Operator.'); }
      else if (cmd.type === 'repair_vehicles') { viewportRef.current?.repairActiveVehicle(); showToast('Mobil diperbaiki dari Remote Operator.'); }
    };
    return () => ch.close();
  }, [isOperatorRoute, audioEngine, handleLoadKidsPreset, setRunSettings, setBrush, setVisual, viewportRef, showToast]);

  return {
    liveSettings, setLiveSettings, liveModalOpen, setLiveModalOpen,
    liveFocusedObj, setLiveFocusedObj, isOperatorRoute, setIsOperatorRoute,
    handleLoadKidsPreset,
  };
}
