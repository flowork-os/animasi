import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { AutoViewMode, StudioMainMode, StudioSubMode } from '../../components/RunPanel.tsx';
import type { SpellingHudState } from '../../components/SpellingPanel.tsx';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import type { BattleSettings, BattleZoneId } from '../../sim/battle.ts';
import type { SceneThemeEffect } from '../../sim/studioPro.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type {
  AppMode, AssetCatalogItem, AudioSettings, CameraMode, HudTelemetry, LibraryItemMeta,
  LightMode, LiveStudioSettings, MapPresetId, PanelVisibility, QualityLevel, QuizState,
  RecordedLayer, RecordResolution, RunSettings, SceneObject, SpellingSettings,
  TerrainState, TurnSignal, WordPlaylist,
} from '../../sim/types.ts';
import type { RandomModeKey } from '../defaults.ts';

export interface StudioPanelsHostProps {
  mode: AppMode; setMode: Dispatch<SetStateAction<AppMode>>; mapName: string;
  hideAllUiForLive: boolean; isRecordingVideo: boolean;
  visibility: PanelVisibility; setVisibility: Dispatch<SetStateAction<PanelVisibility>>;
  visualOpen: boolean; setVisualOpen: Dispatch<SetStateAction<boolean>>;
  audioOpen: boolean; setAudioOpen: Dispatch<SetStateAction<boolean>>;
  setLiveModalOpen: Dispatch<SetStateAction<boolean>>; setProOpen: Dispatch<SetStateAction<boolean>>;
  setAdBillboardsOpen: Dispatch<SetStateAction<boolean>>; setInfoOpen: Dispatch<SetStateAction<boolean>>;
  setSaveMapOpen: Dispatch<SetStateAction<boolean>>; setClipsOpen: Dispatch<SetStateAction<boolean>>;
  setHighlightReelOpen: Dispatch<SetStateAction<boolean>>;
  adBillboardsConfig: AdBillboardsConfig; liveSettings: LiveStudioSettings;
  quality: QualityLevel; setQuality: Dispatch<SetStateAction<QualityLevel>>;
  audioSettings: AudioSettings; setAudioSettings: Dispatch<SetStateAction<AudioSettings>>;
  uiHidden: boolean; setUiHidden: Dispatch<SetStateAction<boolean>>;
  recordAspect: '16:9' | '9:16'; setRecordAspect: Dispatch<SetStateAction<'16:9' | '9:16'>>;
  recordResolution: RecordResolution; setRecordResolution: Dispatch<SetStateAction<RecordResolution>>;
  videoClipCount: number; ecoMode: boolean; setEcoMode: Dispatch<SetStateAction<boolean>>; onLogout?: () => void;
  runSettings: RunSettings; setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  runPanelPos: { x: number; y: number }; setRunPanelPos: Dispatch<SetStateAction<{ x: number; y: number }>>;
  autoView: AutoViewMode; handleChangeAutoView: (view: AutoViewMode) => void;
  trackTargetObj: SceneObject | null; objects: SceneObject[]; setObjects: Dispatch<SetStateAction<SceneObject[]>>; selectedObj: SceneObject | null;
  setSelectedId: Dispatch<SetStateAction<string | null>>; libraryObjects: LibraryItemMeta[];
  terrain: TerrainState; spelling: SpellingSettings; setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setSpellingHud: Dispatch<SetStateAction<SpellingHudState | null>>;
  tourActorSelection: 'random' | string; setTourActorSelection: Dispatch<SetStateAction<'random' | string>>;
  wordPlaylists: WordPlaylist[]; quiz: QuizState;
  battleSettings: BattleSettings; setBattleSettings: Dispatch<SetStateAction<BattleSettings>>;
  isMainRoblox: boolean; canBattleHero: boolean; rivalRobloxCount: number;
  monsterCountInScene: number; gankCountInScene: number; mainRobloxObj: SceneObject | null;
  battleHeroSelection: 'random' | string; battleBatchStatus: { running: boolean; index: number; total: number };
  mapSelection: 'random' | MapPresetId;
  telemetry: HudTelemetry; cameraMode: CameraMode; setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  lightMode: LightMode; turnSignal: TurnSignal; setTurnSignal: Dispatch<SetStateAction<TurnSignal>>;
  isRecordingLayer: boolean; recordedLayers: RecordedLayer[]; setRecordedLayers: Dispatch<SetStateAction<RecordedLayer[]>>;
  themeEffect: SceneThemeEffect; setThemeEffect: Dispatch<SetStateAction<SceneThemeEffect>>;
  setHornPressed: Dispatch<SetStateAction<boolean>>; setHoverActive: Dispatch<SetStateAction<boolean>>;
  setTouchInput: Dispatch<SetStateAction<{ throttle: number; steer: number; brake: boolean; ascend: number }>>;
  setStudioModeState: Dispatch<SetStateAction<{ main: StudioMainMode; sub: StudioSubMode }>>;
  studioSubMode?: StudioSubMode;
  audioEngine: StudioAudioEngine; viewportRef: RefObject<SimulatorViewportHandle | null>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  prepareRandomMapAndActor: (subMode: RandomModeKey) => { pickedActor: SceneObject | null };
  showToast: (msg: string, durationMs?: number) => void;
  handleQuickSave: () => void; handleResetMap: () => void; handleResetLayout: () => void;
  handleToggleRecordVideo: () => void; handleOpenThumbnailStudio: () => void;
  handleChangeWeaponForObject: (objectId: string, weaponId: string) => void;
  handleUndoTrackPoint: () => void; handleClearTrack: () => void;
  handleSavePlaylist: (name: string, rawInput: string) => void; handleDeletePlaylist: (id: string) => void;
  handleStartAutoTour: (kind: 'az' | 'shapes') => void; handleToggleQuiz: () => void;
  handleStartBattle: () => void; handleStopBattle: () => void;
  handleUseRobloxHero: () => void; handleUseNinjaHero: () => void;
  handleSpawnRivalRoblox: () => void; handleSpawnMonster: () => void; handleSpawnGankMotor: () => void;
  handleShuffleBattleZone: (zoneOverride?: BattleZoneId) => void;
  handleOneClickShort: () => void; handleStartBatchBattleShorts: () => void; handleStopBatchBattleShorts: () => void;
  handleStartObstacleChallenge: () => void; handleStartPoliceChase: () => void;
  handleStartEliminationRace: () => void; handleStartConvoyEscape: () => void; handleStartMeleeDuel: () => void;
  handleSelectMap: (choice: 'random' | MapPresetId) => void; handleLoadPreset: (id: MapPresetId) => void;
  handleSelectBattleHero: (id: string) => void; handleSpawnBattleHero: (assetId: string) => void; handleResetBattleHeroRandom: () => void;
  handleUpdateObject: (id: string, patch: Partial<SceneObject>) => void;
  handleHotSwapBuiltin: (targetId: string, item: AssetCatalogItem) => void;
  handleHotSwapCustom: (targetId: string, item: LibraryItemMeta) => void;
  handleDuplicateObj: (id: string) => void; handleArrayDuplicate: (id: string) => void;
  handleSetVehicleRole: (id: string, role: 'primary' | 'secondary') => void;
  handleDeleteObj: (id: string) => void; handleCycleLight: () => void; handleToggleRecordLayer: () => void;
}
