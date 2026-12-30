import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPresetObjects,
  createObjectId,
  createSceneObjectFromCatalog,
  DEFAULT_VISUAL_SETTINGS,
  getPreset,
  MAP_PRESETS,
  TIME_OF_DAY_PRESETS,
} from './sim/catalog.ts';
import {
  createTerrainForPreset,
  resizeTerrain,
  sampleTerrainHeight,
} from './sim/physics.ts';
import {
  buildKidsLivePreset,
  KIDS_LIVE_PRESETS,
} from './sim/kidsPresets.ts';
import {
  computeHotSwapPatch,
  getKidsThemePatch,
} from './sim/pluggable.ts';
import {
  buildAutoTourWaypoints,
  ECO_MODE_STORAGE_KEY,
  filterKidsSafeWords,
  formatColoredVehicleName,
  getAnimalEduInfo,
  getNumberWordEn,
  getNumberWordId,
  loadWordPlaylists,
  pickQuizTarget,
  saveWordPlaylists,
} from './sim/edu.ts';
import {
  buildColorTunnelBadgeLabel,
  buildColorTunnelLayout,
  isPaintTunnelObject,
  isPointNearCorridor,
  loadColorTunnelSettings,
  pickSafeColorTunnelMap,
  saveColorTunnelSettings,
  type ColorTunnelSettings,
  type PaintTunnelSpec,
} from './sim/colorTunnel.ts';
import {
  modeProfileToAudioScope,
  resolveActiveModeProfile,
  type ModeId,
} from './sim/modeSandbox.ts';
import {
  buildBackupPayload,
  deleteSavedMap,
  duplicateSavedMap,
  estimateStorageUsageBytes,
  listSavedMaps,
  loadAutosave,
  parseBackupPayload,
  saveAutosave,
  upsertSavedMap,
} from './sim/storage.ts';
import type {
  AppMode,
  AssetCatalogItem,
  AudioSettings,
  BrushSettings,
  CameraMode,
  DockTab,
  HudTelemetry,
  KidsPresetId,
  LibraryItemMeta,
  LightMode,
  LiveStudioSettings,
  MapPresetId,
  MusicTrackItem,
  ObjectCategory,
  PanelVisibility,
  PluggableManifest,
  QualityLevel,
  QuizState,
  RecordResolution,
  RecordedLayer,
  RunSettings,
  SavedMapSlot,
  SceneObject,
  SpellingSettings,
  TerrainState,
  TimeOfDay,
  TurnSignal,
  VideoClip,
  VisualSettings,
  WordPlaylist,
} from './sim/types.ts';
import { StudioAudioEngine } from './engine/audio.ts';
import {
  loadCustomModelFromBuffer,
  removeCachedCustomModel,
} from './engine/modelLoader.ts';
import {
  deleteLibraryItem,
  estimateLibraryBytes,
  exportLibraryPackZip,
  getLibraryItemBlob,
  inspectUploadedManifest,
  listLibraryItems,
  saveLibraryItem,
  updateLibraryItemMeta,
} from './engine/assetLibrary.ts';
import {
  SimulatorViewport,
  type SimulatorViewportHandle,
} from './engine/SimulatorViewport.tsx';
import { applyVehicleRole } from './sim/traffic.ts';
import { HeaderBar } from './components/HeaderBar.tsx';
import { TopRightControls } from './components/TopRightControls.tsx';
import {
  RunPanel,
  loadSavedModeState,
  type AutoViewMode,
  type StudioMainMode,
  type StudioSubMode,
} from './components/RunPanel.tsx';
import { InspectorPanel } from './components/InspectorPanel.tsx';
import { DriveHUD } from './components/DriveHUD.tsx';
import {
  AudioMusicPanel,
  InfoHelpModal,
  SaveMapModal,
  VideoClipsModal,
  VisualStudioPanel,
} from './components/Modals.tsx';
import {
  ImportWizardModal,
  type ImportWizardResult,
} from './components/ImportWizardModal.tsx';
import {
  LiveOverlays,
  LiveStudioModal,
} from './components/LiveStudioModal.tsx';
import { AdBillboardsModal } from './components/AdBillboardsModal.tsx';
import {
  DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
  QUIZ_MIN_TARGET_SPACING_M,
  QUIZ_TARGETS_PER_BILLBOARD,
  countTotalAdInstances,
  selectQuizBillboardTargets,
  sortQuizTargetsSpatially,
  type AdBillboardsConfig,
} from './sim/adBillboards.ts';
import type { AdValidationReport } from './sim/adPlatform.ts';
import { computeNeonPlanksLayout } from './engine/neonPlanks.ts';
import {
  loadAdBillboardsConfig,
  saveAdBillboardsConfig,
} from './engine/adMediaStore.ts';
import {
  OPERATOR_CHANNEL_NAME,
  RemoteOperatorView,
  type OperatorCommand,
  type OperatorStateSnapshot,
} from './components/RemoteOperatorView.tsx';
import { ThumbnailStudioModal } from './components/ThumbnailStudioModal.tsx';
import { HighlightReelModal } from './components/HighlightReelModal.tsx';
import {
  createHighlightEvent,
  type HighlightEvent,
  type HighlightEventKind,
} from './sim/highlightReel.ts';
import {
  buildPlaygroundShowcase,
  isPlaygroundAsset,
} from './sim/playground.ts';
import {
  drawYouTubeThumbnail,
  generateYouTubeMetadata,
  type YouTubeMetadata,
} from './sim/youtubeStudio.ts';
import {
  buildConvoyEscapeLayout,
  buildEliminationRaceLayout,
  buildMeleeDuelLayout,
  buildObstacleChallengeLayout,
  buildPoliceChasePositions,
  pickEliminationLastPlace,
} from './sim/challengeModes.ts';
import {
  fetchFolderMusicTracks,
  mergeFolderAndUploadedTracks,
  resolveIndexAfterTrackRemoval,
  shouldAutoLoopSingleTrack,
} from './sim/musicLibrary.ts';
import {
  QuizHUD,
  WordBuilderHUD,
  type SpellingHudState,
} from './components/SpellingPanel.tsx';
import { GuessSoundHUD } from './components/GuessSoundHud.tsx';
import {
  EpisodeHistoryLedger,
  generateUniqueEpisodeSpec,
  type EpisodeFormatPreset,
  type EpisodeLang,
} from './sim/eduAutoDirector.ts';
import {
  buildGuessSoundEpisodePlan,
  getGuessSoundLaneLabel,
  type GuessSoundEpisodePlan,
  type GuessSoundHudSnapshot,
  type SoundQuizTheme,
} from './sim/eduModes/guessSound.ts';
import {
  BattleMiniControls,
  HitMarkerOverlay,
  SniperScopeOverlay,
} from './components/BattlePanel.tsx';
import { BattleGameHud } from './components/BattleGameHud.tsx';
import {
  ALLY_ROBLOX_COLORS,
  BATTLE_BOSS_SCALE,
  DEFAULT_BATTLE_SETTINGS,
  DEFAULT_HERO_USERNAME,
  GANK_MOTOR_COLORS,
  HERO_SHORT_WEAPONS,
  HERO_SKIN_PRESETS,
  MONSTER_COLORS,
  RIVAL_ROBLOX_COLORS,
  buildBattleBatchShortQueue,
  buildOneClickShortConfig,
  clampRecordDurationSec,
  computeArenaCoverLayout,
  computeBattleArenaLimit,
  computeBattleSpawnPositions,
  computeBattleZoneAnchor,
  computeWaveConfig,
  canBeBattleHero,
  formatCountdownSec,
  isHeroCharacter,
  isRobloxCharacter,
  pickHeroSkin,
  resolveBattleZone,
  type BattleBatchShortItem,
  type BattleHudState,
  type BattleSettings,
  type BattleZoneId,
  type ConcreteBattleZoneId,
  type HeroSkinId,
} from './sim/battle.ts';
import {
  computeEliminationRaceWaypoints,
  filterCleanAutoModeObjects,
  formatActorDisplayName,
  getBoardingPromptEn,
  isPrimaryRoleEligible,
  pickFallbackMainActor,
  pickPlayMainCharacter,
  resolveTourMainActor,
} from './sim/actorModes.ts';
import { ProStudioModal } from './components/ProStudioModal.tsx';
import {
  GARAGE_COLOR_PALETTE,
  GLOBAL_LANGUAGES,
  buildBatchShortsQueue,
  buildBirthdayBanner,
  getPhonicsInfo,
  loadBrandingSettings,
  parseLiveChatCommands,
  saveBrandingSettings,
  serializeDirectorScript,
  validateDirectorScript,
  type BatchShortItem,
  type BirthdaySettings,
  type BrandingSettings,
  type ChatQueueItem,
  type DirectorKeyframe,
  type DirectorScript,
  type GlobalLangCode,
  type SceneThemeEffect,
  type ThemePackDef,
  type ThemePackId,
} from './sim/studioPro.ts';
import { exportThemePackZip, parseThemePackZip } from './sim/themePackZip.ts';
import {
  downloadRuntimePluginFile,
  fetchRuntimePluginIndex,
  type RuntimePluginEntry,
  type RuntimePluginIndex,
} from './sim/runtimePlugins.ts';

const DEFAULT_TELEMETRY: HudTelemetry = {
  speedKmh: 0,
  altitudeM: 0,
  gear: 'N',
  headingDeg: 0,
  activeObjectName: '-',
  activeCategory: 'none',
  isAircraft: false,
  isCharacter: false,
  isVehicle: true,
  canEnterVehicle: null,
  canExitVehicle: null,
  isRidingVehicle: false,
  canHitchTrailer: false,
  isHitched: false,
  hoverActive: false,
  lightMode: 'off',
  turnSignal: 'none',
  brokenCount: 0,
  destructibleTotal: 0,
  gateCount: 0,
  damagePct: 0,
  playerPos: { x: 0, y: 0, z: 0 },
  playerRotY: 0,
  fps: 60,
};

const DEFAULT_VISIBILITY: PanelVisibility = {
  header: true,
  dock: false,
  inspector: true,
  hud: true,
  controls: true,
  runPanel: true,
};

const DEFAULT_LIVE_SETTINGS: LiveStudioSettings = {
  active: false,
  aspect: '16:9',
  autoCamera: true,
  camIntervalSec: 12,
  autoDayNight: false,
  dayCycleMin: 15,
  autoResetDestructibles: true,
  resetIntervalSec: 14,
  autoSceneRotation: false,
  sceneIntervalMin: 15,
  eduLanguage: 'bilingual',
  brandWatermark: '',
  showTitleBanner: '',
  visualTheme: 'sunny',
  antiStuck: true,
};

const LIVE_SETTINGS_STORAGE_KEY = 'terradrive_live_settings_v1';

function findClearSpawnPos(
  objects: SceneObject[],
  halfExtents: { x: number; z: number },
): { x: number; z: number } {
  const baseRadius = Math.max(halfExtents.x, halfExtents.z) + 2.2;
  for (let step = 0; step < 48; step++) {
    const ang = step * 0.85;
    const dist = 6 + step * 1.65;
    const cx = Math.round(Math.cos(ang) * dist * 2) / 2;
    const cz = Math.round(Math.sin(ang) * dist * 2) / 2;
    const blocked = objects.some((o) => {
      const minClear = Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale + baseRadius;
      return Math.hypot(o.position.x - cx, o.position.z - cz) < minClear * 0.72;
    });
    if (!blocked) {
      return { x: cx, z: cz };
    }
  }
  return { x: -16, z: 12 };
}

type RandomModeKey = 'free' | 'track' | 'spell' | 'az' | 'shapes' | 'colors' | 'quiz' | 'battle';

function pickRandomPresetId(
  excludeId?: MapPresetId,
  requireMode?: RandomModeKey,
): MapPresetId {
  let candidates = MAP_PRESETS.map((p) => p.id);
  if (requireMode === 'shapes' || requireMode === 'az' || requireMode === 'quiz' || requireMode === 'battle' || requireMode === 'spell') {
    const modeMatches = candidates.filter((id) => {
      if (requireMode === 'spell') {
        return id !== 'laut' && id !== 'udara';
      }
      if (requireMode === 'battle') {
        if (id === 'laut' || id === 'udara') return false;
        return buildPresetObjects(id).some((o) => o.interaction === 'character');
      }
      const objs = buildPresetObjects(id);
      if (requireMode === 'shapes') {
        return objs.filter((o) => o.assetId === 'shape_block').length >= 2;
      }
      if (requireMode === 'az') {
        return objs.filter((o) => o.assetId === 'letter_block').length >= 2;
      }
      return objs.some(
        (o) =>
          o.assetId === 'letter_block' ||
          o.assetId === 'number_block' ||
          o.assetId === 'shape_block' ||
          o.interaction === 'animal',
      );
    });
    if (modeMatches.length > 0) candidates = modeMatches;
  }
  const pool =
    candidates.length > 1 && excludeId
      ? candidates.filter((id) => id !== excludeId)
      : candidates;
  return pool[Math.floor(Math.random() * pool.length)] ?? MAP_PRESETS[0].id;
}

function pickRandomEligibleActor(
  list: SceneObject[],
  kind: 'any' | 'character',
): SceneObject | null {
  const pool =
    kind === 'character'
      ? list.filter((o) => o.interaction === 'character' && o.visible !== false)
      : list.filter(
          (o) =>
            (o.interaction === 'vehicle' ||
              o.interaction === 'aircraft' ||
              o.interaction === 'character') &&
            o.visible !== false,
        );
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

export default function App({ onLogout }: { onLogout?: () => void } = {}) {
  const viewportRef = useRef<SimulatorViewportHandle | null>(null);
  const audioEngine = useMemo(() => new StudioAudioEngine(), []);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const eduPopupTimerRef = useRef<number | null>(null);
  const [eduPopup, setEduPopup] = useState<{
    tag: string;
    big: string;
    label: string;
    color: string;
    seq: number;
  } | null>(null);

  const battleActiveRef = useRef(false);

  const showEduPopup = useCallback(
    (tag: string, big: string, label: string, color: string) => {
      if (battleActiveRef.current) return;
      setEduPopup((prev) => ({ tag, big, label, color, seq: (prev?.seq ?? 0) + 1 }));
      if (eduPopupTimerRef.current !== null) {
        window.clearTimeout(eduPopupTimerRef.current);
      }
      eduPopupTimerRef.current = window.setTimeout(() => {
        setEduPopup(null);
        eduPopupTimerRef.current = null;
      }, 1750);
    },
    [],
  );

  const phonicsModeRef = useRef(false);
  const globalLangRef = useRef<GlobalLangCode>('en');
  const recordKeyframeRef = useRef<((event: DirectorKeyframe['event'], value: string) => void) | null>(null);
  const showToastRef = useRef<(msg: string, durationMs?: number) => void>(() => {});

  const handleLetterHit = useCallback(
    (letter: string, color: string) => {
      if (phonicsModeRef.current) {
        const info = getPhonicsInfo(letter);
        showEduPopup(`PHONICS ${info.phonetic}`, info.emoji, `${info.letter} - ${info.word}`.toUpperCase(), info.color);
      } else {
        showEduPopup('LETTER', letter, letter, color);
      }
      recordKeyframeRef.current?.('letter', letter);
    },
    [showEduPopup],
  );

  const handleShapeHit = useCallback(
    (shapeLabel: string, color: string) => {
      const symbolMap: Record<string, string> = {
        triangle: '▲',
        pyramid: '△',
        cube: '■',
        sphere: '●',
        cylinder: '▮',
        cone: '▲',
        diamond: '◆',
        star: '★',
        donut: '◎',
        heart: '♥',
      };
      const icon = symbolMap[shapeLabel.toLowerCase()] ?? '●';
      showEduPopup('SHAPE', icon, shapeLabel.toUpperCase(), color);
    },
    [showEduPopup],
  );

  const handleNumberHit = useCallback(
    (num: number, color: string) => {
      showEduPopup('NUMBER', String(num), `${getNumberWordEn(num)} / ${getNumberWordId(num)}`.toUpperCase(), color);
    },
    [showEduPopup],
  );

  const handleAnimalHit = useCallback(
    (assetId: string) => {
      const info = getAnimalEduInfo(assetId);
      if (!info) return;
      showEduPopup('ANIMAL', info.labelEn.slice(0, 3).toUpperCase(), info.voiceLineEn.toUpperCase(), info.badgeColor);
    },
    [showEduPopup],
  );

  const handleColorWash = useCallback(
    (objectId: string, newColorHex: string, phrase: string) => {
      setObjects((prev) => prev.map((o) => (o.id === objectId ? { ...o, color: newColorHex } : o)));
      showEduPopup('COLOR', '★', phrase.toUpperCase(), newColorHex);
    },
    [showEduPopup],
  );

  useEffect(() => {
    audioEngine.setOnContextReset(() => {
      const el = musicAudioRef.current;
      if (el && Number.isFinite(el.currentTime) && el.currentTime > 0) {
        musicResumeTimeRef.current = el.currentTime;
      }
      setMusicElKey((k) => k + 1);
    });
    return () => {
      audioEngine.setOnContextReset(null);
      if (eduPopupTimerRef.current !== null) {
        window.clearTimeout(eduPopupTimerRef.current);
      }
      audioEngine.dispose();
    };
  }, [audioEngine]);

  // Initial load from autosave or default Padang Rumput preset
  const initialData = useMemo(() => {
    const saved = loadAutosave();
    if (saved) {
      const pid = saved.terrain.presetId;
      const isWaterOrAir = pid === 'laut' || pid === 'udara';
      const objs = [...saved.objects];
      if (!isWaterOrAir) {
        if (!objs.some((o) => o.assetId === 'mud_puddle')) {
          const mp = createSceneObjectFromCatalog('mud_puddle', { x: 0, y: 0, z: -7 });
          if (mp) objs.push({ ...mp, id: 'auto_mud_puddle', name: 'Jalan Becek', rotationY: 0 });
        }
        if (!objs.some((o) => o.assetId === 'foam_car_wash')) {
          const fw = createSceneObjectFromCatalog('foam_car_wash', { x: 0, y: 0, z: -28 });
          if (fw) objs.push({ ...fw, id: 'auto_foam_car_wash', name: 'Cuci Mobil Berbusa', rotationY: 0 });
        }
      }
      return { ...saved, objects: objs };
    }
    const initialPresetId = pickRandomPresetId();
    const initialPreset = getPreset(initialPresetId);
    const initialVisual = initialPreset.defaultTimeOfDay
      ? {
          ...DEFAULT_VISUAL_SETTINGS,
          timeOfDay: initialPreset.defaultTimeOfDay,
          ...TIME_OF_DAY_PRESETS[initialPreset.defaultTimeOfDay],
        }
      : DEFAULT_VISUAL_SETTINGS;
    return {
      name: initialPreset.name,
      terrain: createTerrainForPreset(initialPresetId),
      visual: initialVisual,
      objects: buildPresetObjects(initialPresetId),
      runSpeed: 12,
    };
  }, []);

  const autostartPlay = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [mode, setMode] = useState<AppMode>(autostartPlay ? 'play' : 'editor');
  const [mapName, setMapName] = useState<string>(initialData.name);
  const [terrain, setTerrain] = useState<TerrainState>(initialData.terrain);
  const terrainUndoRef = useRef<TerrainState[]>([]);
  const [undoCount, setUndoCount] = useState(0);

  const [objects, setObjects] = useState<SceneObject[]>(initialData.objects);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DockTab>('kendaraan');
  const [quality, setQuality] = useState<QualityLevel>('medium');
  const [visual, setVisual] = useState<VisualSettings>(initialData.visual);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false,
    masterVolume: 0.75,
    engineVolume: 0.35,
    sfxVolume: 0.65,
    ambientVolume: 0.18,
    musicVolume: 0.7,
    engineClass: 'truck',
    autoDucking: true,
    showNowPlaying: true,
    shuffleMusic: false,
    loopMusic: true,
    crossfadeSec: 1.5,
    autoPlayMusicOnRecord: true,
    safeRecordNoTts: false,
  });

  // Lifted music playlist state (keeps playing across panel toggles & Live Mode)
  const [musicTracks, setMusicTracks] = useState<MusicTrackItem[]>([]);
  const [activeTrackIdx, setActiveTrackIdx] = useState<number>(-1);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicElKey, setMusicElKey] = useState(0);
  const musicPlayingRef = useRef(false);
  musicPlayingRef.current = musicPlaying;
  const userPausedMusicRef = useRef(false);
  const lastStartedTrackUrlRef = useRef<string | null>(null);
  const musicResumeTimeRef = useRef<number>(0);
  const musicFilesRef = useRef<Map<string, File>>(new Map());
  const usingBufferMusicRef = useRef<boolean>(false);
  const handleNextTrackRef = useRef<() => void>(() => {});
  const musicLoopSingleRef = useRef<boolean>(false);
  musicLoopSingleRef.current = shouldAutoLoopSingleTrack(musicTracks.length, audioSettings.loopMusic);
  const [rescanningMusic, setRescanningMusic] = useState(false);
  const [sfxStats, setSfxStats] = useState<{ totalFiles: number; folderCount: number }>({
    totalFiles: 0,
    folderCount: 0,
  });
  const [rescanningSfx, setRescanningSfx] = useState(false);
  const musicTracksRef = useRef<MusicTrackItem[]>([]);
  musicTracksRef.current = musicTracks;
  const activeTrackIdxRef = useRef<number>(-1);
  activeTrackIdxRef.current = activeTrackIdx;
  const autoPlayMusicOnRecordRef = useRef<boolean>(true);
  autoPlayMusicOnRecordRef.current = audioSettings.autoPlayMusicOnRecord !== false;
  const ensureMusicPlayingForRecordingRef = useRef<() => void>(() => {});

  // Permanent IndexedDB pluggable asset & map library
  const [libraryItems, setLibraryItems] = useState<LibraryItemMeta[]>([]);
  const [libraryVersion, setLibraryVersion] = useState(0);
  const libraryBytes = useMemo(() => estimateLibraryBytes(libraryItems), [libraryItems]);
  const libraryObjects = useMemo(
    () => libraryItems.filter((it) => it.kind === 'object'),
    [libraryItems],
  );

  // Import Wizard state
  const [wizardState, setWizardState] = useState<{
    file: File;
    defaultKind: 'object' | 'map';
    defaultCategory: ObjectCategory;
    manifest: PluggableManifest | null;
    busy: boolean;
    errorText: string | null;
  } | null>(null);

  // Live Studio settings (persisted in localStorage)
  const [liveSettings, setLiveSettings] = useState<LiveStudioSettings>(() => {
    try {
      const raw = localStorage.getItem(LIVE_SETTINGS_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_LIVE_SETTINGS, ...(JSON.parse(raw) as Partial<LiveStudioSettings>), active: false };
      }
    } catch {
      // ignore
    }
    return DEFAULT_LIVE_SETTINGS;
  });
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [liveFocusedObj, setLiveFocusedObj] = useState<SceneObject | null>(null);
  const activeKidsPresetIdxRef = useRef(0);

  const [brush, setBrush] = useState<BrushSettings>({
    tool: 'none',
    radius: 8,
    strength: 0.55,
    texture: 'asphalt',
  });
  const [runSettings, setRunSettings] = useState<RunSettings>({
    active: false,
    paused: false,
    drawingTrack: false,
    speed: initialData.runSpeed,
    loop: true,
    subtle: false,
    autoTraffic: true,
    crashSlowMo: true,
  });
  const [spelling, setSpelling] = useState<SpellingSettings>({
    active: false,
    rawInput: 'ARKA,CAVA,SHANON,BUDI',
    secondsPerLetter: 5,
    celebrateSec: 2.6,
    voiceLang: 'en',
    wordIndex: 0,
  });
  const [mapSelection, setMapSelection] = useState<'random' | MapPresetId>('random');
  const [tourActorSelection, setTourActorSelection] = useState<'random' | string>('random');
  const [battleHeroSelection, setBattleHeroSelection] = useState<'random' | string>('random');
  const [spellingHud, setSpellingHud] = useState<SpellingHudState | null>(null);
  const guessSoundLedgerRef = useRef<EpisodeHistoryLedger | null>(null);
  if (!guessSoundLedgerRef.current) {
    guessSoundLedgerRef.current = new EpisodeHistoryLedger().load();
  }
  const [guessSoundLang, setGuessSoundLang] = useState<EpisodeLang>('id');
  const [guessSoundFormat, setGuessSoundFormat] = useState<EpisodeFormatPreset>('short_9_16');
  const [guessSoundTheme, setGuessSoundTheme] = useState<SoundQuizTheme>('mixed');
  const [guessSoundPlan, setGuessSoundPlan] = useState<GuessSoundEpisodePlan | null>(null);
  const [guessSoundRunSeq, setGuessSoundRunSeq] = useState<number>(0);
  const [guessSoundHud, setGuessSoundHud] = useState<GuessSoundHudSnapshot | null>(null);
  const [guessSoundHistoryCount, setGuessSoundHistoryCount] = useState<number>(
    () => guessSoundLedgerRef.current?.count() ?? 0,
  );
  const [guessSoundLastSeedCode, setGuessSoundLastSeedCode] = useState<string | null>(null);
  const [guessSoundLastTitle, setGuessSoundLastTitle] = useState<string | null>(null);
  const [battleSettings, setBattleSettings] = useState<BattleSettings>(() => {
    try {
      const savedName = window.localStorage.getItem('flow_battle_username_v1');
      const savedDur = window.localStorage.getItem('flow_battle_rec_dur_v1');
      const savedLoop = window.localStorage.getItem('flow_battle_rec_loop_v1') === '1';
      const savedFmtRaw = window.localStorage.getItem('flow_battle_rec_fmt_v1');
      const savedFmt = savedFmtRaw === 'webm' ? 'webm' : 'mp4';
      const savedAspectRaw = window.localStorage.getItem('flow_battle_rec_aspect_v1');
      const savedAspect: '9:16' | '16:9' = savedAspectRaw === '16:9' ? '16:9' : '9:16';
      const savedAutoDl = window.localStorage.getItem('flow_battle_auto_dl_v1');
      return {
        ...DEFAULT_BATTLE_SETTINGS,
        heroUsername:
          savedName && savedName.trim().length > 0
            ? savedName.slice(0, 16)
            : DEFAULT_HERO_USERNAME,
        recordAspect: savedAspect,
        recordDurationSec: savedDur
          ? clampRecordDurationSec(Number(savedDur), savedAspect)
          : savedAspect === '16:9'
            ? 300
            : 59,
        recordLoop: savedLoop,
        recordFormat: savedFmt,
        autoDownload: savedAutoDl === null ? true : savedAutoDl === '1',
      };
    } catch {
      return DEFAULT_BATTLE_SETTINGS;
    }
  });
  const lastBattleZoneRef = useRef<ConcreteBattleZoneId | null>(null);
  const lastHeroSkinRef = useRef<HeroSkinId | null>(null);
  const battleAutoRecTimerRef = useRef<number | null>(null);
  const battleRecTickRef = useRef<number | null>(null);
  const battleLoopActiveRef = useRef(false);
  const battleClipSeqRef = useRef(0);
  const battleRecEndAtRef = useRef(0);
  const [autoRecStatus, setAutoRecStatus] = useState<{
    active: boolean;
    remainingSec: number;
    clipNum: number;
    looping: boolean;
  }>({ active: false, remainingSec: 0, clipNum: 0, looping: false });
  const battleBatchTimerRef = useRef<number | null>(null);
  const battleBatchQueueRef = useRef<BattleBatchShortItem[]>([]);
  const [battleBatchStatus, setBattleBatchStatus] = useState({ running: false, index: 0, total: 0 });
  const launchBattleSessionRef = useRef<
    ((overrideCfg?: {
      zoneId?: BattleZoneId;
      battleMode?: BattleSettings['battleMode'];
      waveMode?: boolean;
      waveNumber?: number;
      autoDirector?: boolean;
      killCamSlowMo?: boolean;
      spawnCoverProps?: boolean;
      heroWeaponId?: string;
      heroSkin?: HeroSkinId;
      recordAspect?: '16:9' | '9:16';
      timeOfDay?: TimeOfDay;
      weatherEffect?: SceneThemeEffect;
    }) => void) | null
  >(null);
  battleActiveRef.current = battleSettings.active;

  const isRecordingRef = useRef(false);

  const battleAutoDownloadRef = useRef(battleSettings.autoDownload !== false);
  battleAutoDownloadRef.current = battleSettings.autoDownload !== false;
  const battleRecordFormatRef = useRef<'mp4' | 'webm'>(
    battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4',
  );
  battleRecordFormatRef.current = battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4';

  const battleRecordAspectRef = useRef<'9:16' | '16:9'>(
    battleSettings.recordAspect === '16:9' ? '16:9' : '9:16',
  );
  battleRecordAspectRef.current = battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';

  useEffect(() => {
    try {
      const aspect: '9:16' | '16:9' = battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';
      window.localStorage.setItem('flow_battle_username_v1', (battleSettings.heroUsername ?? '').slice(0, 16));
      window.localStorage.setItem('flow_battle_rec_aspect_v1', aspect);
      window.localStorage.setItem('flow_battle_rec_dur_v1', String(clampRecordDurationSec(battleSettings.recordDurationSec, aspect)));
      window.localStorage.setItem('flow_battle_rec_loop_v1', battleSettings.recordLoop ? '1' : '0');
      window.localStorage.setItem('flow_battle_rec_fmt_v1', battleSettings.recordFormat === 'webm' ? 'webm' : 'mp4');
      window.localStorage.setItem('flow_battle_auto_dl_v1', battleSettings.autoDownload !== false ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [
    battleSettings.heroUsername,
    battleSettings.recordAspect,
    battleSettings.recordDurationSec,
    battleSettings.recordLoop,
    battleSettings.recordFormat,
    battleSettings.autoDownload,
  ]);

  useEffect(() => {
    audioEngine.setTtsSuppressed(battleSettings.active);
    if (battleSettings.active) {
      setEduPopup(null);
      setToastMsg(null);
      if (eduPopupTimerRef.current !== null) {
        window.clearTimeout(eduPopupTimerRef.current);
        eduPopupTimerRef.current = null;
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    }
    return () => {
      audioEngine.setTtsSuppressed(false);
    };
  }, [audioEngine, battleSettings.active]);
  const [battleHud, setBattleHud] = useState<BattleHudState | null>(null);
  const [heroHitMarker, setHeroHitMarker] = useState<{ kind: 'hit' | 'kill'; seq: number } | null>(null);
  const hitMarkerTimerRef = useRef<number | null>(null);
  const triggerHeroHitMarker = useCallback((kind: 'hit' | 'kill') => {
    setHeroHitMarker((prev) => ({ kind, seq: (prev?.seq ?? 0) + 1 }));
    if (hitMarkerTimerRef.current !== null) window.clearTimeout(hitMarkerTimerRef.current);
    hitMarkerTimerRef.current = window.setTimeout(() => {
      setHeroHitMarker(null);
      hitMarkerTimerRef.current = null;
    }, kind === 'kill' ? 320 : 180);
  }, []);
  const [wordPlaylists, setWordPlaylists] = useState<WordPlaylist[]>(() => loadWordPlaylists());
  const [ecoMode, setEcoMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ECO_MODE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [quiz, setQuiz] = useState<QuizState>({
    active: false,
    score: 0,
    streak: 0,
    targetObjectId: null,
    targetKind: null,
    promptEn: '',
    promptId: '',
    targetLabel: '',
    targetColor: '#facc15',
    lastResult: null,
  });
  const [runPanelPos, setRunPanelPos] = useState({ x: 12, y: 76 });
  const [studioModeState, setStudioModeState] = useState<{ main: StudioMainMode; sub: StudioSubMode }>(() => {
    const saved = loadSavedModeState();
    return { main: saved.main, sub: saved.main === 'auto' ? saved.autoSub : saved.manualSub };
  });
  const studioMainMode = studioModeState.main;
  const studioSubMode = studioModeState.sub;

  const quizNextTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!quiz.active && quizNextTimerRef.current !== null) {
      window.clearTimeout(quizNextTimerRef.current);
      quizNextTimerRef.current = null;
      audioEngine.stopEduVoice();
    }
  }, [quiz.active, audioEngine]);

  const [colorTunnelSettings, setColorTunnelSettings] = useState<ColorTunnelSettings>(loadColorTunnelSettings);

  useEffect(() => {
    saveColorTunnelSettings(colorTunnelSettings);
  }, [colorTunnelSettings]);

  const [visibility, setVisibility] = useState<PanelVisibility>(DEFAULT_VISIBILITY);
  const [uiHidden, setUiHidden] = useState(false);

  // Panels & modals
  const [visualOpen, setVisualOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [saveMapOpen, setSaveMapOpen] = useState(false);
  const [clipsOpen, setClipsOpen] = useState(false);
  const [proOpen, setProOpen] = useState(false);
  const [thumbStudioOpen, setThumbStudioOpen] = useState(false);
  const [thumbStudioTarget, setThumbStudioTarget] = useState<{
    aspect: '16:9' | '9:16';
    frameDataUrl?: string;
    meta?: YouTubeMetadata | null;
  } | null>(null);

  // Pro Studio states (#22–#34, #37)
  const [globalLang, setGlobalLang] = useState<GlobalLangCode>('en');
  // Global Reklame Bisnis (persists across ALL maps & ALL modes)
  const [adBillboardsOpen, setAdBillboardsOpen] = useState(false);
  const [adBillboardsConfig, setAdBillboardsConfig] = useState<AdBillboardsConfig>(() => loadAdBillboardsConfig());
  const [adBillboardsResetNonce, setAdBillboardsResetNonce] = useState(0);
  const [adValidationReport, setAdValidationReport] = useState<AdValidationReport | null>(null);
  useEffect(() => {
    saveAdBillboardsConfig(adBillboardsConfig);
  }, [adBillboardsConfig]);
  const [highlightReelOpen, setHighlightReelOpen] = useState(false);
  const [highlightEvents, setHighlightEvents] = useState<HighlightEvent[]>([]);
  const highlightSeqRef = useRef(0);
  const [elimRace, setElimRace] = useState<{
    active: boolean;
    racerIds: string[];
    headingYaw: number;
    secLeft: number;
  }>({ active: false, racerIds: [], headingYaw: 0, secLeft: 10 });
  const elimRaceRef = useRef(elimRace);
  useEffect(() => {
    elimRaceRef.current = elimRace;
  }, [elimRace]);
  const [phonicsMode, setPhonicsMode] = useState(false);
  const [cartoonEyes, setCartoonEyes] = useState(false);
  const [countingDropActive, setCountingDropActive] = useState(false);

  const [rescueModeActive, setRescueModeActive] = useState(false);
  const [rescueSubtitle, setRescueSubtitle] = useState<string | null>(null);
  const [themeEffect, setThemeEffect] = useState<SceneThemeEffect>('none');
  const [birthdaySettings, setBirthdaySettings] = useState<BirthdaySettings>({
    active: false,
    childName: 'ARKA',
    vehicleColor: '#f472b6',
    cakeMessage: 'HAPPY BIRTHDAY',
    autoSpell: true,
  });
  const [birthdayFinale, setBirthdayFinale] = useState<{
    name: string;
    message: string;
    seq: number;
  } | null>(null);

  /**
   * GOLDEN RULE #1B — Exclusive Single-Active-Mode Lock.
   * Forcefully shuts down EVERY competing mode, clears pending timers/HUDs/audio buffers,
   * and resets transient state so at most ONE mode can ever run at a time.
   */
  const deactivateAllModesExcept = useCallback(
    (keep: ModeId | 'none', opts?: { keepBirthday?: boolean; keepAutoTraffic?: boolean }) => {
      audioEngine.flushAllTransientAudio();
      if (quizNextTimerRef.current !== null) {
        window.clearTimeout(quizNextTimerRef.current);
        quizNextTimerRef.current = null;
      }
      if (keep !== 'edu_spelling') {
        setSpelling((s) => (s.active ? { ...s, active: false } : s));
        setSpellingHud(null);
      }
      if (keep !== 'edu_quiz') {
        setQuiz((q) => (q.active || q.targetObjectId ? { ...q, active: false, targetObjectId: null } : q));
      }
      if (keep !== 'edu_color_tunnel') {
        setColorTunnelSettings((c) => (c.active ? { ...c, active: false } : c));
      }
      if (keep !== 'edu_guess_sound') {
        setGuessSoundPlan(null);
        setGuessSoundHud(null);
      }
      if (keep !== 'battle') {
        setBattleSettings((b) => (b.active ? { ...b, active: false } : b));
        setBattleHud(null);
        setHeroHitMarker(null);
      }
      if (keep !== 'edu_counting_drop') {
        setCountingDropActive(false);
      }
      if (keep !== 'edu_rescue') {
        setRescueModeActive(false);
        setRescueSubtitle(null);
      }
      if (!opts?.keepBirthday && keep !== 'edu_spelling') {
        setBirthdaySettings((b) => (b.active ? { ...b, active: false } : b));
      }
      setElimRace((e) => (e.active ? { ...e, active: false, racerIds: [] } : e));
      setBrush((b) => (b.tool !== 'none' ? { ...b, tool: 'none' } : b));
      if (keep !== 'play_auto_run' && keep !== 'edu_color_tunnel') {
        setRunSettings((r) => ({
          ...r,
          active: false,
          paused: false,
          drawingTrack: false,
          ...(opts?.keepAutoTraffic ? {} : { autoTraffic: keep === 'play_free' }),
        }));
      }
    },
    [audioEngine],
  );

  // Sync JSON Mode Sandbox audio policy immediately whenever active mode flags change
  useEffect(() => {
    const profile = resolveActiveModeProfile({
      mode,
      paused: Boolean(runSettings.paused),
      guessSoundActive: Boolean(guessSoundPlan),
      spellingActive: Boolean(spelling.active),
      quizActive: Boolean(quiz.active),
      colorTunnelActive: Boolean(colorTunnelSettings.active),
      countingDropActive,
      rescueActive: rescueModeActive,
      battleActive: Boolean(battleSettings.active),
      runActive: Boolean(runSettings.active),
    });
    audioEngine.applyModeAudioPolicy(profile.audio);
    const isEduFocus =
      profile.category === 'edu' ||
      (studioMainMode === 'auto' &&
        (studioSubMode === 'spell' ||
          studioSubMode === 'az' ||
          studioSubMode === 'shapes' ||
          studioSubMode === 'colors' ||
          studioSubMode === 'quiz' ||
          studioSubMode === 'guess_sound'));
    audioEngine.setVocalReactionsSuppressed(isEduFocus || !profile.audio.vocalReaction);
    audioEngine.setEduCleanAudioMode(modeProfileToAudioScope(profile) === 'play_edu_clean' || profile.id === 'edu_guess_sound');
  }, [
    audioEngine,
    mode,
    runSettings.paused,
    runSettings.active,
    guessSoundPlan,
    spelling.active,
    quiz.active,
    colorTunnelSettings.active,
    countingDropActive,
    rescueModeActive,
    battleSettings.active,
    studioMainMode,
    studioSubMode,
  ]);
  const [driverCtaMsg, setDriverCtaMsg] = useState<string | null>(null);
  const finaleTimerRef = useRef<number | null>(null);
  const ctaTimerRef = useRef<number | null>(null);
  const [brandingSettings, setBrandingSettings] = useState<BrandingSettings>(() => loadBrandingSettings());
  const [chatQueue, setChatQueue] = useState<ChatQueueItem[]>([]);
  const [activeViewerBadge, setActiveViewerBadge] = useState<{ viewer: string; word: string } | null>(null);
  const [runtimePlugins, setRuntimePlugins] = useState<RuntimePluginIndex>({ objects: [], maps: [] });

  // #27 Batch Shorts Factory state
  const batchQueueRef = useRef<BatchShortItem[]>([]);
  const batchTimerRef = useRef<number | null>(null);
  const [batchStatus, setBatchStatus] = useState({ running: false, currentWord: '', index: 0, total: 0 });

  // #28 Director Script Replay state
  const [directorRecording, setDirectorRecording] = useState(false);
  const [directorPlaying, setDirectorPlaying] = useState(false);
  const directorStartRef = useRef<number>(0);
  const directorFramesRef = useRef<DirectorKeyframe[]>([]);
  const [directorKeyframeCount, setDirectorKeyframeCount] = useState(0);
  const [loadedScript, setLoadedScript] = useState<DirectorScript | null>(null);
  const directorTimersRef = useRef<number[]>([]);

  useEffect(() => {
    phonicsModeRef.current = phonicsMode;
  }, [phonicsMode]);
  useEffect(() => {
    globalLangRef.current = globalLang;
  }, [globalLang]);
  useEffect(() => {
    saveBrandingSettings(brandingSettings);
  }, [brandingSettings]);
  useEffect(() => {
    void fetchRuntimePluginIndex().then(setRuntimePlugins);
  }, []);

  useEffect(() => {
    recordKeyframeRef.current = (event, value) => {
      if (!directorRecording) return;
      const t = Number(((Date.now() - directorStartRef.current) / 1000).toFixed(2));
      directorFramesRef.current.push({ t, event, value });
      setDirectorKeyframeCount(directorFramesRef.current.length);
    };
  }, [directorRecording]);

  const stopBatchShorts = useCallback(() => {
    if (batchTimerRef.current) {
      window.clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    batchQueueRef.current = [];
    viewportRef.current?.stopVideoRecording();
    setBatchStatus({ running: false, currentWord: '', index: 0, total: 0 });
  }, []);

  const runNextBatchItem = useCallback(
    (items: BatchShortItem[], idx: number) => {
      if (idx >= items.length) {
        stopBatchShorts();
        showToastRef.current('Batch Shorts selesai! Cek daftar klip video untuk mengunduh.');
        return;
      }
      const item = items[idx];
      deactivateAllModesExcept('edu_spelling');
      setBatchStatus({ running: true, currentWord: item.word, index: idx + 1, total: items.length });
      setSpelling((prev) => ({
        ...prev,
        active: true,
        rawInput: item.word,
        wordIndex: 0,
        voiceLang: globalLangRef.current === 'id' ? 'id' : 'en',
      }));
      setMode('play');
      setRunSettings((r) => ({ ...r, active: false, paused: false, autoTraffic: false }));
      ensureMusicPlayingForRecordingRef.current();
      viewportRef.current?.startVideoRecording('9:16', '1080p', item.filename, battleRecordFormatRef.current);
      batchTimerRef.current = window.setTimeout(() => {
        viewportRef.current?.stopVideoRecording();
        batchTimerRef.current = window.setTimeout(() => {
          runNextBatchItem(items, idx + 1);
        }, 700);
      }, Math.round(item.durationSec * 1000));
    },
    [stopBatchShorts],
  );

  const handleStartBatchShorts = useCallback(
    (rawWords: string) => {
      const items = buildBatchShortsQueue(rawWords, spelling.secondsPerLetter, spelling.celebrateSec);
      if (items.length === 0) {
        showToastRef.current('Masukkan minimal satu kata aman anak.');
        return;
      }
      audioEngine.unlock();
      batchQueueRef.current = items;
      setProOpen(false);
      runNextBatchItem(items, 0);
    },
    [audioEngine, runNextBatchItem, spelling.celebrateSec, spelling.secondsPerLetter],
  );

  const handleToggleDirectorRecord = useCallback(() => {
    if (directorRecording) {
      setDirectorRecording(false);
      const dur = Math.max(1, Number(((Date.now() - directorStartRef.current) / 1000).toFixed(1)));
      const script: DirectorScript = {
        version: 1,
        title: `Script ${new Date().toLocaleTimeString('id-ID')}`,
        createdAt: new Date().toISOString(),
        lang: globalLangRef.current,
        durationSec: dur,
        keyframes: [...directorFramesRef.current],
      };
      setLoadedScript(script);
      showToastRef.current(`Director Script disimpan (${script.keyframes.length} keyframe).`);
    } else {
      directorFramesRef.current = [];
      directorStartRef.current = Date.now();
      setDirectorKeyframeCount(0);
      setDirectorRecording(true);
      showToastRef.current('Merekam keyframe Director Script...');
    }
  }, [directorRecording]);

  const handleExportDirectorScript = useCallback(() => {
    const script: DirectorScript = loadedScript ?? {
      version: 1,
      title: `FLOW Script ${new Date().toLocaleTimeString('id-ID')}`,
      createdAt: new Date().toISOString(),
      lang: globalLangRef.current,
      durationSec: directorFramesRef.current.length > 0 ? directorFramesRef.current[directorFramesRef.current.length - 1].t : 0,
      keyframes: [...directorFramesRef.current],
    };
    const blob = new Blob([serializeDirectorScript(script)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `flow-director-script-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToastRef.current('Director Script (.json) diunduh.');
  }, [loadedScript]);

  const handleImportDirectorScript = useCallback(
    async (file: File) => {
      try {
        const parsed = validateDirectorScript(JSON.parse(await file.text()));
        if (!parsed) {
          showToastRef.current('File Director Script tidak valid.');
          return;
        }
        setLoadedScript(parsed);
        setDirectorKeyframeCount(parsed.keyframes.length);
        showToastRef.current(`Script "${parsed.title}" dimuat (${parsed.keyframes.length} keyframe).`);
      } catch {
        showToastRef.current('Gagal membaca file .json script.');
      }
    },
    [],
  );

  const handlePlayDirectorScript = useCallback(() => {
    if (!loadedScript || loadedScript.keyframes.length === 0) return;
    directorTimersRef.current.forEach((id) => window.clearTimeout(id));
    directorTimersRef.current = [];
    setDirectorPlaying(true);
    setGlobalLang(loadedScript.lang);
    loadedScript.keyframes.forEach((kf) => {
      const id = window.setTimeout(() => {
        if (kf.event === 'theme') setThemeEffect(kf.value as SceneThemeEffect);
        else if (kf.event === 'word') setSpelling((s) => ({ ...s, active: true, rawInput: kf.value, wordIndex: 0 }));
        else if (kf.event === 'rescue') setRescueModeActive(kf.value === 'on');
        else if (kf.event === 'birthday') setBirthdaySettings((b) => ({ ...b, active: kf.value === 'on' }));
        else if (kf.event === 'letter') showEduPopup('SCRIPT', kf.value, kf.value, '#f59e0b');
      }, Math.max(0, Math.round(kf.t * 1000)));
      directorTimersRef.current.push(id);
    });
    const endId = window.setTimeout(() => {
      setDirectorPlaying(false);
      showToastRef.current('Replay Director Script selesai.');
    }, Math.round((loadedScript.durationSec + 1.5) * 1000));
    directorTimersRef.current.push(endId);
    setProOpen(false);
    showToastRef.current(`Memutar Director Script "${loadedScript.title}"...`);
  }, [loadedScript, showEduPopup]);

  const handleSpawnGarageSet = useCallback(() => {
    const newGarages = GARAGE_COLOR_PALETTE.map((col, idx) => {
      const gx = -26 + idx * 10.4;
      const gz = -18;
      const gy = sampleTerrainHeight(terrain, gx, gz);
      const base = createSceneObjectFromCatalog('color_garage', { x: gx, y: gy, z: gz });
      return { ...base, color: col.hex, name: `Garasi ${col.key.toUpperCase()}` };
    });
    setObjects((prev) => [...prev, ...newGarages]);
    showToastRef.current('6 Garasi Sortir Warna ditambahkan ke peta!');
  }, [terrain]);

  const handleSpawnPlaygroundSet = useCallback(() => {
    const main = objects.find((o) => o.isMainVehicle) ?? objects[0];
    const center = main ? { x: main.position.x + 26, z: main.position.z - 28 } : { x: 24, z: -26 };
    const spawned = buildPlaygroundShowcase(
      center,
      (x, z) => sampleTerrainHeight(terrain, x, z),
      (assetId, pos) => createSceneObjectFromCatalog(assetId, pos),
      'FLOWKIDS',
    );
    setObjects((prev) => [...prev, ...spawned]);
    setProOpen(false);
    if (spawned[1]) {
      window.setTimeout(() => viewportRef.current?.focusObject(spawned[1].id), 120);
    }
    showToastRef.current('Physics Playground ditambahkan (Jembatan Goyang, Pintu Ayun, Trampolin, Cuci Mobil Berbusa, & 8 Domino)!');
  }, [objects, terrain]);

  const handleApplyThemePack = useCallback(
    (pack: ThemePackDef) => {
      setThemeEffect(pack.weatherEffect);
      setSpelling((s) => ({ ...s, rawInput: pack.words, wordIndex: 0 }));
      setVisual((v) => ({ ...v, skyTop: pack.skyTop, skyHorizon: pack.skyHorizon }));
      const spawned: SceneObject[] = [];
      pack.props.forEach((p, groupIdx) => {
        for (let i = 0; i < p.count; i++) {
          const ang = (i / Math.max(1, p.count)) * Math.PI * 2 + groupIdx * 0.6;
          const rad = 16 + groupIdx * 9;
          const px = Number((Math.cos(ang) * rad).toFixed(1));
          const pz = Number((Math.sin(ang) * rad).toFixed(1));
          const py = sampleTerrainHeight(terrain, px, pz);
          const obj = createSceneObjectFromCatalog(p.assetId, { x: px, y: py, z: pz });
          spawned.push({ ...obj, color: p.color });
        }
      });
      setObjects((prev) => [...prev.slice(0, 6), ...spawned]);
      showToastRef.current(`Theme Pack "${pack.name}" diterapkan!`);
      setProOpen(false);
    },
    [terrain],
  );

  const handleExportThemePackZip = useCallback(
    async (packId: ThemePackId) => {
      const blob = await exportThemePackZip(packId);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `flow-theme-${packId}.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToastRef.current(`Theme Pack "${packId}" (.zip) diunduh!`);
    },
    [],
  );

  const handleImportThemePackZip = useCallback(
    async (file: File) => {
      try {
        const pack = await parseThemePackZip(file);
        handleApplyThemePack(pack);
      } catch (err) {
        showToastRef.current(err instanceof Error ? err.message : 'Gagal membaca Theme Pack .zip');
      }
    },
    [handleApplyThemePack],
  );

  const handleRefreshRuntimePlugins = useCallback(async () => {
    const idx = await fetchRuntimePluginIndex();
    setRuntimePlugins(idx);
    showToastRef.current(`Index plugin dimuat (${idx.objects.length} objek, ${idx.maps.length} peta).`);
  }, []);

  const handleLoadRuntimePlugin = useCallback(
    async (entry: RuntimePluginEntry) => {
      try {
        const file = await downloadRuntimePluginFile(entry);
        if (entry.kind === 'map' && entry.ext === '.json') {
          const payload = parseBackupPayload(await file.text());
          if (payload && payload.terrain && payload.objects) {
            setTerrain(payload.terrain);
            setObjects(payload.objects);
            setMapName(payload.name);
            showToastRef.current(`Peta runtime "${payload.name}" dimuat!`);
            setProOpen(false);
            return;
          }
          showToastRef.current('Format peta JSON tidak dikenal.');
          return;
        }
        await handleUploadCustomModel(file, entry.kind === 'map' ? 'map' : 'dekorasi');
        setProOpen(false);
      } catch (err) {
        showToastRef.current(err instanceof Error ? err.message : 'Gagal memuat plugin runtime.');
      }
    },
    [],
  );

  const handleAddChatCommands = useCallback(
    (rawText: string) => {
      const items = parseLiveChatCommands(rawText);
      if (items.length === 0) {
        showToastRef.current('Tidak ada kata aman anak yang valid dari komentar.');
        return;
      }
      setChatQueue((prev) => [...prev, ...items]);
      showToastRef.current(`${items.length} request penonton masuk ke antrean!`);
    },
    [],
  );

  const handlePopNextChat = useCallback(() => {
    setChatQueue((prev) => {
      if (prev.length === 0) return prev;
      const [first, ...rest] = prev;
      deactivateAllModesExcept('edu_spelling');
      setActiveViewerBadge({ viewer: first.viewer, word: first.word });
      setSpelling((s) => ({ ...s, active: true, rawInput: first.word, wordIndex: 0 }));
      setMode('play');
      setRunSettings((r) => ({ ...r, active: false, paused: false, autoTraffic: false }));
      recordKeyframeRef.current?.('word', first.word);
      setProOpen(false);
      showToastRef.current(`Mengeja "${first.word}" (request @${first.viewer})!`);
      return rest;
    });
  }, []);

  // Play mode states
  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [autoView, setAutoView] = useState<AutoViewMode>(() => {
    try {
      const raw = localStorage.getItem('flow_studio_auto_view_v1');
      if (raw === 'wide' || raw === 'top' || raw === 'follow' || raw === 'zone') return raw;
    } catch {
      // ignore storage errors
    }
    return 'follow';
  });
  const handleChangeAutoView = useCallback((view: AutoViewMode) => {
    setAutoView(view);
    try {
      localStorage.setItem('flow_studio_auto_view_v1', view);
    } catch {
      // ignore storage errors
    }
    const nextCameraMode: CameraMode =
      view === 'top' ? 'top' : view === 'follow' ? 'follow' : 'cinematic';
    const nextBattleCam = view === 'top' ? 'top' : view === 'follow' ? 'follow' : 'wide';
    setCameraMode(nextCameraMode);
    setBattleSettings((b) => ({ ...b, cameraPreset: nextBattleCam, sniperMode: false }));
  }, []);
  const [lightMode, setLightMode] = useState<LightMode>('low');
  const [turnSignal, setTurnSignal] = useState<TurnSignal>('none');
  const [hoverActive, setHoverActive] = useState(false);
  const [hornPressed, setHornPressed] = useState(false);
  const [touchInput, setTouchInput] = useState({
    throttle: 0,
    steer: 0,
    brake: false,
    ascend: 0,
  });
  const [telemetry, setTelemetry] = useState<HudTelemetry>(DEFAULT_TELEMETRY);

  // Recordings
  const [isRecordingLayer, setIsRecordingLayer] = useState(false);
  const [recordedLayers, setRecordedLayers] = useState<RecordedLayer[]>([]);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordAspect, setRecordAspect] = useState<'16:9' | '9:16'>('16:9');
  const [recordResolution, setRecordResolution] = useState<RecordResolution>('1080p');
  const [videoClips, setVideoClips] = useState<VideoClip[]>([]);
  const handleOpenThumbnailStudio = useCallback(
    (clip?: { aspect: '16:9' | '9:16'; thumbnailDataUrl?: string; youtubeMeta?: VideoClip['youtubeMeta'] }) => {
      if (clip) {
        setThumbStudioTarget({
          aspect: clip.aspect,
          frameDataUrl: viewportRef.current?.captureThumbnail() || clip.thumbnailDataUrl,
          meta: clip.youtubeMeta
            ? { ...clip.youtubeMeta, lang: globalLang }
            : null,
        });
      } else {
        setThumbStudioTarget({
          aspect: recordAspect,
          frameDataUrl: viewportRef.current?.captureThumbnail(),
          meta: null,
        });
      }
      setThumbStudioOpen(true);
    },
    [globalLang, recordAspect],
  );
  const [isOperatorRoute, setIsOperatorRoute] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#operator',
  );

  // Saved maps
  const [savedMaps, setSavedMaps] = useState<SavedMapSlot[]>(() => listSavedMaps());
  const [storageBytes, setStorageBytes] = useState(() => estimateStorageUsageBytes());

  // Toast notifications
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string, durationMs = 2600) => {
    if (battleActiveRef.current || isRecordingRef.current) return;
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), durationMs);
  }, []);
  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  // Persist Live Studio preferences (excluding active toggle)
  useEffect(() => {
    try {
      const toSave = { ...liveSettings, active: false };
      localStorage.setItem(LIVE_SETTINGS_STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // ignore
    }
  }, [liveSettings]);

  // Persist Eco GPU toggle
  useEffect(() => {
    try {
      localStorage.setItem(ECO_MODE_STORAGE_KEY, ecoMode ? '1' : '0');
    } catch {
      // ignore
    }
  }, [ecoMode]);

  // Speak Color + Vehicle Type whenever Live Focus Card switches to a vehicle (#9)
  const lastSpokenFocusIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!liveSettings.active || liveSettings.eduLanguage === 'off' || !liveFocusedObj) return;
    if (liveFocusedObj.id === lastSpokenFocusIdRef.current) return;
    lastSpokenFocusIdRef.current = liveFocusedObj.id;
    const lang = liveSettings.eduLanguage === 'id' ? 'id' : 'en';
    const phrase = formatColoredVehicleName(
      liveFocusedObj.assetId,
      liveFocusedObj.name,
      liveFocusedObj.color,
      lang,
    );
    audioEngine.playColoredVehicleVoice(
      liveFocusedObj.assetId,
      liveFocusedObj.color,
      phrase,
      lang,
    );
  }, [liveSettings.active, liveSettings.eduLanguage, liveFocusedObj, audioEngine]);

  // Hydrate permanent IndexedDB custom objects & maps on boot
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const items = await listLibraryItems();
      if (cancelled) return;
      setLibraryItems(items);
      for (const item of items) {
        const buf = await getLibraryItemBlob(item.key);
        if (buf && !cancelled) {
          try {
            await loadCustomModelFromBuffer(item.fileName, buf, {
              key: item.key,
              targetMaxDim: item.targetSize,
              forwardYawDeg: item.forwardYawDeg,
            });
          } catch {
            // Skip corrupted cached record without crashing app
          }
        }
      }
      if (!cancelled && items.length > 0) {
        setLibraryVersion((v) => v + 1);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Mirror mode into body dataset for accessibility & test automation
  useEffect(() => {
    document.body.dataset.state = liveSettings.active ? 'live' : mode === 'play' ? 'playing' : 'editor';
  }, [mode, liveSettings.active]);

  // Load Kids Live Preset helper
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
    [liveSettings.visualTheme, showToast],
  );

  // Auto-Scene Rotation timer during Live Mode
  useEffect(() => {
    if (!liveSettings.active || !liveSettings.autoSceneRotation) return;
    const ms = Math.max(1, liveSettings.sceneIntervalMin) * 60 * 1000;
    const id = window.setInterval(() => {
      activeKidsPresetIdxRef.current = (activeKidsPresetIdxRef.current + 1) % KIDS_LIVE_PRESETS.length;
      handleLoadKidsPreset(KIDS_LIVE_PRESETS[activeKidsPresetIdxRef.current].id);
    }, ms);
    return () => window.clearInterval(id);
  }, [liveSettings.active, liveSettings.autoSceneRotation, liveSettings.sceneIntervalMin, handleLoadKidsPreset]);

  // Global hotkeys (H hide UI, L Live Mode, O operator panel, 1-4 kids presets)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyH') {
        setUiHidden((v) => !v);
      } else if (e.code === 'KeyL') {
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
      } else if (e.code === 'KeyO') {
        setLiveModalOpen((v) => !v);
      } else if (e.code === 'Digit1') {
        handleLoadKidsPreset('parade_warna');
      } else if (e.code === 'Digit2') {
        handleLoadKidsPreset('tanjakan_bola');
      } else if (e.code === 'Digit3') {
        handleLoadKidsPreset('kebun_traktor');
      } else if (e.code === 'Digit4') {
        handleLoadKidsPreset('pantai_pesawat');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audioEngine, handleLoadKidsPreset]);

  // Listen to #operator hash route for detached Remote Operator window/tab
  useEffect(() => {
    const onHash = () => setIsOperatorRoute(window.location.hash === '#operator');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Broadcast live studio state to any open #operator tab via BroadcastChannel
  const operatorStateRef = useRef<OperatorStateSnapshot>({
    liveActive: false,
    banner: '',
    autoCamera: true,
    autoDayNight: false,
    eduLanguage: 'bilingual',
    visualTheme: 'sunny',
    gateCount: 0,
    damagePct: 0,
    mapName: 'Padang Rumput',
  });
  useEffect(() => {
    const snapshot: OperatorStateSnapshot = {
      liveActive: liveSettings.active,
      banner: liveSettings.showTitleBanner,
      autoCamera: liveSettings.autoCamera,
      autoDayNight: liveSettings.autoDayNight,
      eduLanguage: liveSettings.eduLanguage,
      visualTheme: liveSettings.visualTheme,
      gateCount: telemetry.gateCount,
      damagePct: telemetry.damagePct,
      mapName,
    };
    operatorStateRef.current = snapshot;
    if (isOperatorRoute || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.postMessage({ type: 'state_sync', payload: snapshot });
    ch.close();
  }, [
    isOperatorRoute,
    liveSettings.active,
    liveSettings.showTitleBanner,
    liveSettings.autoCamera,
    liveSettings.autoDayNight,
    liveSettings.eduLanguage,
    liveSettings.visualTheme,
    telemetry.gateCount,
    telemetry.damagePct,
    mapName,
  ]);

  useEffect(() => {
    if (isOperatorRoute || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.onmessage = (ev) => {
      const cmd = ev.data as OperatorCommand | undefined;
      if (!cmd) return;
      if (cmd.type === 'ping_state') {
        ch.postMessage({ type: 'state_sync', payload: operatorStateRef.current });
      } else if (cmd.type === 'toggle_live') {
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
      } else if (cmd.type === 'load_preset') {
        handleLoadKidsPreset(cmd.id);
      } else if (cmd.type === 'update_settings') {
        setLiveSettings((prev) => {
          const next = { ...prev, ...cmd.patch };
          if (cmd.patch.visualTheme) {
            setVisual((v) => ({ ...v, ...getKidsThemePatch(cmd.patch.visualTheme!) }));
          }
          return next;
        });
      } else if (cmd.type === 'reset_destructibles') {
        viewportRef.current?.resetDestructibles();
        showToast('Bola & kotak direset dari Remote Operator.');
      } else if (cmd.type === 'repair_vehicles') {
        viewportRef.current?.repairActiveVehicle();
        showToast('Mobil diperbaiki dari Remote Operator.');
      }
    };
    return () => ch.close();
  }, [isOperatorRoute, audioEngine, handleLoadKidsPreset, showToast]);

  // Sync audio settings & auto-ducking to engine
  useEffect(() => {
    audioEngine.setMuted(audioSettings.muted);
    audioEngine.setVolumes({
      master: audioSettings.masterVolume,
      engine: audioSettings.engineVolume,
      sfx: audioSettings.sfxVolume,
      ambient: audioSettings.ambientVolume,
      music: audioSettings.musicVolume,
    });
    audioEngine.setEngineClass(audioSettings.engineClass);
    audioEngine.setAutoDucking(audioSettings.autoDucking);
    audioEngine.setSafeRecordNoTts(Boolean(audioSettings.safeRecordNoTts));
    audioEngine.setMusicPlaying(musicPlaying && musicTracks.length > 0);
  }, [audioSettings, audioEngine, musicPlaying, musicTracks.length]);

  // Auto-detect tracks dropped inside public/music/ on boot
  const handleRescanMusicFolder = useCallback(async (silent = false) => {
    setRescanningMusic(true);
    try {
      const folderTracks = await fetchFolderMusicTracks();
      setMusicTracks((prev) => {
        const merged = mergeFolderAndUploadedTracks(folderTracks, prev);
        setActiveTrackIdx((cur) => {
          if (merged.length === 0) return -1;
          if (cur < 0 || cur >= merged.length) return 0;
          return cur;
        });
        return merged;
      });
      if (!silent) {
        showToast(
          folderTracks.length > 0
            ? `Terdeteksi ${folderTracks.length} lagu di folder public/music/.`
            : 'Folder public/music/ masih kosong. Taruh file .mp3/.wav/.ogg/.m4a lalu Scan Ulang.',
        );
      }
    } finally {
      setRescanningMusic(false);
    }
  }, [showToast]);

  const handleRescanSfxFolder = useCallback(async () => {
    setRescanningSfx(true);
    try {
      const stats = await audioEngine.rescanSfxFolders();
      setSfxStats(stats);
      showToast(
        stats.totalFiles > 0
          ? `Terdeteksi ${stats.totalFiles} audio SFX di ${stats.folderCount} folder public/sfx/.`
          : 'Folder public/sfx/ belum berisi file audio.',
      );
    } finally {
      setRescanningSfx(false);
    }
  }, [audioEngine, showToast]);

  useEffect(() => {
    void handleRescanMusicFolder(true);
    // Fetch initial public/sfx/manifest.json counts cleanly without requiring an audio unlock click first
    fetch('/sfx/manifest.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((raw) => {
        if (!raw || typeof raw !== 'object') return;
        const obj = raw as { totalFiles?: unknown; folders?: Record<string, unknown> };
        const folders = obj.folders && typeof obj.folders === 'object' ? obj.folders : null;
        if (folders) {
          const folderCount = Object.values(folders).filter((v) => Array.isArray(v) && v.length > 0).length;
          const totalFiles =
            typeof obj.totalFiles === 'number'
              ? obj.totalFiles
              : Object.values(folders).reduce<number>((sum, v) => sum + (Array.isArray(v) ? v.length : 0), 0);
          setSfxStats({ totalFiles, folderCount });
        }
      })
      .catch(() => {
        // Offline / ignored
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const attachMusicAudioRef = useCallback(
    (el: HTMLAudioElement | null) => {
      if (!el) return;
      musicAudioRef.current = el;
      audioEngine.attachMusicElement(el);
    },
    [audioEngine],
  );

  // Keep Web Audio buffer loop flag in sync when user toggles Loop or adds/removes tracks
  useEffect(() => {
    audioEngine.setMusicBufferLoop(shouldAutoLoopSingleTrack(musicTracks.length, audioSettings.loopMusic));
  }, [audioEngine, musicTracks.length, audioSettings.loopMusic]);

  const startMusicTrackPlayback = useCallback(
    (track: MusicTrackItem, opts?: { restart?: boolean }) => {
      const el = musicAudioRef.current;
      const loopSingle = musicLoopSingleRef.current;
      const fileObj = musicFilesRef.current.get(track.url);
      audioEngine.unlock(true);
      audioEngine.setMusicFade(1);
      if (el && !el.paused) {
        el.pause();
      }
      // Prefer Web Audio AudioBuffer playback: immune to HTML5 <audio>/blob stalls & download focus loss!
      void audioEngine
        .loadAndPlayMusicBuffer(
          { url: track.url, fileObj },
          {
            loop: loopSingle,
            restart: opts?.restart,
            onEnded: () => {
              if (!userPausedMusicRef.current) {
                handleNextTrackRef.current();
              }
            },
          },
        )
        .then((startedBuffer) => {
          if (userPausedMusicRef.current || !musicPlayingRef.current) {
            if (startedBuffer) audioEngine.pauseMusicBuffer();
            return;
          }
          if (startedBuffer) {
            usingBufferMusicRef.current = true;
            if (el && !el.paused) el.pause();
            audioEngine.setMusicFade(1);
            return;
          }
          // Fallback to <audio> element only if file >40MB or codec could not decode via Web Audio
          usingBufferMusicRef.current = false;
          const activeEl = musicAudioRef.current;
          if (!activeEl) return;
          if (activeEl.getAttribute('src') !== track.url) {
            activeEl.src = track.url;
          }
          if (opts?.restart) {
            try {
              activeEl.currentTime = 0;
            } catch {
              // ignore
            }
          }
          audioEngine.setMusicFade(1);
          void activeEl.play().catch(() => {});
        });
    },
    [audioEngine],
  );

  const restoreMusicAfterDownload = useCallback(() => {
    audioEngine.ensureRunning();
    if (userPausedMusicRef.current || !musicPlayingRef.current) return;
    if (musicTracksRef.current.length === 0) return;
    audioEngine.setMusicFade(1);
    if (usingBufferMusicRef.current || audioEngine.isMusicBufferActive()) {
      const el = musicAudioRef.current;
      if (el && !el.paused) el.pause();
      return;
    }
    const el = musicAudioRef.current;
    if (el && el.paused && el.src) {
      void el.play().catch(() => {});
    }
  }, [audioEngine]);

  // Keep AudioContext & background music alive across downloads, tab switches & focus shifts
  useEffect(() => {
    const onRecover = () => {
      if (document.hidden) return;
      restoreMusicAfterDownload();
    };
    window.addEventListener('focus', onRecover);
    document.addEventListener('visibilitychange', onRecover);
    return () => {
      window.removeEventListener('focus', onRecover);
      document.removeEventListener('visibilitychange', onRecover);
    };
  }, [restoreMusicAfterDownload]);

  // Lightweight audio watchdog during active battle, music playback, or recording
  useEffect(() => {
    if (!musicPlaying && !battleSettings.active && !isRecordingVideo && !directorRecording) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      restoreMusicAfterDownload();
    }, 1500);
    return () => window.clearInterval(timer);
  }, [musicPlaying, battleSettings.active, isRecordingVideo, directorRecording, restoreMusicAfterDownload]);

  const ensureMusicPlayingForRecording = useCallback(() => {
    audioEngine.unlock();
    if (!autoPlayMusicOnRecordRef.current) return;
    if (musicTracksRef.current.length === 0) return;
    userPausedMusicRef.current = false;
    const targetIdx = activeTrackIdxRef.current >= 0 ? activeTrackIdxRef.current : 0;
    if (activeTrackIdxRef.current < 0) {
      setActiveTrackIdx(0);
    }
    setMusicPlaying(true);
    audioEngine.setMusicFade(1);
    if (audioEngine.isMusicBufferActive()) {
      return;
    }
    const targetTrack = musicTracksRef.current[targetIdx];
    if (targetTrack) {
      if (lastStartedTrackUrlRef.current === targetTrack.url && audioEngine.isMusicBufferActive()) {
        return;
      }
      lastStartedTrackUrlRef.current = targetTrack.url;
      startMusicTrackPlayback(targetTrack, { restart: false });
    }
  }, [audioEngine, startMusicTrackPlayback]);
  ensureMusicPlayingForRecordingRef.current = ensureMusicPlayingForRecording;

  // Drive playback & soft fade-in via Web Audio AudioBuffer (with <audio> fallback)
  useEffect(() => {
    const el = musicAudioRef.current;
    if (activeTrackIdx < 0 || !musicPlaying) {
      if (!musicPlaying) {
        lastStartedTrackUrlRef.current = null;
        audioEngine.pauseMusicBuffer();
        if (el && !el.paused) el.pause();
      }
      return;
    }
    const targetTrack = musicTracks[activeTrackIdx];
    const targetUrl = targetTrack?.url ?? null;
    if (!targetTrack || !targetUrl) return;

    // Never restart, double-decode, or slam fade back to 0 when this track was already started
    if (lastStartedTrackUrlRef.current === targetUrl) {
      audioEngine.setMusicFade(1);
      return;
    }

    lastStartedTrackUrlRef.current = targetUrl;
    startMusicTrackPlayback(targetTrack, { restart: true });

    if (audioSettings.crossfadeSec <= 0.1) {
      audioEngine.setMusicFade(1);
      return;
    }
    audioEngine.setMusicFade(0);
    const startMs = performance.now();
    const fadeMs = audioSettings.crossfadeSec * 1000;
    const timer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - startMs) / fadeMs);
      audioEngine.setMusicFade(t);
      if (t >= 1) window.clearInterval(timer);
    }, 50);
    return () => {
      window.clearInterval(timer);
      // Never leave music stranded at fade = 0 if a render/download interrupts the fade!
      if (musicPlayingRef.current) {
        audioEngine.setMusicFade(1);
      }
    };
  }, [activeTrackIdx, musicPlaying, musicTracks, audioSettings.crossfadeSec, audioEngine, startMusicTrackPlayback]);

  const selectedObj = useMemo(
    () => objects.find((o) => o.id === selectedId) ?? null,
    [objects, selectedId],
  );

  const trackTargetObj = useMemo(() => {
    if (selectedObj && (selectedObj.interaction === 'vehicle' || selectedObj.interaction === 'aircraft' || selectedObj.interaction === 'character')) {
      return selectedObj;
    }
    return pickFallbackMainActor(objects);
  }, [objects, selectedObj]);

  const activeAutoRunner = useMemo(
    () => resolveTourMainActor(objects, spelling.tourActorId) ?? trackTargetObj,
    [objects, spelling.tourActorId, trackTargetObj],
  );

  // Non-destructive scene cleanliness for focused Automatic sub-modes (Shape, A→Z, Find It!)
  const displayObjects = useMemo(
    () =>
      filterCleanAutoModeObjects(
        objects,
        studioMainMode === 'auto' ? studioSubMode : null,
        activeAutoRunner?.id ?? null,
      ),
    [objects, studioMainMode, studioSubMode, activeAutoRunner?.id],
  );

  // Terrain handlers
  const handleTerrainChange = useCallback((next: TerrainState) => {
    setTerrain((prev) => {
      if (terrainUndoRef.current.length === 0 || prev.heights !== next.heights) {
        if (terrainUndoRef.current.length > 18) terrainUndoRef.current.shift();
        terrainUndoRef.current.push(prev);
        setUndoCount(terrainUndoRef.current.length);
      }
      return next;
    });
  }, []);

  const handleUndoTerrain = useCallback(() => {
    const prev = terrainUndoRef.current.pop();
    if (prev) {
      setTerrain(prev);
      setUndoCount(terrainUndoRef.current.length);
      showToast('Perubahan tanah dibatalkan.');
    }
  }, [showToast]);

  const handleResizeTerrain = useCallback(
    (size: number, res: number) => {
      if (terrain.size === size && terrain.res === res) return;
      if (terrainUndoRef.current.length > 18) terrainUndoRef.current.shift();
      terrainUndoRef.current.push(terrain);
      setUndoCount(terrainUndoRef.current.length);
      setTerrain((prev) => resizeTerrain(prev, size, res));
      setVisual((prev) => {
        const minFog = Math.min(700, Math.round(size * 0.8));
        return prev.fogDistance < minFog ? { ...prev, fogDistance: minFog } : prev;
      });
      showToast(`Ukuran peta diubah menjadi ${size}m × ${size}m.`);
    },
    [terrain, showToast],
  );

  const handleQuickSave = useCallback(() => {
    const snap = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
    const payload = buildBackupPayload(mapName, terrain, visual, snap, runSettings.speed);
    const ok = saveAutosave(payload);
    setStorageBytes(estimateStorageUsageBytes());
    showToast(ok ? 'Peta tersimpan di penyimpanan lokal.' : 'Gagal menyimpan (memori penuh).');
  }, [mapName, terrain, visual, objects, runSettings.speed, showToast]);

  const handleSaveMapSlot = useCallback(
    (name: string) => {
      const snap = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
      const thumb = viewportRef.current?.captureThumbnail();
      const payload = buildBackupPayload(name, terrain, visual, snap, runSettings.speed);
      const next = upsertSavedMap(name, payload, thumb);
      setSavedMaps(next);
      setMapName(name);
      setSaveMapOpen(false);
      setStorageBytes(estimateStorageUsageBytes());
      showToast(`Peta "${name}" disimpan ke daftar.`);
    },
    [objects, terrain, visual, runSettings.speed, showToast],
  );

  const applyLoadedPreset = useCallback(
    (id: MapPresetId, silent = false) => {
      const preset = getPreset(id);
      const nextTerrain = createTerrainForPreset(id);
      const nextObjects = buildPresetObjects(id);
      setTerrain(nextTerrain);
      setObjects(nextObjects);
      if (preset.defaultTimeOfDay) {
        const tod = preset.defaultTimeOfDay;
        setVisual((v) => ({ ...v, timeOfDay: tod, ...TIME_OF_DAY_PRESETS[tod] }));
      } else {
        setVisual((v) =>
          v.timeOfDay === 'malam'
            ? { ...v, timeOfDay: DEFAULT_VISUAL_SETTINGS.timeOfDay, ...TIME_OF_DAY_PRESETS[DEFAULT_VISUAL_SETTINGS.timeOfDay] }
            : v,
        );
      }
      setMapName(preset.name);
      setSelectedId(null);
      setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false }));
      terrainUndoRef.current = [];
      setUndoCount(0);
      if (!silent) {
        showToast(`Peta "${preset.name}" dimuat.`);
      }
      return { preset, nextTerrain, nextObjects };
    },
    [showToast],
  );

  const handleLoadPreset = useCallback(
    (id: MapPresetId) => {
      setMapSelection(id);
      applyLoadedPreset(id);
    },
    [applyLoadedPreset],
  );

  const handleSelectMap = useCallback(
    (choice: 'random' | MapPresetId) => {
      setMapSelection(choice);
      if (choice === 'random') {
        const picked = pickRandomPresetId(terrain.presetId);
        const { preset } = applyLoadedPreset(picked, true);
        showToast(`Peta Acak: "${preset.name}"`);
      } else {
        applyLoadedPreset(choice);
      }
    },
    [applyLoadedPreset, terrain.presetId, showToast],
  );

  const prepareRandomMapAndActor = useCallback(
    (subMode: RandomModeKey) => {
      let nextTerrain = terrain;
      let nextObjects = objects;
      let mapChanged = false;
      const modeNeedsCheck =
        (subMode === 'shapes' && nextObjects.filter((o) => o.assetId === 'shape_block').length < 2) ||
        (subMode === 'az' && nextObjects.filter((o) => o.assetId === 'letter_block').length < 2) ||
        (subMode === 'quiz' &&
          !nextObjects.some(
            (o) =>
              o.assetId === 'letter_block' ||
              o.assetId === 'number_block' ||
              o.assetId === 'shape_block' ||
              o.interaction === 'animal',
          )) ||
        (subMode === 'battle' && !nextObjects.some((o) => o.interaction === 'character'));

      if (mapSelection === 'random' && (mapChanged || modeNeedsCheck || subMode === 'free' || subMode === 'track' || subMode === 'spell' || subMode === 'battle' || subMode === 'az' || subMode === 'shapes' || subMode === 'quiz')) {
        const pickedId = pickRandomPresetId(terrain.presetId, subMode);
        const loaded = applyLoadedPreset(pickedId, true);
        nextTerrain = loaded.nextTerrain;
        nextObjects = loaded.nextObjects;
        mapChanged = true;
      }

      const actorKind = subMode === 'battle' ? 'character' : 'any';
      const activeSelection = subMode === 'battle' ? battleHeroSelection : tourActorSelection;
      let pickedActor: SceneObject | null = null;
      if (activeSelection === 'random') {
        pickedActor =
          pickRandomEligibleActor(nextObjects, actorKind) ??
          pickFallbackMainActor(nextObjects);
      } else {
        pickedActor = nextObjects.find((o) => o.id === activeSelection) ?? null;
        if (!pickedActor) {
          pickedActor =
            pickRandomEligibleActor(nextObjects, actorKind) ??
            pickFallbackMainActor(nextObjects);
        }
      }

      if (pickedActor) {
        if (subMode === 'battle') {
          if (pickedActor.interaction === 'character') {
            nextObjects = applyVehicleRole(nextObjects, pickedActor.id, 'primary');
            setObjects(nextObjects);
          }
        } else {
          setSpelling((s) => ({ ...s, tourActorId: pickedActor!.id }));
          if (isPrimaryRoleEligible(pickedActor)) {
            nextObjects = applyVehicleRole(nextObjects, pickedActor.id, 'primary');
            setObjects(nextObjects);
          }
        }
        setSelectedId(pickedActor.id);
        const focusId = pickedActor.id;
        window.setTimeout(() => {
          viewportRef.current?.switchActiveVehicle(focusId);
          viewportRef.current?.focusObject(focusId);
        }, mapChanged ? 160 : 60);
      }

      return { nextTerrain, nextObjects, pickedActor, mapChanged };
    },
    [terrain, objects, mapSelection, battleHeroSelection, tourActorSelection, applyLoadedPreset],
  );

  const handleLoadSavedMap = useCallback(
    (slot: SavedMapSlot) => {
      setTerrain(slot.data.terrain);
      setVisual(slot.data.visual);
      setObjects(slot.data.objects);
      setMapName(slot.name);
      setSelectedId(null);
      setRunSettings((r) => ({ ...r, active: false, paused: false, speed: slot.data.runSpeed }));
      showToast(`Peta "${slot.name}" dimuat.`);
    },
    [showToast],
  );

  const handleResetMap = useCallback(() => {
    applyLoadedPreset(terrain.presetId);
  }, [applyLoadedPreset, terrain.presetId]);

  const handleResetLayout = useCallback(() => {
    setVisibility(DEFAULT_VISIBILITY);
    setRunPanelPos({ x: 12, y: 76 });
    setVisualOpen(false);
    setAudioOpen(false);
    viewportRef.current?.resetCamera();
    showToast('Tata letak panel & kamera dikembalikan.');
  }, [showToast]);

  const handleSetVehicleRole = useCallback(
    (id: string, role: 'primary' | 'secondary') => {
      const target = objects.find((o) => o.id === id);
      if (target && !isPrimaryRoleEligible(target)) {
        showToast('Objek Utama harus Karakter. Dekati kendaraan lalu tekan [F] untuk naik.');
        return;
      }
      setObjects((prev) => applyVehicleRole(prev, id, role));
      if (role === 'primary') {
        setSelectedId(id);
        window.setTimeout(() => {
          viewportRef.current?.switchActiveVehicle(id);
          viewportRef.current?.focusObject(id);
        }, 60);
      }
      showToast(
        `${target ? formatActorDisplayName(target) : 'Karakter'} dijadikan ${role === 'primary' ? 'Objek Utama' : 'Objek Ke-2'}.`,
      );
    },
    [objects, showToast],
  );

  const handleSpawnAsset = useCallback(
    (item: AssetCatalogItem, role?: 'primary' | 'secondary') => {
      audioEngine.unlock();
      audioEngine.playUiClick();
      const { x: spawnX, z: spawnZ } = findClearSpawnPos(objects, item.halfExtents);
      const y =
        item.id === 'hot_air_balloon'
          ? 18
          : item.id === 'ring_gate'
            ? 10
            : sampleTerrainHeight(terrain, spawnX, spawnZ);
      const created = createSceneObjectFromCatalog(item.id, { x: spawnX, y, z: spawnZ });
      setObjects((prev) => {
        const next = [...prev, created];
        return role ? applyVehicleRole(next, created.id, role) : next;
      });
      setSelectedId(created.id);
      if (role === 'primary') {
        showToast(`${item.name} ditambahkan sebagai Objek Utama!`);
      } else if (role === 'secondary') {
        showToast(`${item.name} ditambahkan sebagai Objek Ke-2!`);
      } else {
        showToast(`${item.name} ditambahkan ke peta.`);
      }
    },
    [objects, terrain, audioEngine, showToast],
  );

  // Open Import Wizard whenever user chooses a 3D file (object or map)
  const handleUploadCustomModel = useCallback(
    async (file: File, category: ObjectCategory | 'map') => {
      const manifest = await inspectUploadedManifest(file);
      setWizardState({
        file,
        defaultKind: category === 'map' ? 'map' : 'object',
        defaultCategory: category === 'map' ? 'dekorasi' : category,
        manifest,
        busy: false,
        errorText: null,
      });
    },
    [],
  );

  const handleApplyLibraryMap = useCallback(
    (item: LibraryItemMeta) => {
      setTerrain((prev) => ({
        ...prev,
        size: Math.max(prev.size, item.targetSize),
        customMapKey: item.key,
        customMapName: item.name,
        customMapWaterLevel: item.waterLevel ?? null,
        customMapSkyHex: item.skyHorizon,
      }));
      setMapName(item.name);
      setLibraryVersion((v) => v + 1);
      window.setTimeout(() => viewportRef.current?.snapAllObjectsToGround(), 180);
      showToast(`Map kustom "${item.name}" aktif (collision raycast aktif).`, 3200);
    },
    [showToast],
  );

  const handleSpawnLibraryItem = useCallback(
    (item: LibraryItemMeta) => {
      const spawn = findClearSpawnPos(objects, item.halfExtents);
      const created: SceneObject = {
        id: createObjectId('custom'),
        name: item.name,
        assetId: 'suv_offroad',
        category: item.category,
        interaction: item.interaction,
        position: {
          x: spawn.x,
          y: sampleTerrainHeight(terrain, spawn.x, spawn.z),
          z: spawn.z,
        },
        rotationY: 0,
        scale: 1,
        color: item.color,
        visible: true,
        customModelKey: item.key,
        forwardYawDeg: item.forwardYawDeg,
        eduColorName: item.eduColorName,
        eduLabelEn: item.eduLabelEn,
        waypoints: [],
        halfExtents: { ...item.halfExtents },
        mass: 2000,
        maxSpeed: item.maxSpeed,
        soundClass: item.soundClass,
      };
      setObjects((prev) => [...prev, created]);
      setSelectedId(created.id);
      showToast(`"${item.name}" ditambahkan dari Koleksi.`);
    },
    [objects, terrain, showToast],
  );

  const handleConfirmImportWizard = useCallback(
    async (res: ImportWizardResult) => {
      if (!wizardState) return;
      setWizardState((w) => (w ? { ...w, busy: true, errorText: null } : null));
      try {
        const buffer = await wizardState.file.arrayBuffer();
        const key = `lib_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const loaded = await loadCustomModelFromBuffer(wizardState.file.name, buffer, {
          key,
          targetMaxDim: res.targetSize,
          forwardYawDeg: res.forwardYawDeg,
        });
        const thumbnail = viewportRef.current?.renderPreviewThumbnail(key);

        const meta: LibraryItemMeta = {
          key,
          kind: res.kind,
          name: res.name,
          format: loaded.format,
          fileName: wizardState.file.name,
          mimeType: wizardState.file.type || 'application/octet-stream',
          sizeBytes: buffer.byteLength,
          category: res.category,
          interaction: res.interaction,
          forwardYawDeg: res.forwardYawDeg,
          targetSize: res.targetSize,
          maxSpeed: res.maxSpeed,
          soundClass: res.soundClass,
          color: res.color,
          eduColorName: res.eduColorName || undefined,
          eduLabelEn: res.eduLabelEn || undefined,
          waterLevel: res.kind === 'map' ? res.waterLevel : undefined,
          skyHorizon: res.kind === 'map' ? res.skyHorizon : undefined,
          halfExtents: loaded.halfExtents,
          animationCount: loaded.animations.length,
          socketSummary: loaded.socketSummary,
          thumbnail,
          createdAt: new Date().toISOString(),
        };

        await saveLibraryItem(meta, buffer);
        setLibraryItems((prev) => [meta, ...prev]);
        setLibraryVersion((v) => v + 1);
        setWizardState(null);

        if (res.kind === 'map') {
          handleApplyLibraryMap(meta);
        } else {
          handleSpawnLibraryItem(meta);
        }
        setActiveTab('koleksi');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat file 3D.';
        setWizardState((w) => (w ? { ...w, busy: false, errorText: msg } : null));
      }
    },
    [wizardState, handleApplyLibraryMap, handleSpawnLibraryItem],
  );

  const handleExportLibraryZip = useCallback(
    async (item: LibraryItemMeta) => {
      try {
        showToast(`Mengemas paket "${item.name}.zip"...`);
        const blob = await exportLibraryPackZip(item);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${item.kind}-pack.zip`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Paket "${item.name}.zip" diunduh (lengkap dengan manifest JSON).`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal mengekspor paket ZIP.', 4500);
      }
    },
    [showToast],
  );

  const handleUpdateLibraryItem = useCallback(
    async (key: string, patch: Partial<LibraryItemMeta>) => {
      try {
        const updated = await updateLibraryItemMeta(key, patch);
        if (!updated) return;
        setLibraryItems((prev) => prev.map((it) => (it.key === key ? updated : it)));
        setLibraryVersion((v) => v + 1);
        showToast(`Info "${updated.name}" diperbarui.`);
      } catch {
        showToast('Gagal menyimpan perubahan metadata ke IndexedDB.');
      }
    },
    [showToast],
  );

  const handleDeleteLibraryItem = useCallback(
    async (key: string) => {
      try {
        await deleteLibraryItem(key);
        removeCachedCustomModel(key);
        setLibraryItems((prev) => prev.filter((it) => it.key !== key));
        if (terrain.customMapKey === key) {
          setTerrain((prev) => ({ ...prev, customMapKey: undefined, customMapName: undefined }));
        }
        setLibraryVersion((v) => v + 1);
        showToast('Aset dihapus dari Koleksi lokal.');
      } catch {
        showToast('Gagal menghapus aset dari IndexedDB.');
      }
    },
    [terrain.customMapKey, showToast],
  );

  const handleUpdateObject = useCallback((id: string, patch: Partial<SceneObject>) => {
    setObjects((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }, []);

  const handleHotSwapBuiltin = useCallback(
    (targetId: string, item: AssetCatalogItem) => {
      setObjects((prev) =>
        prev.map((o) => {
          if (o.id !== targetId) return o;
          return {
            ...o,
            ...computeHotSwapPatch(o, {
              name: item.name,
              assetId: item.id,
              customModelKey: undefined,
              halfExtents: item.halfExtents,
              color: item.defaultColor,
              soundClass: item.soundClass,
            }),
          };
        }),
      );
      showToast(`Model ditukar ke ${item.name} (rute tetap aman).`);
    },
    [showToast],
  );

  const handleHotSwapCustom = useCallback(
    (targetId: string, item: LibraryItemMeta) => {
      setObjects((prev) =>
        prev.map((o) => {
          if (o.id !== targetId) return o;
          return {
            ...o,
            ...computeHotSwapPatch(o, {
              name: item.name,
              customModelKey: item.key,
              halfExtents: item.halfExtents,
              forwardYawDeg: item.forwardYawDeg,
              eduColorName: item.eduColorName,
              eduLabelEn: item.eduLabelEn,
              color: item.color,
              soundClass: item.soundClass,
            }),
          };
        }),
      );
      showToast(`Model ditukar ke "${item.name}" (rute tetap aman).`);
    },
    [showToast],
  );

  const handleObjectTransform = useCallback(
    (id: string, pos: { x: number; y: number; z: number }, rotY: number) => {
      setObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, position: pos, rotationY: rotY } : o)),
      );
    },
    [],
  );

  const handleAddWaypoint = useCallback(
    (targetId: string, point: { x: number; y: number; z: number }) => {
      setObjects((prev) =>
        prev.map((o) =>
          o.id === targetId ? { ...o, waypoints: [...o.waypoints, point] } : o,
        ),
      );
      audioEngine.playUiClick();
    },
    [audioEngine],
  );

  const handleUndoTrackPoint = useCallback(() => {
    if (!trackTargetObj) return;
    setObjects((prev) =>
      prev.map((o) =>
        o.id === trackTargetObj.id
          ? { ...o, waypoints: o.waypoints.slice(0, -1) }
          : o,
      ),
    );
  }, [trackTargetObj]);

  const handleClearTrack = useCallback(() => {
    if (!trackTargetObj) return;
    setObjects((prev) =>
      prev.map((o) => (o.id === trackTargetObj.id ? { ...o, waypoints: [] } : o)),
    );
    showToast('Lintasan dihapus.');
  }, [trackTargetObj, showToast]);

  // #10 & #11 1-Click Auto Route A→Z and Auto Shape Tour (honors chosen or random vehicle/aircraft/character)
  const handleStartAutoTour = useCallback(
    (kind: 'az' | 'shapes') => {
      audioEngine.unlock();
      const { nextObjects, pickedActor } = prepareRandomMapAndActor(kind);
      const tourRunner =
        pickedActor ??
        resolveTourMainActor(nextObjects, tourActorSelection === 'random' ? null : spelling.tourActorId) ??
        pickFallbackMainActor(nextObjects);
      if (!tourRunner) {
        showToast('Tambahkan kendaraan terlebih dahulu.');
        return;
      }
      const res = buildAutoTourWaypoints(nextObjects, kind, {
        x: tourRunner.position.x,
        z: tourRunner.position.z,
      });
      if (res.waypoints.length < 2) {
        showToast(kind === 'az' ? 'Balok huruf A–Z tidak cukup di peta ini.' : 'Bentuk 3D tidak cukup di peta ini.');
        return;
      }
      setObjects(
        nextObjects.map((o) => (o.id === tourRunner.id ? { ...o, waypoints: res.waypoints } : o)),
      );
      deactivateAllModesExcept('play_auto_run');
      setSpelling((s) => ({ ...s, tourActorId: tourRunner.id }));
      setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false, loop: true }));
      setCameraMode(autoView === 'top' ? 'top' : autoView === 'follow' ? 'follow' : 'cinematic');
      setMode('play');
      showToast(
        kind === 'az'
          ? `Auto Route A→Z (${formatActorDisplayName(tourRunner)}): ${res.visitedLabels.length} huruf!`
          : `Auto Shape Tour (${formatActorDisplayName(tourRunner)}): ${res.visitedLabels.length} bentuk 3D!`,
        3200,
      );
    },
    [prepareRandomMapAndActor, tourActorSelection, spelling.tourActorId, autoView, audioEngine, showToast],
  );

  // #13 "Find It!" Mini-Game Quiz
  const startNextQuizRound = useCallback(
    (
      excludeId?: string | null,
      prevScore = 0,
      prevStreak = 0,
      overrideObjects?: SceneObject[],
      overrideAnchor?: { x: number; z: number },
    ) => {
      const sourceObjs = overrideObjects ?? objects;
      const anchor =
        overrideAnchor ??
        (trackTargetObj
          ? { x: trackTargetObj.position.x, z: trackTargetObj.position.z }
          : { x: 0, z: 0 });
      const rawQuizTargets = sourceObjs
        .filter(
          (o) =>
            o.visible !== false &&
            (o.assetId === 'letter_block' ||
              o.assetId === 'number_block' ||
              o.assetId === 'shape_block' ||
              o.interaction === 'animal'),
        )
        .map((o) => ({ id: o.id, x: o.position.x, z: o.position.z, label: o.decalText ?? o.name }));
      const planksLayout = computeNeonPlanksLayout(terrain.size);
      const brandingRadius = Math.min(
        DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
        Math.max(24, terrain.size * 0.2),
      );
      const brandingZones = [
        { x: planksLayout.leftPlank.x, z: planksLayout.leftPlank.z, radius: brandingRadius },
        { x: planksLayout.rightPlank.x, z: planksLayout.rightPlank.z, radius: brandingRadius },
      ];
      const { billboardTargetIds } = adBillboardsConfig.enabled
        ? selectQuizBillboardTargets(
            sortQuizTargetsSpatially(rawQuizTargets),
            terrain.size,
            brandingZones,
          )
        : { billboardTargetIds: new Set<string>() };
      const shouldHitBillboard =
        adBillboardsConfig.enabled &&
        billboardTargetIds.size > 0 &&
        prevScore % QUIZ_TARGETS_PER_BILLBOARD === 0;
      const next = pickQuizTarget(sourceObjs, excludeId, anchor, Math.random, {
        minDistM: QUIZ_MIN_TARGET_SPACING_M,
        maxDistM: 165,
        preferObjectIds: shouldHitBillboard ? billboardTargetIds : undefined,
        avoidObjectIds: !shouldHitBillboard && billboardTargetIds.size > 0 ? billboardTargetIds : undefined,
      });
      if (!next) {
        showToast('Tidak ada objek edukasi untuk kuis di peta ini.');
        return;
      }
      setQuiz({
        active: true,
        score: prevScore,
        streak: prevStreak,
        targetObjectId: next.objectId,
        targetKind: next.kind,
        promptEn: next.promptEn,
        promptId: next.promptId,
        targetLabel: next.label,
        targetColor: next.color,
        lastResult: null,
      });
      audioEngine.playQuizPromptVoice(
        next.kind,
        next.kind === 'animal' ? (sourceObjs.find((o) => o.id === next.objectId)?.assetId ?? next.label) : next.label,
        spelling.voiceLang === 'id' ? next.promptId : next.promptEn,
        spelling.voiceLang,
      );
    },
    [objects, trackTargetObj, terrain.size, adBillboardsConfig.enabled, audioEngine, spelling.voiceLang, showToast],
  );

  const handleToggleQuiz = useCallback(() => {
    audioEngine.unlock();
    if (quizNextTimerRef.current !== null) {
      window.clearTimeout(quizNextTimerRef.current);
      quizNextTimerRef.current = null;
    }
    if (quiz.active) {
      audioEngine.stopEduVoice();
      setQuiz((q) => ({ ...q, active: false, targetObjectId: null }));
      showToast('Kuis "Find It!" dihentikan.');
      return;
    }
    const { nextObjects, pickedActor } = prepareRandomMapAndActor('quiz');
    deactivateAllModesExcept('edu_quiz');
    if (pickedActor) {
      setSpelling((s) => ({ ...s, active: false, tourActorId: pickedActor.id }));
    }
    const anchor = pickedActor
      ? { x: pickedActor.position.x, z: pickedActor.position.z }
      : { x: 0, z: 0 };
    startNextQuizRound(null, 0, 0, nextObjects, anchor);
    setCameraMode(autoView === 'top' ? 'top' : autoView === 'follow' ? 'follow' : 'cinematic');
    setMode('play');
    showToast('Kuis "Find It!" dimulai! Objek utama berjalan otomatis mencari target.');
  }, [quiz.active, autoView, audioEngine, prepareRandomMapAndActor, deactivateAllModesExcept, startNextQuizRound, showToast]);

  const handleQuizHit = useCallback(
    (objectId: string) => {
      if (!quiz.active || quiz.targetObjectId !== objectId) return;
      const nextScore = quiz.score + 1;
      const nextStreak = quiz.streak + 1;
      showEduPopup(
        'LETTER',
        '★',
        spelling.voiceLang === 'id' ? 'HEBAT! BENAR!' : 'GREAT JOB!',
        '#16a34a',
      );
      audioEngine.playQuizPraiseVoice(spelling.voiceLang);
      setQuiz((q) => ({ ...q, score: nextScore, streak: nextStreak, lastResult: 'correct' }));
      if (quizNextTimerRef.current !== null) {
        window.clearTimeout(quizNextTimerRef.current);
      }
      quizNextTimerRef.current = window.setTimeout(() => {
        quizNextTimerRef.current = null;
        startNextQuizRound(objectId, nextScore, nextStreak);
      }, 2200);
    },
    [quiz.active, quiz.targetObjectId, quiz.score, quiz.streak, spelling.voiceLang, showEduPopup, audioEngine, startNextQuizRound],
  );

  // Belajar Warna: Colorful Paint Spray Tunnels + Exit TTS
  const handleColorTunnelUpdate = useCallback((patch: Partial<ColorTunnelSettings>) => {
    setColorTunnelSettings((prev) => {
      const next = { ...prev, ...patch };
      if (prev.active && (patch.speed !== undefined || patch.loop !== undefined)) {
        setRunSettings((r) => ({
          ...r,
          ...(patch.speed !== undefined ? { speed: patch.speed } : {}),
          ...(patch.loop !== undefined ? { loop: patch.loop } : {}),
        }));
      }
      return next;
    });
  }, []);

  const handlePaintTunnelExit = useCallback(
    (actorId: string, spec: PaintTunnelSpec) => {
      setObjects((prev) => prev.map((o) => (o.id === actorId ? { ...o, color: spec.hex } : o)));
      const label = buildColorTunnelBadgeLabel(spec, colorTunnelSettings.voiceLang);
      showEduPopup('COLOR', '●', label, spec.hex);
    },
    [colorTunnelSettings.voiceLang, showEduPopup],
  );

  const handleStopColorTunnel = useCallback(() => {
    audioEngine.stopEduVoice();
    setColorTunnelSettings((prev) => ({ ...prev, active: false }));
    setRunSettings((r) => ({ ...r, active: false, paused: false }));
    showToast('Belajar Warna dihentikan.');
  }, [audioEngine, showToast]);

  const handleStopGuessSound = useCallback(() => {
    audioEngine.stopGuessSoundAudio();
    setGuessSoundPlan(null);
    setGuessSoundHud(null);
    setRunSettings((r) => ({ ...r, paused: false }));
    showToast('Tebak Suara! dihentikan.');
  }, [audioEngine, showToast]);

  const handleResetGuessSoundHistory = useCallback(() => {
    guessSoundLedgerRef.current?.clear(true);
    setGuessSoundHistoryCount(0);
    setGuessSoundLastSeedCode(null);
    setGuessSoundLastTitle(null);
    showToast('Riwayat episode anti-duplikat direset.');
  }, [showToast]);

  const handleStartGuessSound = useCallback(() => {
    audioEngine.unlock();
    const ledger = guessSoundLedgerRef.current ?? new EpisodeHistoryLedger().load();
    guessSoundLedgerRef.current = ledger;

    const spec = generateUniqueEpisodeSpec({
      mode: 'guess_sound',
      format: guessSoundFormat,
      lang: guessSoundLang,
      history: ledger.getAll(),
      availableMusicTrackIds: musicTracks.map((t) => t.id),
    });
    ledger.record(spec.fingerprint, true);
    setGuessSoundHistoryCount(ledger.count());
    setGuessSoundLastSeedCode(spec.seedCode);
    setGuessSoundLastTitle(spec.title);

    const loaded = applyLoadedPreset(spec.mapId, true);
    const plan = buildGuessSoundEpisodePlan(spec, guessSoundTheme, loaded.nextTerrain.size);
    setVisual((v) => ({
      ...v,
      timeOfDay: spec.timeOfDay,
      weather: spec.weather,
      ...TIME_OF_DAY_PRESETS[spec.timeOfDay],
    }));

    // Exclusive Mode Lock: kill EVERY other mode, flush audio/timers/caches & isolate Tebak Suara!
    deactivateAllModesExcept('edu_guess_sound');
    audioEngine.setSandboxScope('play_guess_sound');
    setRecordAspect(guessSoundFormat === 'short_9_16' ? '9:16' : '16:9');
    setGuessSoundPlan(plan);
    setGuessSoundRunSeq((n) => n + 1);
    setMode('play');
    showToast(
      `Tebak Suara! (${spec.seedCode}) di ${spec.mapId} • ${getGuessSoundLaneLabel(plan.lanePreset, guessSoundLang)}`,
    );
  }, [applyLoadedPreset, audioEngine, deactivateAllModesExcept, guessSoundFormat, guessSoundLang, guessSoundTheme, musicTracks, showToast]);

  const handleStartColorTunnel = useCallback(() => {
    audioEngine.unlock();
    let activeTerrain = terrain;
    let baseObjects = objects;
    let mapChanged = false;

    if (mapSelection === 'random') {
      const pickedId = pickSafeColorTunnelMap(
        MAP_PRESETS.map((p) => p.id),
        terrain.presetId,
      );
      const loaded = applyLoadedPreset(pickedId, true);
      activeTerrain = loaded.nextTerrain;
      baseObjects = loaded.nextObjects;
      mapChanged = true;
    }

    // Always use the LARGEST 720m map so tunnels scatter naturally across center, mid, and edges!
    if (activeTerrain.size < 720) {
      activeTerrain = resizeTerrain(activeTerrain, 720, Math.max(activeTerrain.res, 81));
      setTerrain(activeTerrain);
      setVisual((prev) => {
        const minFog = Math.min(900, Math.round(720 * 1.15));
        return prev.fogDistance < minFog ? { ...prev, fogDistance: minFog } : prev;
      });
      mapChanged = true;
    }

    const layout = buildColorTunnelLayout(
      colorTunnelSettings,
      activeTerrain.size,
      (x, z) => sampleTerrainHeight(activeTerrain, x, z),
    );

    const firstColorHex = layout.tunnels[0]?.colorOpt.hex.toLowerCase() ?? '#ef4444';
    const startVehicleColor = firstColorHex === '#f8fafc' ? '#64748b' : '#f8fafc';

    // Remove previous paint tunnels & only clear obstacles directly blocking the driving corridor/booths
    // so the wider map scenery & nuance stay rich and intact!
    const cleaned = baseObjects.filter((o) => {
      if (isPaintTunnelObject(o)) return false;
      if (o.assetId === 'color_tunnel') return false;
      if (!colorTunnelSettings.cleanCorridor) return true;
      if (o.assetId === colorTunnelSettings.vehicleAssetId && o.isMainVehicle) return true;
      for (const t of layout.tunnels) {
        if (Math.hypot(o.position.x - t.x, o.position.z - t.z) < 11.5) return false;
      }
      return !isPointNearCorridor(o.position.x, o.position.z, layout.waypoints, 8.5);
    });

    // Spawn or reuse the user's chosen vehicle type
    let runner = cleaned.find(
      (o) => o.interaction === 'vehicle' && o.assetId === colorTunnelSettings.vehicleAssetId,
    );
    if (!runner) {
      const spawned = createSceneObjectFromCatalog(colorTunnelSettings.vehicleAssetId, {
        x: layout.startPos.x,
        y: layout.startPos.y,
        z: layout.startPos.z,
      });
      if (!spawned) {
        showToast('Jenis kendaraan tidak ditemukan.');
        return;
      }
      runner = {
        ...spawned,
        id: createObjectId('paint_car'),
        color: startVehicleColor,
        rotationY: layout.startPos.rotationY,
        isParked: false,
        waypoints: layout.waypoints,
      };
      cleaned.push(runner);
    } else {
      const neutralTemplate = createSceneObjectFromCatalog(colorTunnelSettings.vehicleAssetId, layout.startPos);
      runner = {
        ...runner,
        name: neutralTemplate?.name ?? runner.name,
        color: startVehicleColor,
        position: { ...layout.startPos },
        rotationY: layout.startPos.rotationY,
        isParked: false,
        visible: true,
        waypoints: layout.waypoints,
      };
      const rId = runner.id;
      const idx = cleaned.findIndex((o) => o.id === rId);
      if (idx >= 0) cleaned[idx] = runner;
    }

    // Spawn Paint Wash Booth(s) (1 in single mode, N randomly spread across the map in spread mode)
    const tunnelObjs: SceneObject[] = [];
    layout.tunnels.forEach((t, idx) => {
      const base = createSceneObjectFromCatalog('color_tunnel', {
        x: t.x,
        y: t.y,
        z: t.z,
      });
      if (!base) return;
      tunnelObjs.push({
        ...base,
        id: createObjectId(`paint_tunnel_${idx}`),
        name: `Terowongan ${t.colorOpt.nameId}`,
        color: t.colorOpt.hex,
        rotationY: t.rotationY,
        scale: 1,
        decalText: t.decalText,
        visible: true,
      });
    });

    const nextObjects = applyVehicleRole([...cleaned, ...tunnelObjs], runner.id, 'primary');
    setObjects(nextObjects);
    setSelectedId(runner.id);
    deactivateAllModesExcept('edu_color_tunnel');
    setSpelling((s) => ({ ...s, active: false, tourActorId: runner!.id }));
    setColorTunnelSettings((prev) => ({ ...prev, active: true }));
    setRunSettings((r) => ({
      ...r,
      active: true,
      paused: false,
      drawingTrack: false,
      speed: colorTunnelSettings.speed,
      loop: colorTunnelSettings.loop,
      autoTraffic: false,
    }));
    setCameraMode(autoView === 'top' ? 'top' : autoView === 'follow' ? 'follow' : 'cinematic');
    setMode('play');

    const focusId = runner.id;
    window.setTimeout(() => {
      viewportRef.current?.switchActiveVehicle(focusId);
      viewportRef.current?.focusObject(focusId);
    }, mapChanged ? 180 : 80);

    const presetName = MAP_PRESETS.find((p) => p.id === activeTerrain.presetId)?.name ?? activeTerrain.presetId;
    const intervalInfo = colorTunnelSettings.randomInterval
      ? `${colorTunnelSettings.intervalMinSec}–${colorTunnelSettings.intervalMaxSec} dtk acak`
      : `${colorTunnelSettings.intervalSec} dtk`;
    const modeLabel =
      layout.layoutMode === 'single'
        ? `1 pencucian keliling (${intervalInfo})`
        : `${tunnelObjs.length} terowongan tersebar (${intervalInfo})`;
    showToast(`Belajar Warna (${activeTerrain.size}m): ${modeLabel} di ${presetName}!`, 3600);
  }, [terrain, objects, mapSelection, colorTunnelSettings, applyLoadedPreset, autoView, audioEngine, showToast]);

  // Mode Tempur (Roblox vs Roblox & Cars) + Universal Weapon Picker handlers
  const mainRobloxObj = useMemo(
    () => pickPlayMainCharacter(objects) ?? objects.find((o) => o.isMainVehicle) ?? null,
    [objects],
  );
  const isMainRoblox = isRobloxCharacter(mainRobloxObj);
  const canBattleHero = canBeBattleHero(mainRobloxObj);
  const rivalRobloxCount = useMemo(
    () =>
      objects.filter(
        (o) => isHeroCharacter(o) && !o.isMainVehicle && o.visible,
      ).length,
    [objects],
  );
  const monsterCountInScene = useMemo(
    () => objects.filter((o) => o.assetId === 'monster_titan' && o.visible).length,
    [objects],
  );
  const gankCountInScene = useMemo(
    () => objects.filter((o) => o.assetId === 'gank_motor' && o.visible).length,
    [objects],
  );

  const handleUseRobloxHero = useCallback(() => {
    const existing = objects.find((o) => o.assetId === 'roblox_avatar');
    if (existing) {
      setObjects((prev) => applyVehicleRole(prev, existing.id, 'primary'));
      setSelectedId(existing.id);
      viewportRef.current?.switchActiveVehicle(existing.id);
      viewportRef.current?.focusObject(existing.id);
      showToast(`${existing.name} dijadikan Utama! Mode Tempur siap.`);
      return;
    }
    const pos = findClearSpawnPos(objects, { x: 1, z: 1 });
    const y = sampleTerrainHeight(terrain, pos.x, pos.z);
    const created = createSceneObjectFromCatalog('roblox_avatar', { x: pos.x, y, z: pos.z });
    if (!created) return;
    const hero: SceneObject = {
      ...created,
      name: 'Roblox Utama',
      color: '#facc15',
      isMainVehicle: true,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => applyVehicleRole([...prev, hero], hero.id, 'primary'));
    setSelectedId(hero.id);
    window.setTimeout(() => {
      viewportRef.current?.switchActiveVehicle(hero.id);
      viewportRef.current?.focusObject(hero.id);
    }, 120);
    showToast('Karakter Roblox ditambahkan sebagai Utama! Mode Tempur siap.');
  }, [objects, terrain, showToast]);

  const handleUseNinjaHero = useCallback(() => {
    const existing = objects.find((o) => o.assetId === 'ninja_unit');
    if (existing) {
      setObjects((prev) => applyVehicleRole(prev, existing.id, 'primary'));
      setSelectedId(existing.id);
      viewportRef.current?.switchActiveVehicle(existing.id);
      viewportRef.current?.focusObject(existing.id);
      showToast(`${existing.name} dijadikan Utama! Pedang Katana siap.`);
      return;
    }
    const pos = findClearSpawnPos(objects, { x: 2, z: 1 });
    const y = sampleTerrainHeight(terrain, pos.x, pos.z);
    const created = createSceneObjectFromCatalog('ninja_unit', { x: pos.x, y, z: pos.z });
    if (!created) return;
    const hero: SceneObject = {
      ...created,
      name: 'Ninja Katana Utama',
      color: '#0f172a',
      isMainVehicle: true,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => applyVehicleRole([...prev, hero], hero.id, 'primary'));
    setSelectedId(hero.id);
    window.setTimeout(() => {
      viewportRef.current?.switchActiveVehicle(hero.id);
      viewportRef.current?.focusObject(hero.id);
    }, 120);
    showToast('Ninja Katana ditambahkan sebagai Utama! Mode Tempur siap.');
  }, [objects, terrain, showToast]);

  const handleSelectBattleHero = useCallback(
    (id: string) => {
      const target = objects.find((o) => o.id === id);
      if (!target) return;
      setBattleHeroSelection(target.id);
      setObjects((prev) => applyVehicleRole(prev, target.id, 'primary'));
      setSelectedId(target.id);
      window.setTimeout(() => {
        viewportRef.current?.switchActiveVehicle(target.id);
        viewportRef.current?.focusObject(target.id);
      }, 60);
      showToast(`${formatActorDisplayName(target)} dijadikan Hero Utama! Mode Tempur siap.`);
    },
    [objects, showToast],
  );

  const handleSpawnBattleHero = useCallback(
    (assetId: string) => {
      const pos = findClearSpawnPos(objects, { x: 1.5, z: 1.5 });
      const y = sampleTerrainHeight(terrain, pos.x, pos.z);
      const created = createSceneObjectFromCatalog(assetId, { x: pos.x, y, z: pos.z });
      if (!created) return;
      const hero: SceneObject = {
        ...created,
        isMainVehicle: true,
        isSecondaryVehicle: false,
      };
      setBattleHeroSelection(hero.id);
      setObjects((prev) => applyVehicleRole([...prev, hero], hero.id, 'primary'));
      setSelectedId(hero.id);
      window.setTimeout(() => {
        viewportRef.current?.switchActiveVehicle(hero.id);
        viewportRef.current?.focusObject(hero.id);
      }, 120);
      showToast(`${formatActorDisplayName(hero)} ditambahkan sebagai Hero Utama!`);
    },
    [objects, terrain, showToast],
  );

  const handleResetBattleHeroRandom = useCallback(() => {
    setBattleHeroSelection('random');
    const rand = pickRandomEligibleActor(objects, 'character');
    if (rand) {
      setObjects((prev) => applyVehicleRole(prev, rand.id, 'primary'));
      setSelectedId(rand.id);
      window.setTimeout(() => {
        viewportRef.current?.switchActiveVehicle(rand.id);
        viewportRef.current?.focusObject(rand.id);
      }, 60);
      showToast(`Hero Utama Acak: ${formatActorDisplayName(rand)}`);
    } else {
      showToast('Hero Utama: Acak (Random)');
    }
  }, [objects, showToast]);

  const handleSpawnRivalRoblox = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.assetId === 'roblox_avatar');
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const existingPts = objects
      .filter((o) => o.visible && (o.assetId === 'roblox_avatar' || o.assetId === 'ninja_unit' || o.assetId === 'robot_unit' || o.assetId === 'citizen' || o.assetId === 'satria_bintang' || o.assetId === 'penjaga_lampion' || o.assetId === 'penjelajah_aurora' || o.assetId === 'siluman_rubah' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'))
      .map((o) => ({ x: o.position.x, z: o.position.z }));
    const spots = computeBattleSpawnPositions(hero ? hero.position : { x: 0, y: 0, z: 0 }, 1, arenaLimit, {
      palette: RIVAL_ROBLOX_COLORS,
      angleOffset: 0.55 + rivalRobloxCount * 1.9,
      existingPoints: existingPts,
    });
    const spot = spots[0] ?? { x: arenaLimit * 0.65, z: -arenaLimit * 0.55, color: RIVAL_ROBLOX_COLORS[rivalRobloxCount % RIVAL_ROBLOX_COLORS.length] };
    const y = sampleTerrainHeight(terrain, spot.x, spot.z);
    const created = createSceneObjectFromCatalog('roblox_avatar', { x: spot.x, y, z: spot.z });
    if (!created) return;
    const rival: SceneObject = {
      ...created,
      name: `Rival Roblox ${rivalRobloxCount + 1}`,
      color: spot.color,
      isMainVehicle: false,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => [...prev, rival]);
    showToast(`${rival.name} menyebar di area (${Math.round(spot.x)}, ${Math.round(spot.z)})!`);
  }, [objects, terrain, battleSettings.wideSpread, rivalRobloxCount, showToast]);

  const handleSpawnMonster = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.assetId === 'roblox_avatar');
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const existingPts = objects
      .filter((o) => o.visible && (o.assetId === 'roblox_avatar' || o.assetId === 'ninja_unit' || o.assetId === 'robot_unit' || o.assetId === 'citizen' || o.assetId === 'satria_bintang' || o.assetId === 'penjaga_lampion' || o.assetId === 'penjelajah_aurora' || o.assetId === 'siluman_rubah' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'))
      .map((o) => ({ x: o.position.x, z: o.position.z }));
    const spots = computeBattleSpawnPositions(hero ? hero.position : { x: 0, y: 0, z: 0 }, 1, arenaLimit, {
      palette: MONSTER_COLORS,
      angleOffset: 1.85 + monsterCountInScene * 2.1,
      minRadiusRatio: 0.42,
      maxRadiusRatio: 0.88,
      existingPoints: existingPts,
    });
    const spot = spots[0] ?? { x: -arenaLimit * 0.68, z: arenaLimit * 0.6, color: MONSTER_COLORS[monsterCountInScene % MONSTER_COLORS.length] };
    const y = sampleTerrainHeight(terrain, spot.x, spot.z);
    const created = createSceneObjectFromCatalog('monster_titan', { x: spot.x, y, z: spot.z });
    if (!created) return;
    const monster: SceneObject = {
      ...created,
      name: `Monster Raksasa ${monsterCountInScene + 1}`,
      color: spot.color,
      isMainVehicle: false,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => [...prev, monster]);
    showToast(`${monster.name} muncul di (${Math.round(spot.x)}, ${Math.round(spot.z)})!`);
  }, [objects, terrain, battleSettings.wideSpread, monsterCountInScene, showToast]);

  const handleSpawnGankMotor = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.assetId === 'roblox_avatar');
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const existingPts = objects
      .filter((o) => o.visible && (o.assetId === 'roblox_avatar' || o.assetId === 'ninja_unit' || o.assetId === 'robot_unit' || o.assetId === 'citizen' || o.assetId === 'satria_bintang' || o.assetId === 'penjaga_lampion' || o.assetId === 'penjelajah_aurora' || o.assetId === 'siluman_rubah' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'))
      .map((o) => ({ x: o.position.x, z: o.position.z }));
    const spots = computeBattleSpawnPositions(hero ? hero.position : { x: 0, y: 0, z: 0 }, 1, arenaLimit, {
      palette: GANK_MOTOR_COLORS,
      angleOffset: 3.1 + gankCountInScene * 1.7,
      minRadiusRatio: 0.36,
      maxRadiusRatio: 0.86,
      existingPoints: existingPts,
    });
    const spot = spots[0] ?? { x: arenaLimit * 0.72, z: arenaLimit * 0.52, color: GANK_MOTOR_COLORS[gankCountInScene % GANK_MOTOR_COLORS.length] };
    const y = sampleTerrainHeight(terrain, spot.x, spot.z);
    const created = createSceneObjectFromCatalog('gank_motor', { x: spot.x, y, z: spot.z });
    if (!created) return;
    const biker: SceneObject = {
      ...created,
      name: `Gank Motor ${gankCountInScene + 1}`,
      color: spot.color,
      isMainVehicle: false,
      isSecondaryVehicle: false,
    };
    setObjects((prev) => [...prev, biker]);
    showToast(`${biker.name} meluncur di (${Math.round(spot.x)}, ${Math.round(spot.z)})!`);
  }, [objects, terrain, battleSettings.wideSpread, gankCountInScene, showToast]);

  const buildArenaCoverObjects = useCallback(
    (
      anchor: { x: number; z: number },
      arenaLimit: number,
      seed: number,
      overrideTerrain?: TerrainState,
    ): SceneObject[] => {
      const targetTerrain = overrideTerrain ?? terrain;
      const specs = computeArenaCoverLayout(anchor, arenaLimit, seed);
      const props: SceneObject[] = [];
      specs.forEach((sp, i) => {
        const gy = sampleTerrainHeight(targetTerrain, sp.x, sp.z);
        const created = createSceneObjectFromCatalog(
          sp.kind === 'barrier' ? 'barrier' : 'crate',
          { x: sp.x, y: gy, z: sp.z },
        );
        if (!created) return;
        props.push({
          ...created,
          id: `bprop_${sp.kind}_${Date.now().toString(36)}_${i}`,
          name: sp.kind === 'barrier' ? `Cover ${i + 1}` : `Tong Peledak ${i + 1}`,
          rotationY: sp.rotationY,
          color: sp.kind === 'barrier' ? '#94a3b8' : '#dc2626',
          isBattleProp: true,
          isExplosiveBarrel: sp.kind === 'barrel',
          isArenaCover: sp.kind === 'barrier',
        });
      });
      return props;
    },
    [terrain],
  );

  const launchBattleSession = useCallback(
    (overrideCfg?: {
      zoneId?: BattleZoneId;
      battleMode?: BattleSettings['battleMode'];
      waveMode?: boolean;
      waveNumber?: number;
      autoDirector?: boolean;
      killCamSlowMo?: boolean;
      spawnCoverProps?: boolean;
      heroWeaponId?: string;
      heroSkin?: HeroSkinId;
      recordAspect?: '16:9' | '9:16';
      timeOfDay?: TimeOfDay;
      weatherEffect?: SceneThemeEffect;
    }) => {
      audioEngine.unlock();
      const prepared = prepareRandomMapAndActor('battle');
      const effTerrain = prepared.nextTerrain;
      const effObjects = prepared.nextObjects;
      const hero =
        (prepared.pickedActor && canBeBattleHero(prepared.pickedActor) ? prepared.pickedActor : null) ??
        effObjects.find((o) => o.isMainVehicle && canBeBattleHero(o)) ??
        effObjects.find((o) => canBeBattleHero(o));
      if (!hero) {
        showToast('Pilih kendaraan atau karakter (Roblox/Ninja) sebagai Utama terlebih dahulu.');
        return;
      }

      if (overrideCfg?.recordAspect) setRecordAspect(overrideCfg.recordAspect);
      if (overrideCfg?.timeOfDay) {
        const tod = overrideCfg.timeOfDay;
        setVisual((v) => ({ ...v, timeOfDay: tod, ...TIME_OF_DAY_PRESETS[tod] }));
      }
      if (overrideCfg?.weatherEffect) setThemeEffect(overrideCfg.weatherEffect);

      const effMode = overrideCfg?.battleMode ?? battleSettings.battleMode ?? 'ffa';
      const effWaveMode = overrideCfg?.waveMode ?? Boolean(battleSettings.waveMode);
      const effWaveNum = overrideCfg?.waveNumber ?? 1;
      const effSpawnCover = overrideCfg?.spawnCoverProps ?? battleSettings.spawnCoverProps !== false;
      const arenaLimit = computeBattleArenaLimit(effTerrain.size, battleSettings.wideSpread);
      const chosenZone = resolveBattleZone(
        overrideCfg?.zoneId ?? battleSettings.arenaZone ?? 'random',
        lastBattleZoneRef.current,
      );
      lastBattleZoneRef.current = chosenZone.id;
      const zoneSeed = Date.now() * 0.001 + Math.random() * 17;
      const zoneAnchor = computeBattleZoneAnchor(chosenZone.id, arenaLimit, zoneSeed);
      const heroGy = sampleTerrainHeight(effTerrain, zoneAnchor.x, zoneAnchor.z);
      const heroNextPos = { x: zoneAnchor.x, y: heroGy, z: zoneAnchor.z };
      const takenPts: Array<{ x: number; z: number }> = [{ x: zoneAnchor.x, z: zoneAnchor.z }];

      // Remove previous battle cover/props & temporary boss/ally spawns for clean reset
      const keptObjects = effObjects.filter(
        (o) =>
          !o.isBattleProp &&
          !o.isBoss &&
          !(o.battleTeam === 'hero' && o.id !== hero.id),
      );
      const existingRivals = keptObjects.filter(
        (o) => isHeroCharacter(o) && o.id !== hero.id && o.visible,
      );
      const existingMonsters = keptObjects.filter((o) => o.assetId === 'monster_titan' && o.visible);
      const existingGanks = keptObjects.filter((o) => o.assetId === 'gank_motor' && o.visible);

      const effSkinId = overrideCfg?.heroSkin ?? battleSettings.heroSkin ?? pickHeroSkin(zoneSeed, lastHeroSkinRef.current).id;
      const chosenSkin = HERO_SKIN_PRESETS.find((s) => s.id === effSkinId) ?? HERO_SKIN_PRESETS[0];
      lastHeroSkinRef.current = chosenSkin.id;

      const waveCfg = effWaveMode && effMode !== 'chase' ? computeWaveConfig(effWaveNum) : null;
      const desiredRivals = waveCfg
        ? waveCfg.rivals
        : effMode === 'boss' || effMode === 'chase'
          ? 0
          : effMode === 'team'
            ? 2
            : battleSettings.targetRoblox
              ? battleSettings.rivalCount
              : 0;
      const desiredMonsters = waveCfg
        ? waveCfg.monsters
        : effMode === 'boss' || effMode === 'chase'
          ? 0
          : battleSettings.targetMonsters
            ? battleSettings.monsterCount
            : 0;
      const desiredGanks = waveCfg
        ? waveCfg.ganks
        : effMode === 'boss'
          ? 1
          : effMode === 'chase'
            ? 3
            : battleSettings.targetGanks
              ? battleSettings.gankCount
              : 0;
      const spawnBossNow = Boolean(effMode === 'boss' || effMode === 'chase' || waveCfg?.spawnBoss);

      const updatesById = new Map<string, Partial<SceneObject>>();
      updatesById.set(hero.id, {
        position: heroNextPos,
        battleTeam: 'hero',
        color: chosenSkin.color,
        ...(overrideCfg?.heroWeaponId ? { weaponOverride: overrideCfg.heroWeaponId } : {}),
      });

      const toRelocate = [...existingRivals, ...existingMonsters, ...existingGanks];
      if (toRelocate.length > 0) {
        const respreadSpots = computeBattleSpawnPositions(heroNextPos, toRelocate.length, arenaLimit, {
          existingPoints: takenPts,
          minRadiusRatio: 0.36,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          angleOffset: Math.random() * Math.PI * 2,
        });
        toRelocate.forEach((o, i) => {
          const sp = respreadSpots[i];
          if (sp) {
            updatesById.set(o.id, {
              position: { x: sp.x, y: sampleTerrainHeight(effTerrain, sp.x, sp.z), z: sp.z },
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }

      const spawned: SceneObject[] = [];
      const rivalNeeded = Math.max(0, desiredRivals - existingRivals.length);
      const monsterNeeded = Math.max(0, desiredMonsters - existingMonsters.length);
      const gankNeeded = Math.max(0, desiredGanks - existingGanks.length);

      // In Team War mode, spawn 2 loyal Roblox allies (no friendly fire!)
      if (effMode === 'team') {
        const allySpots = computeBattleSpawnPositions(heroNextPos, 2, arenaLimit, {
          palette: ALLY_ROBLOX_COLORS,
          centerOverride: zoneAnchor,
          minRadiusRatio: 0.14,
          maxRadiusRatio: 0.26,
          minSeparation: 10,
          angleOffset: 0.8 + Math.random() * Math.PI,
          existingPoints: takenPts,
        });
        allySpots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(effTerrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('roblox_avatar', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Ally ${idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'hero',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }

      if (rivalNeeded > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, rivalNeeded, arenaLimit, {
          palette: RIVAL_ROBLOX_COLORS,
          minRadiusRatio: 0.36,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          angleOffset: 0.4 + Math.random() * Math.PI * 2,
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(effTerrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('roblox_avatar', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Rival Roblox ${existingRivals.length + idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }
      if (monsterNeeded > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, monsterNeeded, arenaLimit, {
          palette: MONSTER_COLORS,
          angleOffset: 1.75 + Math.random() * Math.PI * 2,
          minRadiusRatio: 0.42,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(28, arenaLimit * 0.32),
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(effTerrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('monster_titan', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Monster Raksasa ${existingMonsters.length + idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }
      if (gankNeeded > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, gankNeeded, arenaLimit, {
          palette: GANK_MOTOR_COLORS,
          angleOffset: 3.1 + Math.random() * Math.PI * 2,
          minRadiusRatio: 0.38,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(effTerrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog('gank_motor', { x: sp.x, y: gy, z: sp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `Gank Motor ${existingGanks.length + idx + 1}`,
              color: sp.color,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      }

      if (spawnBossNow) {
        const bSpots = computeBattleSpawnPositions(heroNextPos, 1, arenaLimit, {
          centerOverride: zoneAnchor,
          minRadiusRatio: 0.28,
          maxRadiusRatio: 0.45,
          minSeparation: 20,
          angleOffset: Math.random() * Math.PI * 2,
          existingPoints: takenPts,
        });
        const bSp = bSpots[0];
        if (bSp) {
          const gy = sampleTerrainHeight(effTerrain, bSp.x, bSp.z);
          const created = createSceneObjectFromCatalog('monster_titan', { x: bSp.x, y: gy, z: bSp.z });
          if (created) {
            spawned.push({
              ...created,
              name: `BOSS TITAN`,
              color: '#991b1b',
              scale: waveCfg?.bossScale ?? BATTLE_BOSS_SCALE,
              isMainVehicle: false,
              isSecondaryVehicle: false,
              battleTeam: 'enemy',
              isBoss: true,
            });
            takenPts.push({ x: bSp.x, z: bSp.z });
          }
        }
      }

      if (effSpawnCover) {
        spawned.push(...buildArenaCoverObjects(zoneAnchor, arenaLimit, zoneSeed, effTerrain));
      }

      setObjects([
        ...keptObjects.map((o) => (updatesById.has(o.id) ? { ...o, ...updatesById.get(o.id)! } : o)),
        ...spawned,
      ]);
      deactivateAllModesExcept('battle');
      setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false, autoTraffic: false }));
      setBattleSettings((b) => ({
        ...b,
        active: true,
        battleMode: effMode,
        waveMode: effWaveMode,
        waveNumber: effWaveNum,
        autoDirector: overrideCfg?.autoDirector ?? b.autoDirector,
        killCamSlowMo: overrideCfg?.killCamSlowMo ?? b.killCamSlowMo,
        spawnCoverProps: effSpawnCover,
        airDrops: b.airDrops !== false,
        airstrikeMode: b.airstrikeMode !== false,
        ragdollKo: b.ragdollKo !== false,
        openingHook: b.openingHook !== false,
        heroSkin: chosenSkin.id,
        sniperMode: overrideCfg?.heroWeaponId ? overrideCfg.heroWeaponId === 'sniper_rail' : b.sniperMode,
        cameraPreset: overrideCfg?.heroWeaponId === 'sniper_rail' ? 'sniper' : b.cameraPreset,
        activeZoneId: chosenZone.id,
        activeZoneLabel: chosenZone.label,
        zoneVersion: (b.zoneVersion ?? 0) + 1,
      }));
      viewportRef.current?.switchActiveVehicle(hero.id);
      setMode('play');
    },
    [audioEngine, prepareRandomMapAndActor, battleSettings, buildArenaCoverObjects, showToast],
  );
  launchBattleSessionRef.current = launchBattleSession;

  const handleStartBattle = useCallback(() => {
    launchBattleSession();
  }, [launchBattleSession]);

  const clearBattleAutoRecTimers = useCallback(() => {
    if (battleAutoRecTimerRef.current !== null) {
      window.clearTimeout(battleAutoRecTimerRef.current);
      battleAutoRecTimerRef.current = null;
    }
    if (battleRecTickRef.current !== null) {
      window.clearInterval(battleRecTickRef.current);
      battleRecTickRef.current = null;
    }
    battleLoopActiveRef.current = false;
    setAutoRecStatus({ active: false, remainingSec: 0, clipNum: 0, looping: false });
  }, []);

  const launchTimedBattleShort = useCallback(
    (looping: boolean, durationSec: number, res: RecordResolution, aspectOverride?: '9:16' | '16:9') => {
      const targetAspect: '9:16' | '16:9' =
        aspectOverride ?? (battleRecordAspectRef.current === '16:9' ? '16:9' : '9:16');
      const isLandscape = targetAspect === '16:9';
      const safeDur = clampRecordDurationSec(durationSec, targetAspect);
      const nextClipNum = battleClipSeqRef.current + 1;
      battleClipSeqRef.current = nextClipNum;
      battleLoopActiveRef.current = looping;
      if (battleAutoRecTimerRef.current !== null) {
        window.clearTimeout(battleAutoRecTimerRef.current);
        battleAutoRecTimerRef.current = null;
      }
      if (battleRecTickRef.current !== null) {
        window.clearInterval(battleRecTickRef.current);
        battleRecTickRef.current = null;
      }

      const preset = buildOneClickShortConfig(
        Date.now() * 0.001 + Math.random() * 100,
        lastBattleZoneRef.current,
        lastHeroSkinRef.current,
      );
      const prefix = isLandscape ? 'yt-long' : 'short';
      const clipName = `${prefix}-${nextClipNum}-${preset.battleMode}-${preset.zone.id}-${safeDur}s-${res}`;
      launchBattleSessionRef.current?.({
        zoneId: preset.zone.id,
        battleMode: preset.battleMode,
        waveMode: preset.battleMode !== 'chase',
        waveNumber: 1,
        autoDirector: true,
        killCamSlowMo: true,
        spawnCoverProps: true,
        heroWeaponId: preset.heroWeaponId,
        heroSkin: preset.heroSkin.id,
        recordAspect: targetAspect,
        timeOfDay: preset.timeOfDay,
        weatherEffect: preset.weatherEffect,
      });

      // Start recording right after the camera switches to the hero so the Opening Hook blast is captured!
      battleAutoRecTimerRef.current = window.setTimeout(() => {
        battleAutoRecTimerRef.current = null;
        ensureMusicPlayingForRecording();
        const ok =
          viewportRef.current?.startVideoRecording(
            targetAspect,
            res,
            clipName,
            battleRecordFormatRef.current,
          ) ?? false;
        if (!ok) {
          clearBattleAutoRecTimers();
          return;
        }
        setIsRecordingVideo(true);
        isRecordingRef.current = true;
        setToastMsg(null);
        battleRecEndAtRef.current = Date.now() + safeDur * 1000;
        setAutoRecStatus({ active: true, remainingSec: safeDur, clipNum: nextClipNum, looping });

        battleRecTickRef.current = window.setInterval(() => {
          const left = Math.max(0, Math.ceil((battleRecEndAtRef.current - Date.now()) / 1000));
          setAutoRecStatus((prev) => ({ ...prev, remainingSec: left }));
        }, 250);

        battleAutoRecTimerRef.current = window.setTimeout(() => {
          if (battleRecTickRef.current !== null) {
            window.clearInterval(battleRecTickRef.current);
            battleRecTickRef.current = null;
          }
          viewportRef.current?.stopVideoRecording();
          setIsRecordingVideo(false);
          isRecordingRef.current = false;

          if (battleLoopActiveRef.current) {
            battleAutoRecTimerRef.current = window.setTimeout(() => {
              if (battleLoopActiveRef.current) {
                launchTimedBattleShort(true, safeDur, res, targetAspect);
              }
            }, 750);
          } else {
            setAutoRecStatus({ active: false, remainingSec: 0, clipNum: 0, looping: false });
            showToastRef.current(
              `Rekaman ${isLandscape ? 'Landscape 16:9 ' : ''}${safeDur} dtk selesai! Cek daftar klip video untuk unduh.`,
            );
          }
        }, safeDur * 1000);
      }, 240);
    },
    [clearBattleAutoRecTimers],
  );

  const handleOneClickShort = useCallback(() => {
    audioEngine.unlock();
    clearBattleAutoRecTimers();
    battleClipSeqRef.current = 0;
    const activeAspect: '9:16' | '16:9' = battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';
    const dur = clampRecordDurationSec(battleSettings.recordDurationSec, activeAspect);
    launchTimedBattleShort(Boolean(battleSettings.recordLoop), dur, recordResolution, activeAspect);
  }, [audioEngine, battleSettings.recordAspect, battleSettings.recordDurationSec, battleSettings.recordLoop, clearBattleAutoRecTimers, launchTimedBattleShort, recordResolution]);

  const handleAirDropPickup = useCallback(() => {
    setObjects((prev) =>
      prev.map((o) => {
        if (!o.isMainVehicle || !canBeBattleHero(o)) return o;
        const pool = HERO_SHORT_WEAPONS.filter((w) => w !== o.weaponOverride);
        const nextWeapon = pool[Math.floor(Math.random() * pool.length)] ?? HERO_SHORT_WEAPONS[0];
        return { ...o, weaponOverride: nextWeapon };
      }),
    );
  }, []);

  const handleStopBatchBattleShorts = useCallback(() => {
    if (battleBatchTimerRef.current !== null) {
      window.clearTimeout(battleBatchTimerRef.current);
      battleBatchTimerRef.current = null;
    }
    clearBattleAutoRecTimers();
    battleBatchQueueRef.current = [];
    viewportRef.current?.stopVideoRecording();
    setIsRecordingVideo(false);
    isRecordingRef.current = false;
    setBattleBatchStatus({ running: false, index: 0, total: 0 });
  }, [clearBattleAutoRecTimers]);

  const runNextBattleBatchItem = useCallback(
    (items: BattleBatchShortItem[], idx: number, aspect: '9:16' | '16:9' = '9:16') => {
      if (idx >= items.length) {
        handleStopBatchBattleShorts();
        showToastRef.current(
          aspect === '16:9'
            ? 'Batch 5× Video Panjang 16:9 selesai! Buka daftar klip video untuk unduh.'
            : 'Batch 5× Short selesai! Buka daftar klip video untuk unduh.',
        );
        return;
      }
      const item = items[idx];
      const cfg = item.config;
      const dur = clampRecordDurationSec(item.durationSec, aspect);
      setBattleBatchStatus({ running: true, index: idx + 1, total: items.length });
      launchBattleSessionRef.current?.({
        zoneId: cfg.zone.id,
        battleMode: cfg.battleMode,
        waveMode: cfg.battleMode !== 'chase',
        waveNumber: 1,
        autoDirector: true,
        killCamSlowMo: true,
        spawnCoverProps: true,
        heroWeaponId: cfg.heroWeaponId,
        heroSkin: cfg.heroSkin.id,
        recordAspect: aspect,
        timeOfDay: cfg.timeOfDay,
        weatherEffect: cfg.weatherEffect,
      });
      battleBatchTimerRef.current = window.setTimeout(() => {
        ensureMusicPlayingForRecording();
        const ok =
          viewportRef.current?.startVideoRecording(
            aspect,
            recordResolution,
            `${item.filename}-${dur}s-${recordResolution}`,
            battleRecordFormatRef.current,
          ) ?? false;
        if (ok) {
          setIsRecordingVideo(true);
          isRecordingRef.current = true;
          battleRecEndAtRef.current = Date.now() + dur * 1000;
          setAutoRecStatus({ active: true, remainingSec: dur, clipNum: idx + 1, looping: true });
          if (battleRecTickRef.current !== null) window.clearInterval(battleRecTickRef.current);
          battleRecTickRef.current = window.setInterval(() => {
            const left = Math.max(0, Math.ceil((battleRecEndAtRef.current - Date.now()) / 1000));
            setAutoRecStatus((prev) => ({ ...prev, remainingSec: left }));
          }, 250);
        }
        battleBatchTimerRef.current = window.setTimeout(() => {
          if (battleRecTickRef.current !== null) {
            window.clearInterval(battleRecTickRef.current);
            battleRecTickRef.current = null;
          }
          viewportRef.current?.stopVideoRecording();
          setIsRecordingVideo(false);
          isRecordingRef.current = false;
          battleBatchTimerRef.current = window.setTimeout(() => {
            runNextBattleBatchItem(items, idx + 1, aspect);
          }, 700);
        }, dur * 1000);
      }, 280);
    },
    [handleStopBatchBattleShorts, recordResolution],
  );

  const handleStartBatchBattleShorts = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle && canBeBattleHero(o));
    if (!hero) {
      showToast('Pilih kendaraan atau karakter (Roblox/Ninja) sebagai Utama terlebih dahulu.');
      return;
    }
    audioEngine.unlock();
    handleStopBatchBattleShorts();
    const activeAspect: '9:16' | '16:9' = battleSettings.recordAspect === '16:9' ? '16:9' : '9:16';
    const dur = clampRecordDurationSec(battleSettings.recordDurationSec, activeAspect);
    const items = buildBattleBatchShortQueue(
      5,
      Date.now() * 0.001 + Math.random() * 100,
      lastBattleZoneRef.current,
      dur,
      activeAspect,
    );
    battleBatchQueueRef.current = items;
    runNextBattleBatchItem(items, 0, activeAspect);
  }, [objects, audioEngine, battleSettings.recordAspect, battleSettings.recordDurationSec, handleStopBatchBattleShorts, runNextBattleBatchItem, showToast]);

  const handleWaveCleared = useCallback(
    (finishedWave: number) => {
      const nextWave = finishedWave + 1;
      const hero = objects.find((o) => o.isMainVehicle && canBeBattleHero(o));
      if (!hero) return;
      const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
      const waveCfg = computeWaveConfig(nextWave);
      const heroPos = hero.position;
      const takenPts: Array<{ x: number; z: number }> = [{ x: heroPos.x, z: heroPos.z }];
      const waveSpawns: SceneObject[] = [];

      const spawnBatch = (assetId: string, count: number, palette: readonly string[], prefix: string, boss = false) => {
        if (count <= 0) return;
        const spots = computeBattleSpawnPositions(heroPos, count, arenaLimit, {
          palette,
          minRadiusRatio: 0.3,
          maxRadiusRatio: 0.88,
          minSeparation: 20,
          angleOffset: Math.random() * Math.PI * 2,
          existingPoints: takenPts,
        });
        spots.forEach((sp, idx) => {
          const gy = sampleTerrainHeight(terrain, sp.x, sp.z);
          const created = createSceneObjectFromCatalog(assetId, { x: sp.x, y: gy, z: sp.z });
          if (created) {
            waveSpawns.push({
              ...created,
              id: `wv_${nextWave}_${assetId}_${Date.now().toString(36)}_${idx}`,
              name: boss ? `BOSS W${nextWave}` : `${prefix} W${nextWave}-${idx + 1}`,
              color: boss ? '#991b1b' : sp.color,
              scale: boss ? waveCfg.bossScale : created.scale,
              battleTeam: 'enemy',
              isBoss: boss,
              isMainVehicle: false,
              isSecondaryVehicle: false,
            });
            takenPts.push({ x: sp.x, z: sp.z });
          }
        });
      };

      spawnBatch('roblox_avatar', waveCfg.rivals, RIVAL_ROBLOX_COLORS, 'Rival');
      spawnBatch('gank_motor', waveCfg.ganks, GANK_MOTOR_COLORS, 'Gank');
      spawnBatch('monster_titan', waveCfg.monsters, MONSTER_COLORS, 'Monster');
      if (waveCfg.spawnBoss) spawnBatch('monster_titan', 1, ['#991b1b'], 'Boss', true);

      setObjects((prev) => [
        ...prev.filter((o) => o.id === hero.id || o.battleTeam === 'hero' || (!o.isBoss && o.assetId !== 'roblox_avatar' && o.assetId !== 'gank_motor' && o.assetId !== 'monster_titan')),
        ...waveSpawns,
      ]);
      setBattleSettings((b) => ({ ...b, waveNumber: nextWave }));
    },
    [objects, terrain, battleSettings.wideSpread],
  );

  const handleBossSummonMinions = useCallback(
    (bossPos: { x: number; y: number; z: number }) => {
      const spawns: SceneObject[] = [];
      const offsets = [
        { dx: -7.5, dz: 6.5, assetId: 'monster_titan', name: 'Monster Mini', color: '#ea580c', scale: 0.58 },
        { dx: 7.5, dz: -5.5, assetId: 'gank_motor', name: 'Pasukan Gank Mini', color: '#ef4444', scale: 0.88 },
      ];
      offsets.forEach((cfg, idx) => {
        const x = bossPos.x + cfg.dx;
        const z = bossPos.z + cfg.dz;
        const y = sampleTerrainHeight(terrain, x, z);
        const created = createSceneObjectFromCatalog(cfg.assetId, { x, y, z });
        if (!created) return;
        spawns.push({
          ...created,
          name: `${cfg.name} ${idx + 1}`,
          color: cfg.color,
          scale: cfg.scale,
          battleTeam: 'enemy',
          isMainVehicle: false,
          isSecondaryVehicle: false,
        });
      });
      if (spawns.length > 0) {
        setObjects((prev) => [...prev, ...spawns]);
        showToast('BOSS SKILL! Monster memanggil 2 pasukan mini!');
      }
    },
    [terrain, showToast],
  );

  const handleStartObstacleChallenge = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    if (!hero) {
      showToast('Tambahkan atau pilih kendaraan/karakter Utama terlebih dahulu.');
      return;
    }
    const arenaLimit = computeBattleArenaLimit(terrain.size, true);
    const specs = buildObstacleChallengeLayout(
      { x: hero.position.x, z: hero.position.z },
      hero.rotationY ?? 0,
      arenaLimit,
    );
    const spawned: SceneObject[] = [];
    for (const s of specs) {
      const y = sampleTerrainHeight(terrain, s.x, s.z);
      const created = createSceneObjectFromCatalog(s.assetId, { x: s.x, y, z: s.z });
      if (!created) continue;
      spawned.push({
        ...created,
        name: s.name,
        color: s.color,
        scale: s.scale,
        rotationY: s.rotationY,
        isBattleProp: true,
        isExplosiveBarrel: s.isExplosiveBarrel,
      });
    }
    setObjects((prev) => [...prev.filter((o) => !o.isBattleProp), ...spawned]);
    showToast(`${spawned.length} rintangan disusun di depan ${hero.name}! Gas pol!`);
  }, [objects, terrain, showToast]);

  const handleStartPoliceChase = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    if (!hero) {
      showToast('Pilih mobil atau karakter Utama untuk dikejar polisi!');
      return;
    }
    const arenaLimit = computeBattleArenaLimit(terrain.size, true);
    const specs = buildPoliceChasePositions(
      { x: hero.position.x, z: hero.position.z },
      hero.rotationY ?? 0,
      arenaLimit,
      4,
    );
    const cops: SceneObject[] = [];
    for (const s of specs) {
      const y = sampleTerrainHeight(terrain, s.x, s.z);
      const created = createSceneObjectFromCatalog('police_car', { x: s.x, y, z: s.z });
      if (!created) continue;
      cops.push({
        ...created,
        name: s.name,
        color: s.color,
        rotationY: s.rotationY,
        battleTeam: 'enemy',
        isMainVehicle: false,
        isSecondaryVehicle: false,
      });
    }
    setObjects((prev) => [
      ...prev.filter((o) => !o.name.startsWith('Polisi Kejar ')),
      ...cops,
    ]);
    setBattleSettings((b) => ({
      ...b,
      active: true,
      battleMode: 'chase',
      autoDirector: true,
      mutualFire: true,
    }));
    showToast(`Police Chase aktif! ${cops.length} mobil polisi mengejar ${hero.name}!`);
  }, [objects, terrain, showToast]);

  const handleStartEliminationRace = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    const originPos = hero ? { x: hero.position.x, z: hero.position.z } : { x: 0, z: 0 };
    const headingYaw = hero?.rotationY ?? 0;
    const arenaLimit = computeBattleArenaLimit(terrain.size, true);
    const { racers, props } = buildEliminationRaceLayout(originPos, headingYaw, arenaLimit);

    const spawnedRacers: SceneObject[] = [];
    for (let i = 0; i < racers.length; i++) {
      const s = racers[i];
      const y = sampleTerrainHeight(terrain, s.x, s.z);
      const created = createSceneObjectFromCatalog(s.assetId, { x: s.x, y, z: s.z });
      if (!created) continue;
      const raceWps = computeEliminationRaceWaypoints(s.x, s.z, headingYaw, arenaLimit).map((wp) => ({
        x: wp.x,
        y: sampleTerrainHeight(terrain, wp.x, wp.z),
        z: wp.z,
      }));
      spawnedRacers.push({
        ...created,
        name: s.name,
        color: s.color,
        scale: s.scale,
        rotationY: s.rotationY,
        waypoints: raceWps,
        isMainVehicle: i === 0,
        isSecondaryVehicle: false,
        battleTeam: undefined,
      });
    }
    const spawnedProps: SceneObject[] = [];
    for (const s of props) {
      const y = sampleTerrainHeight(terrain, s.x, s.z);
      const created = createSceneObjectFromCatalog(s.assetId, { x: s.x, y, z: s.z });
      if (!created) continue;
      spawnedProps.push({
        ...created,
        name: s.name,
        color: s.color,
        scale: s.scale,
        rotationY: s.rotationY,
        isBattleProp: true,
      });
    }

    setObjects((prev) => [
      ...prev
        .filter((o) => !o.isBattleProp && !o.name.startsWith('Pembalap '))
        .map((o) => (o.isMainVehicle ? { ...o, isMainVehicle: false } : o)),
      ...spawnedProps,
      ...spawnedRacers,
    ]);
    deactivateAllModesExcept('play_auto_run');
    setRunSettings((r) => ({ ...r, active: true, loop: true, autoTraffic: true, paused: false }));
    setElimRace({
      active: spawnedRacers.length > 1,
      racerIds: spawnedRacers.map((r) => r.id),
      headingYaw,
      secLeft: 10,
    });
    setMode('play');
    showToast(`Elimination Race dimulai! ${spawnedRacers.length} pembalap — tiap 10 detik posisi terakhir gugur!`);
  }, [objects, terrain, showToast]);

  useEffect(() => {
    if (!elimRace.active) return;
    const timer = window.setInterval(() => {
      const cur = elimRaceRef.current;
      if (!cur.active) return;
      if (cur.secLeft > 1) {
        setElimRace((prev) => (prev.active ? { ...prev, secLeft: prev.secLeft - 1 } : prev));
        return;
      }
      const liveSnapshot = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
      const alive = cur.racerIds
        .map((id) => liveSnapshot.find((o) => o.id === id))
        .filter((o): o is SceneObject => Boolean(o));
      const loserPick = pickEliminationLastPlace(
        alive.map((o) => ({ id: o.id, x: o.position.x, z: o.position.z })),
        cur.headingYaw,
      );
      if (!loserPick) {
        const winnerName = alive[0]?.name ?? 'Juara';
        showToast(`JUARA ELIMINATION RACE: ${winnerName}!`);
        setElimRace({ active: false, racerIds: [], headingYaw: cur.headingYaw, secLeft: 0 });
        return;
      }
      const loserObj = alive.find((o) => o.id === loserPick.id);
      const remaining = alive.filter((o) => o.id !== loserPick.id);
      setObjects((prev) => prev.filter((o) => o.id !== loserPick.id));
      if (remaining.length <= 1) {
        const winnerName = remaining[0]?.name ?? 'Juara';
        showToast(`ELIMINASI! ${loserObj?.name ?? 'Pembalap'} gugur! JUARA: ${winnerName}!`);
        setElimRace({ active: false, racerIds: [], headingYaw: cur.headingYaw, secLeft: 0 });
      } else {
        showToast(`ELIMINASI! ${loserObj?.name ?? 'Pembalap'} gugur! Tersisa ${remaining.length} pembalap!`);
        setElimRace({
          active: true,
          racerIds: remaining.map((o) => o.id),
          headingYaw: cur.headingYaw,
          secLeft: 10,
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elimRace.active, showToast]);

  const handleHighlightEvent = useCallback(
    (kind: HighlightEventKind, title: string, detail: string, timeSec: number) => {
      highlightSeqRef.current += 1;
      const ev = createHighlightEvent(
        `hl_${highlightSeqRef.current}`,
        kind,
        timeSec,
        title,
        detail,
      );
      setHighlightEvents((prev) => [...prev.slice(-59), ev]);
    },
    [],
  );

  const handleStartConvoyEscape = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    if (!hero) {
      showToast('Tambahkan atau pilih truk/kendaraan Utama untuk memimpin konvoi!');
      return;
    }
    const arenaLimit = computeBattleArenaLimit(terrain.size, true);
    const { escorts, pursuers, props } = buildConvoyEscapeLayout(
      { x: hero.position.x, z: hero.position.z },
      hero.rotationY ?? 0,
      arenaLimit,
    );
    const toSceneObjs = (
      specs: typeof escorts,
      team?: 'hero' | 'enemy',
      isProp = false,
    ): SceneObject[] => {
      const list: SceneObject[] = [];
      for (const s of specs) {
        const y = sampleTerrainHeight(terrain, s.x, s.z);
        const created = createSceneObjectFromCatalog(s.assetId, { x: s.x, y, z: s.z });
        if (!created) continue;
        list.push({
          ...created,
          name: s.name,
          color: s.color,
          scale: s.scale,
          rotationY: s.rotationY,
          battleTeam: team,
          isBattleProp: isProp,
          isBoss: s.assetId === 'monster_titan',
          isMainVehicle: false,
          isSecondaryVehicle: false,
        });
      }
      return list;
    };
    const spawnedEscorts = toSceneObjs(escorts, 'hero');
    const spawnedPursuers = toSceneObjs(pursuers, 'enemy');
    const spawnedProps = toSceneObjs(props, undefined, true);
    setObjects((prev) => [
      ...prev.filter(
        (o) =>
          !o.isBattleProp &&
          !o.name.startsWith('Kawal Konvoi ') &&
          !o.name.startsWith('Gank Pengejar ') &&
          o.name !== 'Boss Pengejar Konvoi',
      ),
      ...spawnedProps,
      ...spawnedEscorts,
      ...spawnedPursuers,
    ]);
    deactivateAllModesExcept('battle');
    setBattleSettings((b) => ({
      ...b,
      active: true,
      battleMode: 'chase',
      autoDirector: true,
      mutualFire: true,
    }));
    setMode('play');
    showToast(`Convoy Escape dimulai! 2 kawalan melindungi ${hero.name} dari Boss & Gank Motor!`);
  }, [objects, terrain, showToast]);

  const handleStartMeleeDuel = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle);
    const anchor = hero ? { x: hero.position.x, z: hero.position.z } : { x: 0, z: 0 };
    const yaw = hero?.rotationY ?? 0;
    const arenaLimit = computeBattleArenaLimit(terrain.size, true);
    const { ninja, roblox, props } = buildMeleeDuelLayout(anchor, yaw, arenaLimit);

    const nCreated = createSceneObjectFromCatalog(ninja.assetId, {
      x: ninja.x,
      y: sampleTerrainHeight(terrain, ninja.x, ninja.z),
      z: ninja.z,
    });
    const rCreated = createSceneObjectFromCatalog(roblox.assetId, {
      x: roblox.x,
      y: sampleTerrainHeight(terrain, roblox.x, roblox.z),
      z: roblox.z,
    });
    const propObjs: SceneObject[] = [];
    for (const s of props) {
      const created = createSceneObjectFromCatalog(s.assetId, {
        x: s.x,
        y: sampleTerrainHeight(terrain, s.x, s.z),
        z: s.z,
      });
      if (!created) continue;
      propObjs.push({
        ...created,
        name: s.name,
        color: s.color,
        scale: s.scale,
        rotationY: s.rotationY,
        isBattleProp: true,
      });
    }
    if (!nCreated || !rCreated) return;
    const ninjaObj: SceneObject = {
      ...nCreated,
      name: ninja.name,
      color: ninja.color,
      scale: ninja.scale,
      rotationY: ninja.rotationY,
      isMainVehicle: true,
      battleTeam: 'hero',
    };
    const robloxObj: SceneObject = {
      ...rCreated,
      name: roblox.name,
      color: roblox.color,
      scale: roblox.scale,
      rotationY: roblox.rotationY,
      isMainVehicle: false,
      battleTeam: 'enemy',
    };
    setObjects((prev) => [
      ...prev
        .filter((o) => !o.isBattleProp && o.name !== 'Ninja Katana' && o.name !== 'Roblox Juara')
        .map((o) => (o.isMainVehicle ? { ...o, isMainVehicle: false } : o)),
      ...propObjs,
      ninjaObj,
      robloxObj,
    ]);
    deactivateAllModesExcept('battle');
    setBattleSettings((b) => ({
      ...b,
      active: true,
      battleMode: 'ffa',
      autoDirector: true,
      mutualFire: true,
      killCamSlowMo: true,
    }));
    setMode('play');
    showToast('MELEE DUEL: Ninja Katana vs Roblox Juara — Parry & Slow-Mo aktif!');
  }, [objects, terrain, showToast]);

  const handleShuffleBattleZone = useCallback(
    (zoneOverride?: BattleZoneId) => {
      const hero = objects.find((o) => o.isMainVehicle && canBeBattleHero(o));
      if (!hero) {
        showToast('Pilih kendaraan atau karakter (Roblox/Ninja) sebagai Utama terlebih dahulu.');
        return;
      }
      const req = zoneOverride ?? battleSettings.arenaZone ?? 'random';
      const chosenZone = resolveBattleZone(req, lastBattleZoneRef.current);
      lastBattleZoneRef.current = chosenZone.id;
      const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
      const seed = Date.now() * 0.0013 + Math.random() * 9;
      const zoneAnchor = computeBattleZoneAnchor(chosenZone.id, arenaLimit, seed);
      const heroNextPos = { x: zoneAnchor.x, y: sampleTerrainHeight(terrain, zoneAnchor.x, zoneAnchor.z), z: zoneAnchor.z };
      const updatesById = new Map<string, { x: number; y: number; z: number }>();
      updatesById.set(hero.id, heroNextPos);

      const baseObjects = objects.filter((o) => !o.isBattleProp);
      const others = baseObjects.filter(
        (o) =>
          o.visible &&
          o.id !== hero.id &&
          (o.assetId === 'roblox_avatar' || o.assetId === 'ninja_unit' || o.assetId === 'robot_unit' || o.assetId === 'citizen' || o.assetId === 'satria_bintang' || o.assetId === 'penjaga_lampion' || o.assetId === 'penjelajah_aurora' || o.assetId === 'siluman_rubah' || o.assetId === 'monster_titan' || o.assetId === 'gank_motor'),
      );
      if (others.length > 0) {
        const spots = computeBattleSpawnPositions(heroNextPos, others.length, arenaLimit, {
          minRadiusRatio: 0.36,
          maxRadiusRatio: 0.92,
          minSeparation: Math.max(24, arenaLimit * 0.28),
          angleOffset: Math.random() * Math.PI * 2,
          existingPoints: [{ x: zoneAnchor.x, z: zoneAnchor.z }],
        });
        others.forEach((o, i) => {
          const sp = spots[i];
          if (sp) {
            updatesById.set(o.id, { x: sp.x, y: sampleTerrainHeight(terrain, sp.x, sp.z), z: sp.z });
          }
        });
      }
      const freshProps = battleSettings.spawnCoverProps !== false
        ? buildArenaCoverObjects(zoneAnchor, arenaLimit, seed)
        : [];
      setObjects([
        ...baseObjects.map((o) => (updatesById.has(o.id) ? { ...o, position: updatesById.get(o.id)! } : o)),
        ...freshProps,
      ]);
      setBattleSettings((b) => ({
        ...b,
        arenaZone: zoneOverride ? zoneOverride : b.arenaZone,
        activeZoneId: chosenZone.id,
        activeZoneLabel: chosenZone.label,
        zoneVersion: (b.zoneVersion ?? 0) + 1,
      }));
    },
    [objects, battleSettings.arenaZone, battleSettings.wideSpread, battleSettings.spawnCoverProps, terrain, buildArenaCoverObjects, showToast],
  );

  const handleStopBattle = useCallback(() => {
    clearBattleAutoRecTimers();
    if (battleBatchTimerRef.current !== null) {
      handleStopBatchBattleShorts();
    } else if (isRecordingRef.current) {
      viewportRef.current?.stopVideoRecording();
      setIsRecordingVideo(false);
      isRecordingRef.current = false;
    }
    setBattleSettings((b) => ({ ...b, active: false }));
    setBattleHud(null);
    setHeroHitMarker(null);
    setObjects((prev) => prev.filter((o) => !o.isBattleProp && !o.isBoss));
  }, [clearBattleAutoRecTimers, handleStopBatchBattleShorts]);

  const handleChangeWeaponForObject = useCallback(
    (objectId: string, weaponId: string) => {
      setObjects((prev) =>
        prev.map((o) =>
          o.id === objectId
            ? { ...o, weaponOverride: weaponId === 'default' ? undefined : weaponId }
            : o,
        ),
      );
    },
    [],
  );

  // #18 Save & Delete Custom Word Playlists (with #19 Kids-Safe Filter)
  const handleSavePlaylist = useCallback(
    (name: string, rawInput: string) => {
      const safe = filterKidsSafeWords(rawInput);
      if (safe.words.length === 0) {
        showToast('Tidak ada kata aman yang valid untuk disimpan.');
        return;
      }
      const nextItem: WordPlaylist = {
        id: `pl_${Date.now().toString(36)}`,
        name: name.slice(0, 18),
        rawInput: safe.safeRaw,
        builtIn: false,
      };
      setWordPlaylists((prev) => {
        const updated = [...prev, nextItem];
        saveWordPlaylists(updated);
        return updated;
      });
      showToast(`Playlist "${nextItem.name}" tersimpan!`);
    },
    [showToast],
  );

  const handleDeletePlaylist = useCallback(
    (id: string) => {
      setWordPlaylists((prev) => {
        const updated = prev.filter((p) => p.id !== id || p.builtIn);
        saveWordPlaylists(updated);
        return updated;
      });
      showToast('Playlist dihapus.');
    },
    [showToast],
  );

  const handleDuplicateObj = useCallback(
    (id: string) => {
      const src = objects.find((o) => o.id === id);
      if (!src) return;
      const copy: SceneObject = {
        ...src,
        id: createObjectId(src.assetId),
        name: `${src.name} (Salinan)`,
        isMainVehicle: false,
        position: { ...src.position, x: src.position.x + 3.2, z: src.position.z + 1.5 },
        waypoints: [],
      };
      setObjects((prev) => [...prev, copy]);
      setSelectedId(copy.id);
    },
    [objects],
  );

  const handleArrayDuplicate = useCallback(
    (id: string) => {
      const src = objects.find((o) => o.id === id);
      if (!src) return;
      const copies: SceneObject[] = [];
      for (let i = 1; i <= 3; i++) {
        copies.push({
          ...src,
          id: createObjectId(src.assetId),
          name: `${src.name} #${i + 1}`,
          isMainVehicle: false,
          position: {
            x: src.position.x + i * Math.max(2.2, src.halfExtents.x * 2.4 * src.scale),
            y: sampleTerrainHeight(
              terrain,
              src.position.x + i * Math.max(2.2, src.halfExtents.x * 2.4 * src.scale),
              src.position.z,
            ),
            z: src.position.z,
          },
          waypoints: [],
        });
      }
      setObjects((prev) => [...prev, ...copies]);
      showToast('3 salinan berjejer ditambahkan.');
    },
    [objects, terrain, showToast],
  );

  const handleDeleteObj = useCallback(
    (id: string) => {
      setObjects((prev) => prev.filter((o) => o.id !== id));
      if (selectedId === id) setSelectedId(null);
    },
    [selectedId],
  );

  const handleExportBackup = useCallback(() => {
    const snap = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
    const payload = buildBackupPayload(mapName, terrain, visual, snap, runSettings.speed);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mapName.toLowerCase().replace(/\s+/g, '-')}-flow-animation.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File cadangan JSON diunduh.');
  }, [mapName, terrain, visual, objects, runSettings.speed, showToast]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      if (!parsed) {
        showToast('File JSON cadangan tidak valid.');
        return;
      }
      setTerrain(parsed.terrain);
      setVisual(parsed.visual);
      setObjects(parsed.objects);
      setMapName(parsed.name);
      setRunSettings((r) => ({ ...r, speed: parsed.runSpeed, active: false }));
      setSelectedId(null);
      showToast(`Cadangan "${parsed.name}" dipulihkan.`);
    },
    [showToast],
  );

  const handleCycleLight = useCallback(() => {
    const order: LightMode[] = ['off', 'parking', 'low', 'high'];
    setLightMode((m) => order[(order.indexOf(m) + 1) % order.length]);
  }, []);

  const handleToggleRecordVideo = useCallback(() => {
    if (isRecordingVideo) {
      clearBattleAutoRecTimers();
      if (battleBatchTimerRef.current !== null) {
        handleStopBatchBattleShorts();
        return;
      }
      viewportRef.current?.stopVideoRecording();
      setIsRecordingVideo(false);
      isRecordingRef.current = false;
    } else {
      ensureMusicPlayingForRecording();
      const ok =
        viewportRef.current?.startVideoRecording(
          recordAspect,
          recordResolution,
          undefined,
          battleSettings.recordFormat ?? 'mp4',
        ) ?? false;
      if (ok) {
        setIsRecordingVideo(true);
        isRecordingRef.current = true;
        setToastMsg(null);
      }
    }
  }, [clearBattleAutoRecTimers, ensureMusicPlayingForRecording, handleStopBatchBattleShorts, isRecordingVideo, recordAspect, recordResolution, battleSettings.recordFormat]);

  const handleToggleRecordLayer = useCallback(() => {
    if (isRecordingLayer) {
      const layer = viewportRef.current?.stopLayerRecording();
      setIsRecordingLayer(false);
      if (layer) {
        setRecordedLayers((prev) => [...prev, layer]);
        showToast(`Layer "${layer.name}" disimpan & diputar ulang.`);
      }
    } else {
      viewportRef.current?.startLayerRecording();
      setIsRecordingLayer(true);
    }
  }, [isRecordingLayer, showToast]);

  const handleSetTimeOfDay = useCallback((tod: TimeOfDay) => {
    setVisual((v) => ({ ...v, timeOfDay: tod, ...TIME_OF_DAY_PRESETS[tod] }));
  }, []);

  const handleCaptureThumbnail1080 = useCallback(() => {
    const url = viewportRef.current?.captureHighResPng(1920, 1080);
    if (!url) {
      showToast('Gagal mengambil thumbnail 1080p.');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mapName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-thumbnail-1080p.png`;
    a.click();
    showToast('Thumbnail 1920×1080 PNG diunduh!');
  }, [mapName, showToast]);

  // Music playlist controls
  const handleAddMusicTracks = useCallback((files: FileList) => {
    const added: MusicTrackItem[] = Array.from(files).map((f) => {
      const url = URL.createObjectURL(f);
      musicFilesRef.current.set(url, f);
      return {
        id: `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: f.name.replace(/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i, ''),
        url,
        source: 'upload',
        file: f.name,
      };
    });
    if (added.length === 0) return;
    setMusicTracks((prev) => [...prev, ...added]);
    if (activeTrackIdxRef.current === -1) {
      setActiveTrackIdx(0);
    }
  }, []);

  const handleNextTrack = useCallback(() => {
    const tracks = musicTracksRef.current;
    const curIdx = activeTrackIdxRef.current;
    if (tracks.length === 0) return;
    if (shouldAutoLoopSingleTrack(tracks.length, audioSettings.loopMusic)) {
      userPausedMusicRef.current = false;
      const track = tracks[0];
      if (track) startMusicTrackPlayback(track, { restart: true });
      setMusicPlaying(true);
      return;
    }
    if (audioSettings.shuffleMusic && tracks.length > 1) {
      userPausedMusicRef.current = false;
      const next = Math.floor(Math.random() * tracks.length);
      setActiveTrackIdx(next === curIdx ? (next + 1) % tracks.length : next);
      setMusicPlaying(true);
      return;
    }
    const nextIdx = curIdx + 1;
    if (nextIdx >= tracks.length) {
      if (audioSettings.loopMusic) {
        userPausedMusicRef.current = false;
        setActiveTrackIdx(0);
        setMusicPlaying(true);
      } else {
        userPausedMusicRef.current = true;
        audioEngine.pauseMusicBuffer();
        setMusicPlaying(false);
      }
    } else {
      userPausedMusicRef.current = false;
      setActiveTrackIdx(nextIdx);
      setMusicPlaying(true);
    }
  }, [audioEngine, audioSettings.shuffleMusic, audioSettings.loopMusic, startMusicTrackPlayback]);
  handleNextTrackRef.current = handleNextTrack;

  const handlePrevTrack = useCallback(() => {
    const tracks = musicTracksRef.current;
    const curIdx = activeTrackIdxRef.current;
    if (tracks.length === 0) return;
    userPausedMusicRef.current = false;
    const prevIdx = (curIdx - 1 + tracks.length) % tracks.length;
    setActiveTrackIdx(prevIdx);
    setMusicPlaying(true);
  }, []);

  const handleToggleMusicPlay = useCallback(() => {
    const curIdx = activeTrackIdxRef.current;
    const curTrack = musicTracksRef.current[curIdx];
    if (curIdx < 0 || !curTrack) return;
    if (musicPlayingRef.current) {
      userPausedMusicRef.current = true;
      audioEngine.pauseMusicBuffer();
      const el = musicAudioRef.current;
      if (el && !el.paused) el.pause();
      setMusicPlaying(false);
    } else {
      userPausedMusicRef.current = false;
      lastStartedTrackUrlRef.current = curTrack.url;
      setMusicPlaying(true);
      startMusicTrackPlayback(curTrack, { restart: false });
    }
  }, [audioEngine, startMusicTrackPlayback]);

  const hideAllUiForLive = liveSettings.active || uiHidden;
  const nowPlayingTitle =
    audioSettings.showNowPlaying && musicPlaying && activeTrackIdx >= 0
      ? musicTracks[activeTrackIdx]?.name ?? null
      : null;

  if (isOperatorRoute) {
    return (
      <RemoteOperatorView
        onReturnToStudio={() => {
          window.location.hash = '';
          setIsOperatorRoute(false);
        }}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1017]">
      {/* Persistent Lifted Music Audio Element (routed through musicBus -> recordDest for Shorts & YT Normal) */}
      <audio
        key={musicElKey}
        ref={attachMusicAudioRef}
        src={activeTrackIdx >= 0 ? musicTracks[activeTrackIdx]?.url : undefined}
        preload="auto"
        loop={shouldAutoLoopSingleTrack(musicTracks.length, audioSettings.loopMusic)}
        onCanPlay={() => {
          const el = musicAudioRef.current;
          if (!el || usingBufferMusicRef.current || audioEngine.isMusicBufferActive()) return;
          if (musicResumeTimeRef.current > 0) {
            try {
              el.currentTime = musicResumeTimeRef.current;
            } catch {
              // ignore if not seekable yet
            }
            musicResumeTimeRef.current = 0;
          }
          if (musicPlayingRef.current && !userPausedMusicRef.current && el.paused) {
            audioEngine.ensureRunning();
            audioEngine.setMusicFade(1);
            void el.play().catch(() => {});
          }
        }}
        onPause={() => {
          if (usingBufferMusicRef.current || audioEngine.isMusicBufferActive()) return;
          // Recover automatically if browser/auto-download suspends the fallback audio element
          if (musicPlayingRef.current && !userPausedMusicRef.current) {
            window.setTimeout(() => restoreMusicAfterDownload(), 120);
          }
        }}
        onStalled={() => {
          if (usingBufferMusicRef.current || audioEngine.isMusicBufferActive()) return;
          if (musicPlayingRef.current && !userPausedMusicRef.current) {
            window.setTimeout(() => restoreMusicAfterDownload(), 250);
          }
        }}
        onError={() => {
          if (usingBufferMusicRef.current || audioEngine.isMusicBufferActive()) return;
          if (musicTracksRef.current.length > 1) {
            handleNextTrackRef.current();
          } else if (musicPlayingRef.current) {
            showToast('File musik gagal diputar. Coba format MP3/WAV/OGG lain.');
          }
        }}
        onEnded={() => {
          if (usingBufferMusicRef.current || audioEngine.isMusicBufferActive()) return;
          handleNextTrack();
        }}
        className="hidden"
      />

      {/* Isolated Full-Viewport 3D WebGL Canvas */}
      <SimulatorViewport
        ref={viewportRef}
        mode={mode}
        quality={quality}
        terrain={terrain}
        objects={displayObjects}
        selectedId={selectedId}
        visual={visual}
        audioSettings={audioSettings}
        brush={brush}
        runSettings={runSettings}
        cameraMode={cameraMode}
        lightMode={lightMode}
        turnSignal={turnSignal}
        hoverActive={hoverActive}
        hornPressed={hornPressed}
        touchInput={touchInput}
        recordedLayers={recordedLayers}
        audioEngine={audioEngine}
        liveSettings={liveSettings}
        libraryVersion={libraryVersion}
        onSelectObject={setSelectedId}
        onObjectTransform={handleObjectTransform}
        onAddWaypoint={handleAddWaypoint}
        onTerrainChange={handleTerrainChange}
        onTelemetry={setTelemetry}
        onFocusedObjectChange={setLiveFocusedObj}
        onVideoSaved={(clip) => {
          const hasPlayground = objects.some((o) => isPlaygroundAsset(o.assetId));
          const activeHeroObj = objects.find((o) => o.isMainVehicle);
          const ytMeta = generateYouTubeMetadata({
            clipName: clip.name,
            wordsRaw: spelling.rawInput,
            lang: globalLang,
            aspect: clip.aspect,
            presetName: mapName,
            durationSec: clip.durationSec,
            hasBirthday: birthdaySettings.active,
            birthdayName: birthdaySettings.childName,
            hasPlayground,
            channelName: brandingSettings.channelName,
            battleActive: battleSettings.active,
            battleMode: battleSettings.battleMode,
            heroName: activeHeroObj?.name,
          });
          // Trigger single video download immediately (avoiding delayed double-downloads that steal
          // browser focus & interrupt AudioContext/music during loop or batch recording).
          if (battleAutoDownloadRef.current) {
            const ext = clip.format === 'mp4' ? 'mp4' : 'webm';
            const safeBase = clip.name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'video-short';
            const a = document.createElement('a');
            a.href = clip.url;
            a.download = `${safeBase}.${ext}`;
            a.rel = 'noopener';
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            window.setTimeout(() => a.remove(), 400);
            window.setTimeout(() => restoreMusicAfterDownload(), 120);
            window.setTimeout(() => restoreMusicAfterDownload(), 600);
            window.setTimeout(() => restoreMusicAfterDownload(), 1500);
          }
          const rawFrame = viewportRef.current?.captureThumbnail();
          const saveWithThumb = (thumbUrl?: string) => {
            const enriched = {
              ...clip,
              thumbnailDataUrl: thumbUrl,
              youtubeMeta: {
                title: ytMeta.title,
                description: ytMeta.description,
                tags: ytMeta.tags,
                hashtags: ytMeta.hashtags,
                thumbnailHeadline: ytMeta.thumbnailHeadline,
                thumbnailBadge: ytMeta.thumbnailBadge,
              },
            };
            setVideoClips((prev) => [enriched, ...prev]);
          };
          if (rawFrame) {
            const img = new Image();
            img.onload = () => {
              const tw = clip.aspect === '9:16' ? 540 : 640;
              const th = clip.aspect === '9:16' ? 960 : 360;
              const c = document.createElement('canvas');
              c.width = tw;
              c.height = th;
              const ctx = c.getContext('2d');
              if (ctx) {
                drawYouTubeThumbnail(ctx, tw, th, img, img.naturalWidth, img.naturalHeight, {
                  aspect: clip.aspect,
                  headline: ytMeta.thumbnailHeadline,
                  badge: ytMeta.thumbnailBadge,
                  channelName: brandingSettings.channelName,
                  showChannel: true,
                  themeId: 'rainbow',
                });
                saveWithThumb(c.toDataURL('image/png'));
              } else {
                saveWithThumb(rawFrame);
              }
            };
            img.onerror = () => saveWithThumb(rawFrame);
            img.src = rawFrame;
          } else {
            saveWithThumb(undefined);
          }
          showToast('Video, Thumbnail & Metadata YouTube siap! Klik ikon film di kanan atas.');
        }}
        onToast={showToast}
        onLightCycle={handleCycleLight}
        onHoverToggle={() => setHoverActive((h) => !h)}
        onLetterHit={handleLetterHit}
        onShapeHit={handleShapeHit}
        onNumberHit={handleNumberHit}
        onAnimalHit={handleAnimalHit}
        onColorWash={handleColorWash}
        colorTunnelSettings={colorTunnelSettings}
        onPaintTunnelExit={handlePaintTunnelExit}
        quizTargetId={quiz.active ? quiz.targetObjectId : null}
        onQuizHit={handleQuizHit}
        ecoMode={ecoMode}
        spelling={spelling}
        onSpellingHud={setSpellingHud}
        onSpellingWordIndex={(nextIdx) => setSpelling((s) => ({ ...s, wordIndex: nextIdx }))}
        globalLang={globalLang}
        phonicsMode={phonicsMode}
        cartoonEyes={cartoonEyes}
        countingDropActive={countingDropActive}
        rescueModeActive={rescueModeActive}
        themeEffect={themeEffect}
        birthdaySettings={birthdaySettings}
        brandingSettings={brandingSettings}
        adBillboardsConfig={adBillboardsConfig}
        adBillboardsResetNonce={adBillboardsResetNonce}
        activeStudioSubMode={studioMainMode === 'auto' ? studioSubMode : 'manual'}
        adSurfaceMode={
          battleSettings.active || studioSubMode === 'battle'
            ? 'battle'
            : studioSubMode === 'track'
              ? 'track'
              : studioMainMode === 'manual' ||
                  studioSubMode === 'play' ||
                  (liveSettings.active &&
                    studioSubMode !== 'spell' &&
                    studioSubMode !== 'az' &&
                    studioSubMode !== 'shapes' &&
                    studioSubMode !== 'colors' &&
                    studioSubMode !== 'quiz' &&
                    studioSubMode !== 'guess_sound')
                ? 'free'
                : undefined
        }
        onAdValidationReport={setAdValidationReport}
        onGarageSort={(colorKey, matched, phrase) => {
          showEduPopup(
            matched ? 'GARAGE MATCH!' : 'GARAGE',
            matched ? '★' : '●',
            phrase.toUpperCase(),
            GARAGE_COLOR_PALETTE.find((c) => c.key === colorKey)?.hex ?? '#22c55e',
          );
        }}
        onCountingTick={(count, word) => {
          showEduPopup('COUNT', String(count), word.toUpperCase(), count % 2 === 0 ? '#3b82f6' : '#f59e0b');
        }}
        onPlaygroundEvent={(kind, label, color) => {
          showEduPopup(kind, kind === 'BOING' ? '★' : kind === 'FOAM WASH' ? '●' : '!', label, color);
        }}
        onRescueActChange={(_actIdx, subtitle) => {
          setRescueSubtitle(subtitle);
        }}
        onBirthdayFinale={(word) => {
          const msg = (birthdaySettings.cakeMessage || 'HAPPY BIRTHDAY').trim().toUpperCase();
          setBirthdayFinale((prev) => ({
            name: word.toUpperCase(),
            message: msg,
            seq: (prev?.seq ?? 0) + 1,
          }));
          if (finaleTimerRef.current) window.clearTimeout(finaleTimerRef.current);
          finaleTimerRef.current = window.setTimeout(() => setBirthdayFinale(null), 5800);
        }}
        onDriverCta={(line) => {
          setDriverCtaMsg(line);
          if (ctaTimerRef.current) window.clearTimeout(ctaTimerRef.current);
          ctaTimerRef.current = window.setTimeout(() => setDriverCtaMsg(null), 6500);
        }}
        recordAspect={recordAspect}
        spellingHud={spellingHud}
        birthdayFinale={birthdayFinale}
        driverCtaMsg={driverCtaMsg}
        rescueSubtitle={rescueSubtitle}
        eduPopup={
          eduPopup && !spelling.active
            ? { tag: eduPopup.tag, big: eduPopup.big, label: eduPopup.label, color: eduPopup.color }
            : null
        }
        quizBanner={
          quiz.active && !spelling.active && quiz.targetObjectId
            ? {
                prompt: spelling.voiceLang === 'id' ? quiz.promptId : quiz.promptEn,
                targetLabel: quiz.targetLabel,
                targetColor: quiz.targetColor,
                score: quiz.score,
              }
            : null
        }
        battleSettings={battleSettings}
        onBattleHud={setBattleHud}
        onHeroHitMarker={triggerHeroHitMarker}
        onWaveCleared={handleWaveCleared}
        onAirDropPickup={handleAirDropPickup}
        onBossSummonMinions={handleBossSummonMinions}
        onHighlightEvent={handleHighlightEvent}
        guessSoundPlan={guessSoundPlan}
        guessSoundFormat={guessSoundFormat}
        guessSoundRunSeq={guessSoundRunSeq}
        onGuessSoundHud={setGuessSoundHud}
      />

      {/* Optional Tilt-Shift Miniature Vignette Overlay */}
      {visual.tiltShift && (
        <div
          className="fixed inset-0 z-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(11,16,23,0.34) 0%, transparent 18%, transparent 82%, rgba(11,16,23,0.34) 100%)',
          }}
        />
      )}

      {/* OBS-clean Word Builder HUD while Mode Eja Kata is active */}
      {spelling.active && spellingHud && (
        <WordBuilderHUD state={spellingHud} shortMode={recordAspect === '9:16'} />
      )}

      {/* OBS-clean "Find It!" Quiz Banner while Quiz Mode is active */}
      {quiz.active && !spelling.active && (
        <QuizHUD quiz={quiz} lang={spelling.voiceLang} shortMode={recordAspect === '9:16'} />
      )}

      {/* 100% Auto "Tebak Suara!" HUD */}
      {mode === 'play' && guessSoundPlan && guessSoundHud && (
        <GuessSoundHUD hud={guessSoundHud} onNextRandom={handleStartGuessSound} />
      )}

      {/* Battle Top Status HUD */}
      {mode === 'play' && battleSettings.active && battleHud && (
        <>
          <BattleGameHud
            state={{
              ...battleHud,
              heroUsername: battleSettings.heroUsername,
              showBattleHud: battleSettings.showBattleHud !== false,
            }}
            recordAspect={recordAspect}
            isRecording={isRecordingVideo}
            hideChromeForLive={hideAllUiForLive}
          />
          {!isRecordingVideo && !hideAllUiForLive && (
            <BattleMiniControls
              state={battleHud}
              onStop={handleStopBattle}
              onUpdateBattle={(patch) => setBattleSettings((b) => ({ ...b, ...patch }))}
              onShuffleZone={() => handleShuffleBattleZone('random')}
            />
          )}
          <SniperScopeOverlay
            state={{
              ...battleHud,
              sniperActive: Boolean(
                battleSettings.autoDirector
                  ? battleHud.cameraPreset === 'sniper'
                  : battleSettings.sniperMode || battleSettings.cameraPreset === 'sniper',
              ),
              cameraPreset: battleSettings.autoDirector
                ? battleHud.cameraPreset
                : battleSettings.cameraPreset,
            }}
          />
          <HitMarkerOverlay hit={heroHitMarker} />
          {!isRecordingVideo && !hideAllUiForLive && battleSettings.manualControl && (() => {
            const prompt = getBoardingPromptEn(telemetry.canEnterVehicle, telemetry.canExitVehicle);
            if (!prompt) return null;
            return (
              <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => viewportRef.current?.enterOrExitVehicle()}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold tracking-wide shadow-xl border cursor-pointer transition-transform active:scale-95 ${
                    prompt.action === 'enter'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                      : 'bg-[#0b1017]/92 hover:bg-slate-800 text-amber-200 border-amber-400/75'
                  }`}
                >
                  {prompt.text}
                </button>
              </div>
            );
          })()}
        </>
      )}

      {/* OBS Clean Feed Overlays (when Live Mode active) */}
      {liveSettings.active && (
        <LiveOverlays
          settings={liveSettings}
          focusedObj={liveFocusedObj}
          gateCount={telemetry.gateCount}
          nowPlayingTitle={nowPlayingTitle}
          onExitLive={() => setLiveSettings((s) => ({ ...s, active: false }))}
          onOpenOperator={() => setLiveModalOpen(true)}
        />
      )}

      {/* #33 Birthday Banner Overlay (precision-centered inside 9:16 safe box & below WordBuilderHUD) */}
      {birthdaySettings.active && !birthdayFinale && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center bg-gradient-to-r from-pink-500 via-amber-400 to-sky-500 border-4 border-white shadow-2xl ${
            recordAspect === '9:16'
              ? 'px-3.5 py-1.5 rounded-xl max-w-[min(calc(100vh*9/16-28px),90vw)]'
              : 'px-6 py-2 rounded-2xl max-w-[90vw]'
          } ${
            spelling.active && spellingHud
              ? recordAspect === '9:16'
                ? 'top-40'
                : 'top-44'
              : 'top-20'
          }`}
        >
          <div
            className={`${
              recordAspect === '9:16' ? 'text-xs sm:text-sm leading-tight' : 'text-lg sm:text-2xl whitespace-nowrap'
            } font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]`}
          >
            {buildBirthdayBanner(birthdaySettings, globalLang)}
          </div>
        </div>
      )}

      {/* #33 Grand Fireworks Birthday Finale Card (rock-solid dead-center for both 9:16 Shorts & 16:9!) */}
      {birthdayFinale && (
        <div
          key={birthdayFinale.seq}
          className={`fixed left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none text-center rounded-3xl bg-gradient-to-br from-pink-600/95 via-amber-500/95 to-purple-600/95 border-4 border-yellow-200 ring-4 ring-yellow-300/45 shadow-[0_0_55px_rgba(250,204,21,0.75)] ${
            recordAspect === '9:16'
              ? 'top-[43%] w-[min(calc(100vh*9/16-36px),88vw)] px-4 py-4'
              : 'top-[46%] max-w-[min(640px,88vw)] px-8 py-5'
          }`}
        >
          <div
            className={`${
              recordAspect === '9:16' ? 'text-[10px]' : 'text-xs sm:text-sm'
            } font-extrabold uppercase tracking-[0.2em] text-yellow-200 drop-shadow`}
          >
            {birthdayFinale.message}
          </div>
          <div
            className={`${
              recordAspect === '9:16' ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'
            } font-black text-white tracking-wider drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] mt-1 break-words`}
          >
            {birthdayFinale.name}!
          </div>
          <div
            className={`mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950/65 text-yellow-200 font-bold leading-snug ${
              recordAspect === '9:16' ? 'text-[10px]' : 'text-[11px]'
            }`}
          >
            <span>{GLOBAL_LANGUAGES[globalLang].birthdayTemplate(birthdayFinale.name)}</span>
          </div>
        </div>
      )}

      {/* Audience Growth Driver Speech Bubble CTA (precision-centered inside Shorts safe zone!) */}
      {driverCtaMsg && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none rounded-2xl bg-white text-slate-950 border-4 border-amber-400 shadow-2xl flex items-center gap-2.5 ${
            recordAspect === '9:16'
              ? 'bottom-[18%] w-[min(calc(100vh*9/16-32px),90vw)] px-3.5 py-2'
              : 'bottom-28 max-w-[min(680px,90vw)] px-5 py-2.5'
          }`}
        >
          <span
            className={`shrink-0 rounded-full bg-rose-500 text-white flex items-center justify-center font-black ${
              recordAspect === '9:16' ? 'w-7 h-7 text-xs' : 'w-8 h-8 text-xs'
            }`}
          >
            !
          </span>
          <div
            className={`${
              recordAspect === '9:16' ? 'text-[11px]' : 'text-xs sm:text-sm'
            } font-extrabold leading-snug`}
          >
            {driverCtaMsg}
          </div>
        </div>
      )}

      {/* #26 Rescue Story 3-Act Subtitle */}
      {rescueModeActive && rescueSubtitle && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border-2 border-amber-400 text-amber-200 font-extrabold shadow-xl text-center ${
            recordAspect === '9:16'
              ? 'bottom-[18%] max-w-[min(calc(100vh*9/16-32px),90vw)] text-xs'
              : `${mode === 'editor' && !hideAllUiForLive ? 'bottom-52' : 'bottom-24'} text-sm sm:text-base`
          }`}
        >
          {rescueSubtitle}
        </div>
      )}

      {/* #32 Live Chat Viewer Badge */}
      {activeViewerBadge && spelling.active && (
        <div className="fixed top-36 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-1 rounded-full bg-emerald-500/95 text-slate-950 text-xs font-extrabold shadow-lg">
          {GLOBAL_LANGUAGES[globalLang].requestPrefix} @{activeViewerBadge.viewer}
        </div>
      )}

      {/* #31 Live Branding Watermark Corner Overlay */}
      {brandingSettings.enabled && (
        <>
          <div className="fixed bottom-4 left-4 z-30 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0d131c]/88 border border-slate-500/40 shadow-lg">
            <span className="w-1.5 h-6 rounded-full" style={{ backgroundColor: brandingSettings.accentColor }} />
            {brandingSettings.logoDataUrl && (
              <img src={brandingSettings.logoDataUrl} alt="" className="w-6 h-6 rounded object-cover" />
            )}
            <span className="text-xs font-extrabold tracking-wide text-slate-100 uppercase">
              {brandingSettings.channelName}
            </span>
          </div>
          {brandingSettings.showCta && brandingSettings.ctaText && (
            <div
              className="fixed bottom-4 right-4 z-30 pointer-events-none px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase text-slate-950 shadow-lg"
              style={{ backgroundColor: brandingSettings.accentColor }}
            >
              {brandingSettings.ctaText}
            </div>
          )}
        </>
      )}

      {/* Floating English Letter / Shape Pop Badge (visible in Play & clean Live Mode) */}
      {eduPopup && !spelling.active && !battleSettings.active && (
        <div
          key={eduPopup.seq}
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex items-center gap-3 rounded-2xl border-4 border-white shadow-2xl ${
            recordAspect === '9:16'
              ? 'px-4 py-2 max-w-[min(calc(100vh*9/16-28px),90vw)]'
              : 'px-6 py-3'
          }`}
          style={{ backgroundColor: eduPopup.color }}
        >
          <span
            className={`${
              recordAspect === '9:16' ? 'text-3xl' : 'text-5xl'
            } font-black leading-none text-white drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]`}
          >
            {eduPopup.big}
          </span>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">
              {eduPopup.tag}
            </span>
            <span
              className={`${
                recordAspect === '9:16' ? 'text-lg' : 'text-2xl'
              } font-black text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.4)] truncate`}
            >
              {eduPopup.label}
            </span>
          </div>
        </div>
      )}

      {/* Top Header Bar (hidden when recording Shorts) */}
      {!hideAllUiForLive && !isRecordingVideo && visibility.header && (
        <HeaderBar
          mode={mode}
          mapName={mapName}
          visualOpen={visualOpen}
          onToggleVisual={() => setVisualOpen((v) => !v)}
          onOpenLive={() => setLiveModalOpen(true)}
          onOpenPro={() => setProOpen(true)}
          onOpenReklame={() => setAdBillboardsOpen(true)}
          reklameCount={adBillboardsConfig.enabled ? countTotalAdInstances(adBillboardsConfig) : 0}
          onOpenInfo={() => setInfoOpen(true)}
          onQuickSave={handleQuickSave}
          onOpenSaveMap={() => setSaveMapOpen(true)}
          onResetMap={handleResetMap}
          onResetLayout={handleResetLayout}
          onToggleMode={() => {
            audioEngine.unlock();
            if (mode === 'play') {
              if (battleSettings.active) {
                handleStopBattle();
              }
              deactivateAllModesExcept('editor');
              setMode('editor');
            } else {
              deactivateAllModesExcept('play_free');
              setMode('play');
            }
          }}
        />
      )}

      {/* Exact 9:16 Center-Crop YT Short Guide Frame (clean border only, no text during recording) */}
      {recordAspect === '9:16' && !liveSettings.active && (
        <div
          className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none"
          aria-label="9:16 Frame"
        >
          <div className={`flex-1 h-full ${isRecordingVideo ? 'bg-slate-950/65' : 'bg-slate-950/48'}`} />
          <div
            className={`relative h-full aspect-[9/16] border-2 ${
              isRecordingVideo
                ? 'border-solid border-rose-500/80 shadow-[0_0_24px_rgba(244,63,94,0.35)]'
                : 'border-dashed border-amber-300/85'
            }`}
          >
            {!isRecordingVideo && adBillboardsConfig.showShortsSafeZone !== false && (
              <>
                <div className="absolute right-0 bottom-[22%] w-[18%] h-[42%] bg-rose-500/12 border-l border-y border-dashed border-rose-400/50 rounded-l-md flex items-center justify-center">
                  <span className="-rotate-90 text-[9px] font-bold tracking-wider uppercase text-rose-200/80 whitespace-nowrap">
                    UI Shorts
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-[18%] bg-rose-500/12 border-t border-dashed border-rose-400/50 flex items-start justify-center pt-1.5">
                  <span className="text-[9px] font-bold tracking-wider uppercase text-rose-200/80">
                    Area Caption Shorts — Iklan Aman di Tengah Atas
                  </span>
                </div>
              </>
            )}
          </div>
          <div className={`flex-1 h-full ${isRecordingVideo ? 'bg-slate-950/65' : 'bg-slate-950/48'}`} />
        </div>
      )}

      {/* Top-Right Utility Controls (hidden cleanly in OBS Live Mode & video recording) */}
      {!liveSettings.active && isRecordingVideo && (
        <div className="fixed top-3 right-3 z-50 flex items-center gap-1.5 pointer-events-auto">
          {autoRecStatus.active && (
            <span
              className="px-2 py-1 rounded-full bg-slate-950/85 border border-rose-500/60 text-[10px] font-mono-num font-black text-rose-100 shadow-lg"
              aria-label="Recording Countdown"
            >
              {autoRecStatus.looping ? `#${autoRecStatus.clipNum} · ` : ''}
              {formatCountdownSec(autoRecStatus.remainingSec)}
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleRecordVideo}
            aria-label="Stop Recording"
            className="w-8 h-8 rounded-full bg-red-600/85 hover:bg-red-500 border border-white/40 flex items-center justify-center shadow-lg animate-pulse cursor-pointer"
          >
            <span className="w-2.5 h-2.5 rounded-[2px] bg-white" />
          </button>
        </div>
      )}
      {!liveSettings.active && !isRecordingVideo && (
        <TopRightControls
          quality={quality}
          muted={audioSettings.muted}
          uiHidden={uiHidden}
          isRecordingVideo={isRecordingVideo}
          recordAspect={recordAspect}
          recordResolution={recordResolution}
          clipCount={videoClips.length}
          visibility={visibility}
          audioOpen={audioOpen}
          ecoMode={ecoMode}
          onToggleEco={() => {
            setEcoMode((prev) => {
              const next = !prev;
              showToast(next ? 'Mode Hemat GPU aktif (bayangan & partikel diringankan).' : 'Mode Grafis Normal aktif.');
              return next;
            });
          }}
          onCycleQuality={() =>
            setQuality((q) => (q === 'low' ? 'medium' : q === 'medium' ? 'high' : 'low'))
          }
          onToggleMute={() => setAudioSettings((a) => ({ ...a, muted: !a.muted }))}
          onToggleAudioPanel={() => setAudioOpen((v) => !v)}
          onToggleHideUi={() => setUiHidden((v) => !v)}
          onToggleVisibility={(key) =>
            setVisibility((v) => ({ ...v, [key]: !v[key] }))
          }
          onToggleRecordVideo={handleToggleRecordVideo}
          onChangeAspect={(next) => {
            setRecordAspect(next);
            setBattleSettings((b) => {
              const rawCur = Number(b.recordDurationSec);
              const nextDur =
                next === '16:9'
                  ? Number.isFinite(rawCur) && rawCur >= 60
                    ? clampRecordDurationSec(rawCur, '16:9')
                    : 300
                  : Number.isFinite(rawCur) && rawCur <= 180
                    ? clampRecordDurationSec(rawCur, '9:16')
                    : 59;
              return { ...b, recordAspect: next, recordDurationSec: nextDur };
            });
          }}
          onChangeResolution={setRecordResolution}
          onOpenClips={() => setClipsOpen(true)}
          onOpenThumbnailStudio={() => handleOpenThumbnailStudio()}
          onLogout={onLogout}
        />
      )}

      {/* Floating RUN Panel */}
      {!hideAllUiForLive && visibility.runPanel && mode === 'editor' && (
        <RunPanel
          run={runSettings}
          waypointCount={trackTargetObj?.waypoints.length ?? 0}
          targetName={trackTargetObj ? formatActorDisplayName(trackTargetObj) : null}
          targetAssetId={trackTargetObj?.assetId ?? null}
          targetWeaponOverride={trackTargetObj?.weaponOverride ?? null}
          secondaryTargetName={(() => {
            const sec = objects.find((o) => o.isSecondaryVehicle);
            return sec ? formatActorDisplayName(sec) : null;
          })()}
          pos={runPanelPos}
          onMovePos={setRunPanelPos}
          onUpdate={(patch) =>
            setRunSettings((r) => ({
              ...r,
              ...patch,
              ...(patch.drawingTrack === true ? { loop: true } : {}),
            }))
          }
          autoView={autoView}
          onChangeAutoView={handleChangeAutoView}
          onStartTrackRun={() => {
            audioEngine.unlock();
            prepareRandomMapAndActor('track');
            deactivateAllModesExcept('play_auto_run');
            setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false, autoTraffic: true }));
            setCameraMode(autoView === 'top' ? 'top' : autoView === 'follow' ? 'follow' : 'cinematic');
            setMode('play');
          }}
          onStartFreePlay={() => {
            audioEngine.unlock();
            prepareRandomMapAndActor('free');
            deactivateAllModesExcept('play_free');
            setCameraMode('follow');
            setMode('play');
          }}
          onChangeTargetWeapon={
            trackTargetObj
              ? (weaponId) => handleChangeWeaponForObject(trackTargetObj.id, weaponId)
              : undefined
          }
          onUndoPoint={handleUndoTrackPoint}
          onClearTrack={handleClearTrack}
          onResetRunVehicles={() => viewportRef.current?.resetRunVehicles()}
          spelling={
            tourActorSelection === 'random'
              ? { ...spelling, tourActorId: null }
              : spelling
          }
          playlists={wordPlaylists}
          quiz={quiz}
          tourActors={objects}
          onSpellingUpdate={(patch) => {
            if ('tourActorId' in patch) {
              if (patch.tourActorId) {
                const chosen = objects.find((o) => o.id === patch.tourActorId) ?? null;
                setTourActorSelection(patch.tourActorId);
                setSpelling((s) => ({ ...s, ...patch }));
                if (chosen) {
                  setSelectedId(chosen.id);
                  window.setTimeout(() => {
                    viewportRef.current?.switchActiveVehicle(chosen.id);
                    viewportRef.current?.focusObject(chosen.id);
                  }, 60);
                  showToast(`Utama: ${formatActorDisplayName(chosen)}`);
                }
              } else {
                setTourActorSelection('random');
                const rand = pickRandomEligibleActor(objects, 'any');
                setSpelling((s) => ({ ...s, ...patch, tourActorId: rand?.id ?? null }));
                if (rand) {
                  setSelectedId(rand.id);
                  window.setTimeout(() => {
                    viewportRef.current?.switchActiveVehicle(rand.id);
                    viewportRef.current?.focusObject(rand.id);
                  }, 60);
                  showToast(`Utama Acak: ${formatActorDisplayName(rand)}`);
                } else {
                  showToast('Utama: Acak (Random)');
                }
              }
              return;
            }
            setSpelling((s) => ({ ...s, ...patch }));
          }}
          onStartSpelling={() => {
            audioEngine.unlock();
            const safe = filterKidsSafeWords(spelling.rawInput);
            if (safe.blocked.length > 0) {
              showToast(`Filter Anak melewati kata tidak aman: ${safe.blocked.join(', ')}`);
            }
            if (safe.words.length === 0) {
              showToast('Masukkan minimal 1 kata aman untuk dieja.');
              return;
            }
            const { pickedActor } = prepareRandomMapAndActor('spell');
            deactivateAllModesExcept('edu_spelling');
            setCameraMode(autoView === 'top' ? 'top' : autoView === 'follow' ? 'follow' : 'cinematic');
            setSpelling((s) => ({
              ...s,
              rawInput: safe.safeRaw,
              active: true,
              wordIndex: 0,
              ...(pickedActor ? { tourActorId: pickedActor.id } : {}),
            }));
            setMode('play');
          }}
          onStopSpelling={() => {
            setSpelling((s) => ({ ...s, active: false }));
            setSpellingHud(null);
          }}
          onSavePlaylist={handleSavePlaylist}
          onDeletePlaylist={handleDeletePlaylist}
          onStartAutoTour={handleStartAutoTour}
          onToggleQuiz={handleToggleQuiz}
          battle={battleSettings}
          isMainRoblox={isMainRoblox}
          canBattleHero={canBattleHero}
          rivalCountInScene={rivalRobloxCount}
          monsterCountInScene={monsterCountInScene}
          gankCountInScene={gankCountInScene}
          onBattleUpdate={(patch) => setBattleSettings((b) => ({ ...b, ...patch }))}
          onStartBattle={handleStartBattle}
          onStopBattle={handleStopBattle}
          onUseRobloxHero={handleUseRobloxHero}
          onUseNinjaHero={handleUseNinjaHero}
          onSpawnRival={handleSpawnRivalRoblox}
          onSpawnMonster={handleSpawnMonster}
          onSpawnGank={handleSpawnGankMotor}
          onShuffleZone={handleShuffleBattleZone}
          onOneClickShort={handleOneClickShort}
          onStartBatchBattleShorts={handleStartBatchBattleShorts}
          onStopBatchBattleShorts={handleStopBatchBattleShorts}
          battleBatchStatus={battleBatchStatus}
          recordResolution={recordResolution}
          onChangeRecordResolution={setRecordResolution}
          recordAspect={battleSettings.recordAspect === '16:9' ? '16:9' : '9:16'}
          onChangeRecordAspect={setRecordAspect}
          onOpenAudioPanel={() => setAudioOpen((v) => !v)}
          onStartObstacleChallenge={handleStartObstacleChallenge}
          onStartPoliceChase={handleStartPoliceChase}
          onStartEliminationRace={handleStartEliminationRace}
          onStartConvoyEscape={handleStartConvoyEscape}
          onStartMeleeDuel={handleStartMeleeDuel}
          onOpenHighlightReel={() => setHighlightReelOpen(true)}
          onModeChange={(main, sub) => setStudioModeState({ main, sub })}
          currentMapPresetId={terrain.presetId}
          mapSelection={mapSelection}
          onSelectMap={handleSelectMap}
          onLoadPreset={handleLoadPreset}
          battleHeroId={mainRobloxObj?.id ?? null}
          battleHeroSelection={battleHeroSelection}
          onSelectBattleHero={handleSelectBattleHero}
          onSpawnBattleHero={handleSpawnBattleHero}
          onResetBattleHeroRandom={handleResetBattleHeroRandom}
          colorTunnel={colorTunnelSettings}
          onColorTunnelUpdate={handleColorTunnelUpdate}
          onStartColorTunnel={handleStartColorTunnel}
          onStopColorTunnel={handleStopColorTunnel}
          guessSoundActive={Boolean(guessSoundPlan)}
          guessSoundLang={guessSoundLang}
          guessSoundFormat={guessSoundFormat}
          guessSoundTheme={guessSoundTheme}
          guessSoundHistoryCount={guessSoundHistoryCount}
          guessSoundLastSeedCode={guessSoundLastSeedCode}
          guessSoundLastTitle={guessSoundLastTitle}
          onGuessSoundLangChange={setGuessSoundLang}
          onGuessSoundFormatChange={setGuessSoundFormat}
          onGuessSoundThemeChange={setGuessSoundTheme}
          onStartGuessSound={handleStartGuessSound}
          onStopGuessSound={handleStopGuessSound}
          onResetGuessSoundHistory={handleResetGuessSoundHistory}
        />
      )}

      {/* Editor Inspector Panel */}
      {!hideAllUiForLive && visibility.inspector && mode === 'editor' && selectedObj && (
        <InspectorPanel
          obj={selectedObj}
          libraryObjects={libraryObjects}
          onClose={() => setSelectedId(null)}
          onChange={(patch) => handleUpdateObject(selectedObj.id, patch)}
          onHotSwapBuiltin={(item) => handleHotSwapBuiltin(selectedObj.id, item)}
          onHotSwapCustom={(item) => handleHotSwapCustom(selectedObj.id, item)}
          onSnapToGround={() =>
            handleUpdateObject(selectedObj.id, {
              position: {
                ...selectedObj.position,
                y: sampleTerrainHeight(terrain, selectedObj.position.x, selectedObj.position.z),
              },
            })
          }
          onFlip180={() =>
            handleUpdateObject(selectedObj.id, {
              rotationY: selectedObj.rotationY + Math.PI,
            })
          }
          onDuplicate={() => handleDuplicateObj(selectedObj.id)}
          onArrayDuplicate={() => handleArrayDuplicate(selectedObj.id)}
          onFocus={() => viewportRef.current?.focusObject(selectedObj.id)}
          onSetMainVehicle={() => handleSetVehicleRole(selectedObj.id, 'primary')}
          onSetSecondaryVehicle={() => handleSetVehicleRole(selectedObj.id, 'secondary')}
          onStartDrawTrack={() =>
            setRunSettings((r) => ({ ...r, drawingTrack: true, loop: true }))
          }
          onClearTrack={handleClearTrack}
          onDelete={() => handleDeleteObj(selectedObj.id)}
        />
      )}


      {/* Play Mode HUD (hidden cleanly during Mode Tempur and Shorts recording) */}
      {!hideAllUiForLive && !isRecordingVideo && !battleSettings.active && visibility.hud && mode === 'play' && (
        <DriveHUD
          telemetry={telemetry}
          objects={objects}
          terrainSize={terrain.size}
          cameraMode={cameraMode}
          lightMode={lightMode}
          turnSignal={turnSignal}
          isRecordingLayer={isRecordingLayer}
          recordedLayers={recordedLayers}
          recordAspect={recordAspect}
          isRecordingVideo={isRecordingVideo}
          showControls={visibility.controls}
          onCameraMode={setCameraMode}
          onCycleLight={handleCycleLight}
          onTurnSignal={setTurnSignal}
          onHornDown={() => {
            setHornPressed(true);
            audioEngine.setHorn(true);
          }}
          onHornUp={() => {
            setHornPressed(false);
            audioEngine.setHorn(false);
          }}
          onEnterExit={() => viewportRef.current?.enterOrExitVehicle()}
          onToggleHitch={() => viewportRef.current?.toggleTrailerHitch()}
          onToggleHover={() => setHoverActive((h) => !h)}
          onResetDestructibles={() => viewportRef.current?.resetDestructibles()}
          onRepairVehicle={() => viewportRef.current?.repairActiveVehicle()}
          onFireWeapon={() => viewportRef.current?.fireActiveWeapon()}
          onChangeWeapon={(weaponId) => {
            const target = objects.find((o) => o.name === telemetry.activeObjectName) ?? objects.find((o) => o.isMainVehicle);
            if (target) handleChangeWeaponForObject(target.id, weaponId);
          }}
          battleActive={battleSettings.active}
          onToggleBattle={() => {
            if (battleSettings.active) handleStopBattle();
            else handleStartBattle();
          }}
          onToggleRecordLayer={handleToggleRecordLayer}
          onDeleteLayer={(id) =>
            setRecordedLayers((prev) => prev.filter((l) => l.id !== id))
          }
          onSwitchVehicle={(id) => viewportRef.current?.switchActiveVehicle(id)}
          autoTraffic={runSettings.autoTraffic ?? true}
          onToggleAutoTraffic={(enabled) =>
            setRunSettings((r) => ({ ...r, autoTraffic: enabled }))
          }
          crashSlowMo={runSettings.crashSlowMo ?? true}
          onToggleSlowMo={(enabled) =>
            setRunSettings((r) => ({ ...r, crashSlowMo: enabled }))
          }
          stormActive={themeEffect === 'storm'}
          onToggleStorm={() =>
            setThemeEffect((prev) => (prev === 'storm' ? 'none' : 'storm'))
          }
          onTouchInput={(patch) => setTouchInput((t) => ({ ...t, ...patch }))}
        />
      )}

      {/* Floating Panels & Modals */}
      {visualOpen && !liveSettings.active && (
        <VisualStudioPanel
          visual={visual}
          onUpdate={(patch) => setVisual((v) => ({ ...v, ...patch }))}
          onResetCamera={() => viewportRef.current?.resetCamera()}
          onClose={() => setVisualOpen(false)}
        />
      )}
      {audioOpen && (
        <AudioMusicPanel
          settings={audioSettings}
          tracks={musicTracks}
          activeIdx={activeTrackIdx}
          playing={musicPlaying}
          onUpdate={(patch) => setAudioSettings((a) => ({ ...a, ...patch }))}
          onAddTracks={handleAddMusicTracks}
          onRescanFolder={() => void handleRescanMusicFolder(false)}
          rescanningFolder={rescanningMusic}
          onRemoveTrack={(idx) => {
            const curTracks = musicTracksRef.current;
            const target = curTracks[idx];
            if (!target) return;
            musicFilesRef.current.delete(target.url);
            audioEngine.clearMusicBufferCache(target.url);
            if (target.source !== 'folder' && target.url.startsWith('blob:')) {
              URL.revokeObjectURL(target.url);
            }
            const next = curTracks.filter((_, i) => i !== idx);
            const nextIdx = resolveIndexAfterTrackRemoval(activeTrackIdxRef.current, idx, next.length);
            setMusicTracks(next);
            setActiveTrackIdx(nextIdx);
            if (target.url === lastStartedTrackUrlRef.current) {
              lastStartedTrackUrlRef.current = null;
            }
            if (next.length === 0) {
              usingBufferMusicRef.current = false;
              lastStartedTrackUrlRef.current = null;
              setMusicPlaying(false);
            }
          }}
          onSelectTrack={(idx) => {
            const track = musicTracksRef.current[idx];
            userPausedMusicRef.current = false;
            lastStartedTrackUrlRef.current = track?.url ?? null;
            setActiveTrackIdx(idx);
            setMusicPlaying(true);
            if (track) {
              startMusicTrackPlayback(track, { restart: true });
            }
          }}
          onTogglePlay={handleToggleMusicPlay}
          onNextTrack={handleNextTrack}
          onPrevTrack={handlePrevTrack}
          onTestSfx={(kind) => audioEngine.playSfxPreview(kind)}
          sfxStats={sfxStats}
          onRescanSfx={() => void handleRescanSfxFolder()}
          rescanningSfx={rescanningSfx}
          onClose={() => setAudioOpen(false)}
        />
      )}
      {liveModalOpen && (
        <LiveStudioModal
          settings={liveSettings}
          onUpdate={(patch) => {
            setLiveSettings((prev) => {
              const next = { ...prev, ...patch };
              if (patch.visualTheme) {
                setVisual((v) => ({ ...v, ...getKidsThemePatch(patch.visualTheme!) }));
              }
              return next;
            });
          }}
          onLoadKidsPreset={handleLoadKidsPreset}
          onStartLiveMode={() => {
            audioEngine.unlock();
            setLiveSettings((s) => ({ ...s, active: true }));
            setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
            setBrush((b) => ({ ...b, tool: 'none' }));
            setLiveModalOpen(false);
          }}
          onCaptureThumbnail1080={handleCaptureThumbnail1080}
          onOpenAudio={() => setAudioOpen(true)}
          onClose={() => setLiveModalOpen(false)}
        />
      )}
      <AdBillboardsModal
        open={adBillboardsOpen}
        config={adBillboardsConfig}
        validationReport={adValidationReport}
        onChange={setAdBillboardsConfig}
        onResetFallen={() => setAdBillboardsResetNonce((n) => n + 1)}
        onClose={() => setAdBillboardsOpen(false)}
        onNotify={showToast}
      />
      <ProStudioModal
        open={proOpen}
        onClose={() => setProOpen(false)}
        globalLang={globalLang}
        onChangeLang={(lang) => {
          setGlobalLang(lang);
          setSpelling((s) => ({ ...s, voiceLang: lang === 'id' ? 'id' : 'en' }));
          showToast(`Bahasa suara: ${GLOBAL_LANGUAGES[lang].label}`);
        }}
        phonicsMode={phonicsMode}
        onTogglePhonics={() => setPhonicsMode((v) => !v)}
        cartoonEyes={cartoonEyes}
        onToggleCartoonEyes={() => setCartoonEyes((v) => !v)}
        countingDropActive={countingDropActive}
        onToggleCountingDrop={() => {
          const next = !countingDropActive;
          if (next) {
            deactivateAllModesExcept('edu_counting_drop');
            setMode('play');
          }
          setCountingDropActive(next);
        }}
        onSpawnGarageSet={handleSpawnGarageSet}
        onSpawnPlaygroundSet={handleSpawnPlaygroundSet}
        onOpenThumbnailStudio={() => {
          setProOpen(false);
          handleOpenThumbnailStudio();
        }}
        rescueModeActive={rescueModeActive}
        onToggleRescueMode={() => {
          const next = !rescueModeActive;
          if (next) {
            deactivateAllModesExcept('edu_rescue');
            setMode('play');
          } else {
            setRescueSubtitle(null);
          }
          recordKeyframeRef.current?.('rescue', next ? 'on' : 'off');
          setRescueModeActive(next);
        }}
        themeEffect={themeEffect}
        onChangeThemeEffect={(effect) => {
          setThemeEffect(effect);
          recordKeyframeRef.current?.('theme', effect);
        }}
        birthdaySettings={birthdaySettings}
        onChangeBirthday={(next) => {
          const turningOn = next.active && !birthdaySettings.active;
          setBirthdaySettings(next);
          if (turningOn) {
            recordKeyframeRef.current?.('birthday', 'on');
            audioEngine.unlock();
            if (next.autoSpell ?? true) {
              deactivateAllModesExcept('edu_spelling', { keepBirthday: true });
              const safeWord = (next.childName || 'ARKA').trim().toUpperCase();
              setSpelling((s) => ({
                ...s,
                active: true,
                rawInput: safeWord,
                wordIndex: 0,
                voiceLang: globalLang === 'id' ? 'id' : 'en',
              }));
              setMode('play');
              setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false, autoTraffic: false }));
              recordKeyframeRef.current?.('word', safeWord);
            }
            audioEngine.playBirthdaySongChime();
            audioEngine.playBirthdayVoice(buildBirthdayBanner(next, globalLang), globalLang);
          }
        }}
        onPlayBirthdaySong={() => {
          audioEngine.unlock();
          audioEngine.playBirthdaySongChime();
          audioEngine.playBirthdayVoice(buildBirthdayBanner(birthdaySettings, globalLang), globalLang);
        }}
        onStartBirthdayWithSpell={(next) => {
          const safeWord = (next.childName || 'ARKA').trim().toUpperCase();
          setBirthdaySettings({ ...next, active: true, autoSpell: true });
          recordKeyframeRef.current?.('birthday', 'on');
          recordKeyframeRef.current?.('word', safeWord);
          audioEngine.unlock();
          audioEngine.playBirthdaySongChime();
          audioEngine.playBirthdayVoice(buildBirthdayBanner(next, globalLang), globalLang);
          setSpelling((s) => ({
            ...s,
            active: true,
            rawInput: safeWord,
            wordIndex: 0,
            voiceLang: globalLang === 'id' ? 'id' : 'en',
          }));
          setMode('play');
          setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false }));
          setProOpen(false);
          const ctaLine = GLOBAL_LANGUAGES[globalLang].ctaNameRequest;
          setDriverCtaMsg(ctaLine);
          if (ctaTimerRef.current) window.clearTimeout(ctaTimerRef.current);
          ctaTimerRef.current = window.setTimeout(() => setDriverCtaMsg(null), 5500);
          showToast(`Pesta & Eja Nama "${safeWord}" dimulai!`);
        }}
        batchStatus={batchStatus}
        onStartBatchShorts={handleStartBatchShorts}
        onStopBatchShorts={stopBatchShorts}
        directorRecording={directorRecording}
        directorPlaying={directorPlaying}
        directorKeyframeCount={directorKeyframeCount}
        loadedScript={loadedScript}
        onToggleDirectorRecord={handleToggleDirectorRecord}
        onExportDirectorScript={handleExportDirectorScript}
        onImportDirectorScript={handleImportDirectorScript}
        onPlayDirectorScript={handlePlayDirectorScript}
        chatQueue={chatQueue}
        onAddChatCommands={handleAddChatCommands}
        onPopNextChat={handlePopNextChat}
        onRemoveChatItem={(id) => setChatQueue((prev) => prev.filter((item) => item.id !== id))}
        onClearChatQueue={() => setChatQueue([])}
        brandingSettings={brandingSettings}
        onChangeBranding={setBrandingSettings}
        onApplyThemePack={handleApplyThemePack}
        onExportThemePackZip={handleExportThemePackZip}
        onImportThemePackZip={handleImportThemePackZip}
        runtimePlugins={runtimePlugins}
        onRefreshRuntimePlugins={handleRefreshRuntimePlugins}
        onLoadRuntimePlugin={handleLoadRuntimePlugin}
      />
      {wizardState && (
        <ImportWizardModal
          file={wizardState.file}
          defaultKind={wizardState.defaultKind}
          defaultCategory={wizardState.defaultCategory}
          manifest={wizardState.manifest}
          busy={wizardState.busy}
          errorText={wizardState.errorText}
          onConfirm={handleConfirmImportWizard}
          onClose={() => setWizardState(null)}
        />
      )}
      {infoOpen && <InfoHelpModal onClose={() => setInfoOpen(false)} />}
      {saveMapOpen && (
        <SaveMapModal
          defaultName={mapName}
          onSave={handleSaveMapSlot}
          onClose={() => setSaveMapOpen(false)}
        />
      )}
      {clipsOpen && (
        <VideoClipsModal
          clips={videoClips}
          onDelete={(id) => setVideoClips((prev) => prev.filter((c) => c.id !== id))}
          onOpenThumbnail={(clip) => {
            setClipsOpen(false);
            handleOpenThumbnailStudio(clip);
          }}
          onClose={() => setClipsOpen(false)}
        />
      )}
      <ThumbnailStudioModal
        open={thumbStudioOpen}
        onClose={() => setThumbStudioOpen(false)}
        initialAspect={thumbStudioTarget?.aspect ?? recordAspect}
        initialFrameDataUrl={thumbStudioTarget?.frameDataUrl}
        initialMeta={thumbStudioTarget?.meta}
        globalLang={globalLang}
        wordsRaw={spelling.rawInput}
        presetName={mapName}
        channelName={brandingSettings.channelName}
        hasBirthday={birthdaySettings.active}
        birthdayName={birthdaySettings.childName}
        hasPlayground={objects.some((o) => isPlaygroundAsset(o.assetId))}
        onCaptureNewFrame={() => viewportRef.current?.captureThumbnail()}
        onToast={showToast}
      />

      <HighlightReelModal
        open={highlightReelOpen}
        events={highlightEvents}
        sceneName={mapName}
        onClear={() => setHighlightEvents([])}
        onToast={showToast}
        onClose={() => setHighlightReelOpen(false)}
      />

      {/* Elimination Race Countdown HUD */}
      {elimRace.active && !liveSettings.active && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-rose-950/90 border border-rose-400/70 text-rose-100 text-xs font-extrabold shadow-2xl flex items-center gap-3 pointer-events-auto">
          <span className="tracking-wider uppercase">
            ELIMINATION · 00:{String(elimRace.secLeft).padStart(2, '0')} · {elimRace.racerIds.length} tersisa
          </span>
          <button
            type="button"
            onClick={() => setElimRace({ active: false, racerIds: [], headingYaw: 0, secLeft: 0 })}
            className="px-2 py-0.5 rounded bg-slate-950/80 hover:bg-slate-900 text-rose-200 text-[10px] font-bold cursor-pointer"
          >
            Stop
          </button>
        </div>
      )}

      {/* Track Drawing Banner */}
      {runSettings.drawingTrack && mode === 'editor' && !liveSettings.active && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold shadow-xl flex items-center gap-3 pointer-events-auto">
          <span>Mode Gambar Lintasan: Klik tanah untuk menambah titik</span>
          <button
            type="button"
            onClick={() => setRunSettings((r) => ({ ...r, drawingTrack: false }))}
            className="px-2 py-0.5 rounded bg-slate-950 text-white text-[10px] cursor-pointer"
          >
            Selesai
          </button>
        </div>
      )}

      {/* Toast Notification (hidden in OBS Live Clean Feed, Mode Tempur, and Shorts recording) */}
      {toastMsg && !liveSettings.active && !battleSettings.active && !isRecordingVideo && (
        <div
          role="status"
          className={`fixed left-1/2 -translate-x-1/2 z-40 text-center px-4 py-2 rounded-lg bg-[#101722]/96 border border-amber-500/50 text-xs font-medium text-slate-100 shadow-2xl pointer-events-none ${
            mode === 'editor' ? 'bottom-[198px]' : recordAspect === '9:16' ? 'bottom-11' : 'bottom-36'
          } ${
            recordAspect === '9:16'
              ? 'max-w-[min(calc(100vh*9/16-28px),90vw)]'
              : 'max-w-[90vw]'
          }`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
