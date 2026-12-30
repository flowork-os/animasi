import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadSavedModeState, type AutoViewMode, type StudioMainMode, type StudioSubMode } from '../../components/RunPanel.tsx';
import type { SpellingHudState } from '../../components/SpellingPanel.tsx';
import { loadAdBillboardsConfig, saveAdBillboardsConfig } from '../../engine/adMediaStore.ts';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import type { AdValidationReport } from '../../sim/adPlatform.ts';
import { ECO_MODE_STORAGE_KEY } from '../../sim/edu.ts';
import { filterCleanAutoModeObjects, pickFallbackMainActor, resolveTourMainActor } from '../../sim/actorModes.ts';
import type {
  AppMode, AudioSettings, BrushSettings, CameraMode, DockTab, HudTelemetry, LightMode, MapPresetId,
  PanelVisibility, QualityLevel, RecordResolution, RunSettings, SceneObject, SpellingSettings,
  TerrainState, TurnSignal, VisualSettings,
} from '../../sim/types.ts';
import {
  DEFAULT_AUDIO_SETTINGS, DEFAULT_BRUSH_SETTINGS, DEFAULT_SPELLING_SETTINGS, DEFAULT_TELEMETRY, DEFAULT_VISIBILITY,
  loadBattleSettingsFromStorage, loadInitialAutoView, loadInitialEcoMode, loadInitialStudioData,
} from '../defaults.ts';

export function useStudioState() {
  const initialData = useMemo(() => loadInitialStudioData(), []);
  const autostartPlay = useMemo(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1',
    [],
  );

  const [mode, setMode] = useState<AppMode>(autostartPlay ? 'play' : 'editor');
  const [mapName, setMapName] = useState<string>(initialData.name);
  const [terrain, setTerrain] = useState<TerrainState>(initialData.terrain);
  const [objects, setObjects] = useState<SceneObject[]>(initialData.objects);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [, setActiveTab] = useState<DockTab>('kendaraan');
  const [quality, setQuality] = useState<QualityLevel>('medium');
  const [visual, setVisual] = useState<VisualSettings>(initialData.visual);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [brush, setBrush] = useState<BrushSettings>(DEFAULT_BRUSH_SETTINGS);
  const initialModeState = useMemo(() => {
    const saved = loadSavedModeState();
    return { main: saved.main, sub: saved.main === 'auto' ? saved.autoSub : saved.manualSub };
  }, []);
  const [runSettings, setRunSettings] = useState<RunSettings>({
    active: false, paused: false, drawingTrack: initialModeState.sub === 'track', speed: initialData.runSpeed, loop: true, subtle: false, autoTraffic: true, crashSlowMo: true,
  });
  const [spelling, setSpelling] = useState<SpellingSettings>(DEFAULT_SPELLING_SETTINGS);
  const [spellingHud, setSpellingHud] = useState<SpellingHudState | null>(null);
  const [mapSelection, setMapSelection] = useState<'random' | MapPresetId>('random');
  const [tourActorSelection, setTourActorSelection] = useState<'random' | string>('random');
  const [battleHeroSelection, setBattleHeroSelection] = useState<'random' | string>('random');
  const [battleSettings, setBattleSettings] = useState(loadBattleSettingsFromStorage);
  const battleAutoDownloadRef = useRef(battleSettings.autoDownload !== false);
  battleAutoDownloadRef.current = battleSettings.autoDownload !== false;
  const battleRecordFormatRef = useRef<'mp4' | 'webm'>(battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4');
  battleRecordFormatRef.current = battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4';

  const [ecoMode, setEcoMode] = useState<boolean>(loadInitialEcoMode);
  useEffect(() => { try { localStorage.setItem(ECO_MODE_STORAGE_KEY, ecoMode ? '1' : '0'); } catch { /* ignore */ } }, [ecoMode]);
  const [runPanelPos, setRunPanelPos] = useState({ x: 12, y: 76 });
  const [studioModeState, setStudioModeState] = useState<{ main: StudioMainMode; sub: StudioSubMode }>(initialModeState);
  const [visibility, setVisibility] = useState<PanelVisibility>(DEFAULT_VISIBILITY);
  const [uiHidden, setUiHidden] = useState(false);
  const [visualOpen, setVisualOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [saveMapOpen, setSaveMapOpen] = useState(false);
  const [proOpen, setProOpen] = useState(false);
  const [adBillboardsOpen, setAdBillboardsOpen] = useState(false);
  const [adBillboardsConfig, setAdBillboardsConfig] = useState<AdBillboardsConfig>(() => loadAdBillboardsConfig());
  const [adBillboardsResetNonce, setAdBillboardsResetNonce] = useState(0);
  const [adValidationReport, setAdValidationReport] = useState<AdValidationReport | null>(null);
  useEffect(() => { saveAdBillboardsConfig(adBillboardsConfig); }, [adBillboardsConfig]);

  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [autoView, setAutoView] = useState<AutoViewMode>(loadInitialAutoView);
  const handleChangeAutoView = useCallback((view: AutoViewMode) => {
    setAutoView(view);
    try { localStorage.setItem('flow_studio_auto_view_v1', view); } catch { /* ignore */ }
    setCameraMode(view === 'top' ? 'top' : view === 'follow' ? 'follow' : 'cinematic');
    setBattleSettings((b) => ({ ...b, cameraPreset: view === 'top' ? 'top' : view === 'follow' ? 'follow' : 'wide', sniperMode: false }));
  }, []);
  const [lightMode, setLightMode] = useState<LightMode>('low');
  const [turnSignal, setTurnSignal] = useState<TurnSignal>('none');
  const [hoverActive, setHoverActive] = useState(false);
  const [hornPressed, setHornPressed] = useState(false);
  const [touchInput, setTouchInput] = useState({ throttle: 0, steer: 0, brake: false, ascend: 0 });
  const [telemetry, setTelemetry] = useState<HudTelemetry>(DEFAULT_TELEMETRY);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordAspect, setRecordAspect] = useState<'16:9' | '9:16'>('16:9');
  const [recordResolution, setRecordResolution] = useState<RecordResolution>('1080p');

  const selectedObj = useMemo(() => objects.find((o) => o.id === selectedId) ?? null, [objects, selectedId]);
  const trackTargetObj = useMemo(
    () => (selectedObj && (selectedObj.interaction === 'vehicle' || selectedObj.interaction === 'aircraft' || selectedObj.interaction === 'character') ? selectedObj : pickFallbackMainActor(objects)),
    [objects, selectedObj],
  );
  const activeAutoRunner = useMemo(() => resolveTourMainActor(objects, spelling.tourActorId) ?? trackTargetObj, [objects, spelling.tourActorId, trackTargetObj]);
  const displayObjects = useMemo(
    () => filterCleanAutoModeObjects(objects, studioModeState.main === 'auto' ? studioModeState.sub : null, activeAutoRunner?.id ?? null),
    [objects, studioModeState.main, studioModeState.sub, activeAutoRunner?.id],
  );

  return {
    mode, setMode, mapName, setMapName, terrain, setTerrain, objects, setObjects,
    selectedId, setSelectedId, setActiveTab, quality, setQuality, visual, setVisual,
    audioSettings, setAudioSettings, brush, setBrush, runSettings, setRunSettings,
    spelling, setSpelling, spellingHud, setSpellingHud, mapSelection, setMapSelection,
    tourActorSelection, setTourActorSelection, battleHeroSelection, setBattleHeroSelection,
    battleSettings, setBattleSettings, battleAutoDownloadRef, battleRecordFormatRef,
    ecoMode, setEcoMode, runPanelPos, setRunPanelPos, studioModeState, setStudioModeState,
    visibility, setVisibility, uiHidden, setUiHidden, visualOpen, setVisualOpen,
    audioOpen, setAudioOpen, infoOpen, setInfoOpen, saveMapOpen, setSaveMapOpen,
    proOpen, setProOpen, adBillboardsOpen, setAdBillboardsOpen, adBillboardsConfig,
    setAdBillboardsConfig, adBillboardsResetNonce, setAdBillboardsResetNonce,
    adValidationReport, setAdValidationReport, cameraMode, setCameraMode,
    autoView, handleChangeAutoView, lightMode, setLightMode, turnSignal, setTurnSignal,
    hoverActive, setHoverActive, hornPressed, setHornPressed, touchInput, setTouchInput,
    telemetry, setTelemetry, isRecordingVideo, setIsRecordingVideo, recordAspect, setRecordAspect,
    recordResolution, setRecordResolution, selectedObj, trackTargetObj, displayObjects,
  };
}
