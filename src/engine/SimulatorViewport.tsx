import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AppMode,
  AudioSettings,
  BrushSettings,
  CameraMode,
  HudTelemetry,
  LightMode,
  LiveStudioSettings,
  QualityLevel,
  RecordFormat,
  RecordResolution,
  RecordedFrame,
  RecordedLayer,
  RunSettings,
  SceneObject,
  SpellingSettings,
  TerrainState,
  TurnSignal,
  VideoClip,
  VisualSettings,
} from '../sim/types.ts';
import {
  computeSpellingLayout,
  computeSpellingTimeline,
  isPointInSpellingCorridor,
  parseWordList,
  sampleSpellingPath,
  shortestAngleDelta,
  type SpellingLayout,
  type SpellingRouteArchetype,
} from '../sim/spelling.ts';
import type { SpellingHudState } from '../components/SpellingPanel.tsx';
import { getPreset } from '../sim/catalog.ts';
import {
  computeBounceSpeed,
  computeCoverCrop,
  computeDayNightPhase,
  computeTreeToppleState,
  computeVehicleDent,
  getRecordDimensions,
  getShapeLabel,
  isHeavyStructure,
  isObjectStuckOrOutOfBounds,
  isSolidObstacle,
  ALPHABET_LETTERS,
  SHAPE_DEFS,
  isTreeAsset,
  isWeaponHittable,
  normalizeAlphabetLetter,
  normalizeShapeKind,
  pickAutoCameraShot,
} from '../sim/pluggable.ts';
import {
  formatColoredVehicleName,
  getAnimalEduInfo,
  getEcoConfig,
  getNumberWordEn,
  normalizeNumberValue,
  pickRandomTunnelColor,
  pickSpellingCameraShot,
  stepQuizAutoSeek,
} from '../sim/edu.ts';
import {
  GLOBAL_LANGUAGES,
  buildBirthdayBanner,
  checkColorSortMatch,
  computeRescueStoryFrame,
  createCountingDropState,
  getBirthdaySafeName,
  getGlobalNumberWord,
  getThemeEffectConfig,
  stepCountingDrop,
  type BirthdaySettings,
  type BrandingSettings,
  type GlobalLangCode,
  type SceneThemeEffect,
} from '../sim/studioPro.ts';
import {
  computeDominoFallAngle,
  computeTrampolineBounce,
  computeWobbleBridgeState,
  findNextChainDomino,
  stepSwingGateSpring,
} from '../sim/playground.ts';
import {
  applyDirtToColorHex,
  stepCarWashCycle,
  stepVehicleDirt,
  type CarWashState,
} from '../sim/carwash.ts';
import {
  applyDamageTick,
  computeTrafficSeparation,
  getBiomeVisualConfig,
  getVehicleRole,
  isAutonomousTrafficEligible,
  isFireRespawnReady,
  pickTrafficTarget,
  shouldTriggerCameraShake,
  shouldTriggerEduTts,
  stepAutonomousTrafficPose,
  type TrafficAgentState,
  type TrafficNeighbor,
  type VehicleFireState,
} from '../sim/traffic.ts';
import {
  computeAutoVehicleLights,
  computeSirenState,
  computeTireSurfaceEffect,
  findNearestBurningTarget,
  findNearestDamagedTarget,
  getEmergencyRole,
  stepFireExtinguish,
  stepLightningState,
  stepSlowMoState,
  triggerSlowMo,
  type EmergencyCandidate,
  type LightningState,
  type SlowMoState,
} from '../sim/realism.ts';
import {
  createRainStreakTexture,
  createRealisticVfxSystem,
  createScorchTexture,
  createShockwaveTexture,
  createSkidTexture,
  createSmokeTexture,
} from './realisticFx.ts';
import {
  SNIPER_WEAPON,
  canFireWeapon,
  computeWeaponSpawn,
  findWeaponTargetInCone,
  getWeaponById,
  getWeaponCooldownRatio,
  getWeaponForAsset,
  getWeaponForObject,
  stepProjectileMotion,
  WEAPON_HOTKEY,
  type WeaponSpec,
} from '../sim/weapons.ts';
import { getWeaponFireProfile } from '../sim/weaponVisuals.ts';
import {
  BATTLE_BARREL_BLAST_RADIUS,
  BATTLE_BOSS_MAX_HP_SCALE,
  BATTLE_GANK_MAX_HP_SCALE,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_MONSTER_MAX_HP_SCALE,
  BATTLE_RIVAL_RESPAWN_SEC,
  HERO_SKIN_PRESETS,
  applyBattleDamage,
  computeAimPitch,
  computeAirDropSpawn,
  computeAirstrikeTargets,
  computeBattleArenaLimit,
  computeBattleMovement,
  computeChaseWaypoints,
  computeShortsFocusCamera,
  computeSniperAimPoint,
  canBeBattleHero,
  findChainExplosionTargets,
  NINJA_CLOSE_JUMP_HEIGHT,
  NINJA_FINISHER_HEIGHT,
  NINJA_LEAP_COOLDOWN_SEC,
  NINJA_LEAP_DURATION_SEC,
  NINJA_MELEE_REACH,
  canNinjaMeleeSlash,
  computeNinjaJumpSlashFrame,
  isBattleCombatant,
  isGankMotorAsset,
  isHeroCharacter,
  isMonsterAsset,
  isNaturalNightHeroAsset,
  isNinjaAsset,
  isRoboCopAsset,
  isRobloxCharacter,
  isSuperheroAsset,
  nextNinjaComboStep,
  shouldBossSummonMinions,
  shouldNinjaLeap,
  type NinjaComboStep,
  DEFAULT_HERO_USERNAME,
  pickBattleTarget,
  pickRandomPatrolPoint,
  pickRivalWeaponId,
  sanitizeHeroUsername,
  computeBattleTotalKills,
  stepAutoDirectorState,
  stepRagdollBody,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleDirectorAngle,
  type BattleDirectorState,
  type BattleHudState,
  type BattleMoveMode,
  type BattleSettings,
  type BattleTargetCandidate,
} from '../sim/battle.ts';
import {
  checkMeleeParryClash,
  computeRammingDamageBonus,
} from '../sim/meleeDuel.ts';
import {
  canTriggerMeleeParry,
  computeMonsterStompPose,
  pickFallbackMainActor,
  pickPlayMainCharacter,
  resolveActorSurfaceY,
  resolveTourMainActor,
  shouldAutoTrafficMoveActor,
  stepActorAirHop,
} from '../sim/actorModes.ts';
import {
  createLivingWanderState,
  isLivingCreature,
  nudgeOutsideSpellingCorridor,
  shouldLivingCreatureRoam,
  stepLivingCreatureWander,
  type LivingWanderState,
} from '../sim/livingWorld.ts';
import {
  createNaturalMotionState,
  getNaturalGaitStyle,
  isNaturalCharacterId,
  stepNaturalCharacterPose,
  type NaturalMotionState,
} from '../sim/naturalMotion.ts';
import { createWeaponVisualSystem } from './weaponFx.ts';
import { drawStudioOverlaysOnCanvas, type BattleCanvasHudData } from './recordOverlays.ts';
import {
  computeCompassHeading,
  formatCallsign,
  formatWeaponCooldownPct,
  getEnglishWeaponHudInfo,
  projectMinimapBlip,
  pruneKillFeed,
  pushKillFeedEntry,
  updateBattleStreak,
  type BattleEventBadge,
  type BattleKillFeedEntry,
  type BattleMinimapBlip,
  type BattleStreakState,
} from '../sim/battleHud.ts';
import {
  applyCoverDamage,
  computeDerbyRamImpact,
  computeDerbyRingRadius,
  createBossTelegraphAttack,
  createCoverState,
  createHeroEvolutionState,
  createKothZoneState,
  getCoverColorForStage,
  isOutsideDerbyRing,
  isPointInTelegraph,
  pickNextKothAnchor,
  registerHeroKillEvolution,
  stepBossTelegraph,
  stepHeroEvolution,
  stepKothZone,
  type BossTelegraphAttack,
  type DestructibleCoverState,
  type HeroEvolutionState,
  type KothZoneState,
} from '../sim/battleV4.ts';
import {
  applyTerrainBrush,
  computeCirclePush,
  normalizeAngleDeg,
  sampleRecordedLayer,
  sampleSurfaceHeight,
  sampleTerrainHeight,
  sampleTerrainNormal,
  sampleWaypointPath,
  CHARACTER_JUMP_IMPULSE,
  stepAircraftKinematics,
  stepGroundJump,
  stepTrailerHitch,
  stepVehicleKinematics,
  VEHICLE_JUMP_IMPULSE,
  type VehicleDynState,
} from '../sim/physics.ts';
import {
  createVehicleChassisState,
  resolveVehicleProfile,
  stepVehicleChassis,
  type VehicleChassisState,
} from '../sim/vehicleDynamics.ts';
import {
  computeAircraftMotion,
  computeBoatMotion,
} from '../sim/craftMotion.ts';
import { computeAnimalMotion } from '../sim/animalMotion.ts';
import {
  computeBalloonMotion,
  computeBarrierBeacon,
  computeBarrelWarnPulse,
  computeCandleFlame,
  computeLampHalo,
  computeRingGateMotion,
  computeTreeSway,
} from '../sim/environmentMotion.ts';
import {
  applyDecalToRig,
  buildSceneObjectRig,
  updateRigColor,
  type ModelRig,
} from './models.ts';
import {
  buildColorExitPhrase,
  computeTunnelSprayProgress,
  formatPaintTunnelDecal,
  parsePaintTunnelSpec,
  pickNextBoothColor,
  resolveActiveColorList,
  type BoothCycleState,
  type ColorTunnelSettings,
  type PaintTunnelSpec,
} from '../sim/colorTunnel.ts';
import { updatePaintBoothColor } from '../props/facilities/color_tunnel/model.ts';
import { getCachedCustomModel } from './modelLoader.ts';
import {
  createContactShadowTexture,
  createTerrainDetailTexture,
} from './proceduralTextures.ts';
import {
  getRecordMimeCandidates,
  pickRecordMimeType,
  resolveActiveEngineAudio,
  type EngineAudioCandidate,
  type StudioAudioEngine,
} from './audio.ts';
import {
  computeModeTransitionCleanup,
  isBackgroundMoverInteraction,
  resolveActiveModeProfile,
  shouldHideBackgroundMovers,
  type ModeId,
} from '../sim/modeSandbox.ts';
import { createGuessSoundStage } from './guessSound3d.ts';
import {
  computeGuessSoundDrivePose,
  getSoundQuizLabel,
  type GuessSoundEpisodePlan,
  type GuessSoundHudSnapshot,
} from '../sim/eduModes/guessSound.ts';
import {
  createAutoEduMachine,
  getEpisodeProgress,
  getPhaseProgress,
  startAutoEduMachine,
  stepAutoEduMachine,
  type AutoEduMachineState,
} from '../sim/eduPhaseMachine.ts';
import type { EpisodeFormatPreset } from '../sim/eduAutoDirector.ts';
import { computeNeonPlanksLayout, createNeonPlanksRig } from './neonPlanks.ts';
import {
  carveTerrainCrater,
  computeBorderTreeData,
  createWorldPropSmash,
  getBorderTreePose,
  NEON_PLANK_COLLIDER,
  stepWorldPropSmash,
  testObbCirclePush,
  testObbProjectileHit,
  type BorderTreeData,
  type WorldPropSmashState,
} from '../sim/worldColliders.ts';
import {
  DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
  computeAdBillboardPlacements,
  createAdBillboardSmash,
  shouldProtectAdBillboard,
  stepAdBillboardSmash,
  type AdBillboardPlacement,
  type AdBillboardSmashState,
  type AdBillboardsConfig,
  type EduBrandingZone,
  type EduOrderedTarget,
  type EduStrategicContext,
  type WashStationTarget,
} from '../sim/adBillboards.ts';
import {
  normalizeAdModeKey,
  resolveEffectiveAdVideoFormat,
  validateAdPlacements,
  type AdEffectiveVideoFormat,
  type AdModeKey,
  type AdValidationReport,
} from '../sim/adPlatform.ts';
import { getMapAdSlotsFile } from '../maps/loader.ts';
import {
  computeProjectedCoverageRatio,
  computeShortsNdcClipHalfX,
  createProofOfPlayStore,
  loadProofOfPlayEntries,
  recordVisibilitySample,
  saveProofOfPlayEntries,
} from '../sim/adProofOfPlay.ts';
import {
  computeAdBillboardZoomCamera,
  createAdZoomState,
  isAdZoomSurfaceModeEligible,
  stepAdZoomDirector,
  type AdZoomCandidate,
} from '../sim/adZoomDirector.ts';
import {
  createAdBillboardRig,
  type AdBillboardRig,
} from './adBillboards3d.ts';

export interface SimulatorViewportHandle {
  focusObject: (id: string) => void;
  resetCamera: () => void;
  captureThumbnail: () => string | undefined;
  captureHighResPng: (w?: number, h?: number) => string | undefined;
  renderPreviewThumbnail: (customModelKey: string) => string | undefined;
  snapAllObjectsToGround: () => void;
  resetDestructibles: () => void;
  resetRunVehicles: () => void;
  repairActiveVehicle: () => void;
  fireActiveWeapon: () => void;
  enterOrExitVehicle: () => void;
  switchActiveVehicle: (targetId: string) => void;
  toggleTrailerHitch: () => void;
  startVideoRecording: (
    aspect: '16:9' | '9:16',
    resolution?: RecordResolution,
    customName?: string,
    preferredFormat?: RecordFormat,
  ) => boolean;
  stopVideoRecording: () => void;
  startLayerRecording: () => void;
  stopLayerRecording: () => RecordedLayer | null;
  getObjectsLiveSnapshot: () => SceneObject[];
}

export interface SimulatorViewportProps {
  mode: AppMode;
  quality: QualityLevel;
  terrain: TerrainState;
  objects: SceneObject[];
  selectedId: string | null;
  visual: VisualSettings;
  audioSettings: AudioSettings;
  brush: BrushSettings;
  runSettings: RunSettings;
  cameraMode: CameraMode;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  hoverActive: boolean;
  hornPressed: boolean;
  touchInput: { throttle: number; steer: number; brake: boolean; ascend: number };
  recordedLayers: RecordedLayer[];
  audioEngine: StudioAudioEngine;
  liveSettings?: LiveStudioSettings;
  libraryVersion?: number;
  onSelectObject: (id: string | null) => void;
  onObjectTransform: (id: string, pos: { x: number; y: number; z: number }, rotY: number) => void;
  onAddWaypoint: (targetId: string, point: { x: number; y: number; z: number }) => void;
  onTerrainChange: (next: TerrainState) => void;
  onTelemetry: (t: HudTelemetry) => void;
  onVideoSaved: (clip: VideoClip) => void;
  onToast: (msg: string) => void;
  onFocusedObjectChange?: (obj: SceneObject | null) => void;
  onAutoStopRun?: () => void;
  onRequestTogglePlay?: () => void;
  onLightCycle?: () => void;
  onHoverToggle?: () => void;
  onLetterHit?: (letter: string, color: string) => void;
  onShapeHit?: (shapeLabel: string, color: string) => void;
  onNumberHit?: (num: number, color: string) => void;
  onAnimalHit?: (assetId: string) => void;
  onColorWash?: (objectId: string, newColorHex: string, phrase: string) => void;
  colorTunnelSettings?: ColorTunnelSettings;
  onPaintTunnelExit?: (actorId: string, spec: PaintTunnelSpec, phrase: string) => void;
  quizTargetId?: string | null;
  onQuizHit?: (objectId: string) => void;
  ecoMode?: boolean;
  spelling?: SpellingSettings;
  onSpellingHud?: (state: SpellingHudState | null) => void;
  onSpellingWordIndex?: (nextIndex: number) => void;
  globalLang?: GlobalLangCode;
  phonicsMode?: boolean;
  cartoonEyes?: boolean;
  countingDropActive?: boolean;
  rescueModeActive?: boolean;
  themeEffect?: SceneThemeEffect;
  birthdaySettings?: BirthdaySettings;
  brandingSettings?: BrandingSettings;
  adBillboardsConfig?: AdBillboardsConfig;
  adBillboardsResetNonce?: number;
  activeStudioSubMode?: string;
  adSurfaceMode?: 'battle' | 'track' | 'free' | 'manual';
  onAdValidationReport?: (report: AdValidationReport) => void;
  onGarageSort?: (colorKey: string, matched: boolean, phrase: string) => void;
  onCountingTick?: (count: number, word: string) => void;
  onPlaygroundEvent?: (kind: string, label: string, color: string) => void;
  onRescueActChange?: (actIndex: 0 | 1 | 2, subtitle: string) => void;
  onBirthdayFinale?: (word: string) => void;
  onDriverCta?: (line: string) => void;
  recordAspect?: '16:9' | '9:16';
  spellingHud?: SpellingHudState | null;
  birthdayFinale?: { name: string; message: string; seq: number } | null;
  driverCtaMsg?: string | null;
  rescueSubtitle?: string | null;
  eduPopup?: { tag: string; big: string; label: string; color: string } | null;
  quizBanner?: { prompt: string; targetLabel: string; targetColor: string; score: number } | null;
  battleSettings?: BattleSettings;
  onBattleHud?: (state: BattleHudState | null) => void;
  onHeroHitMarker?: (kind: 'hit' | 'kill') => void;
  onWaveCleared?: (waveNumber: number) => void;
  onAirDropPickup?: () => void;
  onBossSummonMinions?: (bossPos: { x: number; y: number; z: number }) => void;
  onHighlightEvent?: (
    kind: 'ko' | 'explosion' | 'boss_summon' | 'parry' | 'ramming',
    title: string,
    detail: string,
    timeSec: number,
  ) => void;
  guessSoundPlan?: GuessSoundEpisodePlan | null;
  guessSoundFormat?: EpisodeFormatPreset;
  guessSoundRunSeq?: number;
  onGuessSoundHud?: (hud: GuessSoundHudSnapshot | null) => void;
}

const PAINT_COLORS = [
  new THREE.Color('#6c9c52'), // 0: base (replaced by preset tint)
  new THREE.Color('#5a8f46'), // 1: grass
  new THREE.Color('#8e6e48'), // 2: soil
  new THREE.Color('#d2b782'), // 3: sand
  new THREE.Color('#3b424c'), // 4: asphalt
  new THREE.Color('#8a8c88'), // 5: gravel
];

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
    }
  } catch {
    // ignore
  }
  return false;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export const SimulatorViewport = forwardRef<SimulatorViewportHandle, SimulatorViewportProps>(
  function SimulatorViewport(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    // Runtime mutable refs accessed by imperative handles and animation loop
    const sceneApiRef = useRef<{
      focusObject: (id: string) => void;
      resetCamera: () => void;
      captureThumbnail: () => string | undefined;
      captureHighResPng: (w?: number, h?: number) => string | undefined;
      renderPreviewThumbnail: (customModelKey: string) => string | undefined;
      snapAllObjectsToGround: () => void;
      resetDestructibles: () => void;
      resetRunVehicles: () => void;
      repairActiveVehicle: () => void;
      fireActiveWeapon: () => void;
      enterOrExitVehicle: () => void;
      switchActiveVehicle: (targetId: string) => void;
      toggleTrailerHitch: () => void;
      startVideoRecording: (
        aspect: '16:9' | '9:16',
        resolution?: RecordResolution,
        customName?: string,
        preferredFormat?: RecordFormat,
      ) => boolean;
      stopVideoRecording: () => void;
      startLayerRecording: () => void;
      stopLayerRecording: () => RecordedLayer | null;
      getObjectsLiveSnapshot: () => SceneObject[];
    } | null>(null);

    useImperativeHandle(ref, () => ({
      focusObject: (id) => sceneApiRef.current?.focusObject(id),
      resetCamera: () => sceneApiRef.current?.resetCamera(),
      captureThumbnail: () => sceneApiRef.current?.captureThumbnail(),
      captureHighResPng: (w, h) => sceneApiRef.current?.captureHighResPng(w, h),
      renderPreviewThumbnail: (k) => sceneApiRef.current?.renderPreviewThumbnail(k),
      snapAllObjectsToGround: () => sceneApiRef.current?.snapAllObjectsToGround(),
      resetDestructibles: () => sceneApiRef.current?.resetDestructibles(),
      resetRunVehicles: () => sceneApiRef.current?.resetRunVehicles(),
      repairActiveVehicle: () => sceneApiRef.current?.repairActiveVehicle(),
      fireActiveWeapon: () => sceneApiRef.current?.fireActiveWeapon(),
      enterOrExitVehicle: () => sceneApiRef.current?.enterOrExitVehicle(),
      switchActiveVehicle: (targetId) => sceneApiRef.current?.switchActiveVehicle(targetId),
      toggleTrailerHitch: () => sceneApiRef.current?.toggleTrailerHitch(),
      startVideoRecording: (aspect, res, customName, preferredFormat) =>
        sceneApiRef.current?.startVideoRecording(aspect, res, customName, preferredFormat) ?? false,
      stopVideoRecording: () => sceneApiRef.current?.stopVideoRecording(),
      startLayerRecording: () => sceneApiRef.current?.startLayerRecording(),
      stopLayerRecording: () => sceneApiRef.current?.stopLayerRecording() ?? null,
      getObjectsLiveSnapshot: () => sceneApiRef.current?.getObjectsLiveSnapshot() ?? propsRef.current.objects,
    }));

    // Track object/terrain sync keys inside refs
    const terrainSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const objectsSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const visualSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const qualitySyncRef = useRef<{ dirty: boolean }>({ dirty: true });

    useEffect(() => {
      terrainSyncRef.current.dirty = true;
    }, [props.terrain, props.libraryVersion]);

    useEffect(() => {
      objectsSyncRef.current.dirty = true;
    }, [props.objects, props.selectedId, props.libraryVersion]);

    useEffect(() => {
      visualSyncRef.current.dirty = true;
    }, [props.visual]);

    useEffect(() => {
      qualitySyncRef.current.dirty = true;
    }, [props.quality, props.ecoMode]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      const isSoftwareGl = detectSoftwareWebGL(renderer);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, propsRef.current.quality === 'high' ? 2 : 1.5),
      );
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = propsRef.current.visual.exposure;
      renderer.shadowMap.enabled = !isSoftwareGl && propsRef.current.quality !== 'low';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.touchAction = 'none';

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#9ec9ea');
      scene.fog = new THREE.FogExp2('#c5e0f4', 0.0052);

      // PMREM Studio environment reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environmentIntensity = 0.72;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(52, width / height, 0.25, 2200);
      camera.position.set(18, 13, 28);

      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minDistance = 4;
      controls.maxDistance = 320;
      controls.target.set(0, 1.5, -2);
      controls.update();
      let adZoomOrbitDragging = false;
      controls.addEventListener('start', () => {
        adZoomOrbitDragging = true;
      });
      controls.addEventListener('end', () => {
        adZoomOrbitDragging = false;
      });

      // Lighting
      const hemi = new THREE.HemisphereLight('#c8e4ff', '#6d624c', 0.85);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight('#fff2d6', 2.1);
      sun.position.set(40, 56, 36);
      sun.castShadow = !isSoftwareGl;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 180;
      const d = 48;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.04;
      scene.add(sun);
      scene.add(sun.target);

      const fillLight = new THREE.DirectionalLight('#b4d4f8', 0.45);
      fillLight.position.set(-30, 22, -25);
      scene.add(fillLight);

      // Terrain mesh (dynamically resized in syncTerrain)
      const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const terrainTex = createTerrainDetailTexture(maxAniso);
      const initT = propsRef.current.terrain;
      let currentTerrainSize = initT.size;
      let currentTerrainRes = initT.res;
      terrainTex.map.repeat.set(Math.max(22, initT.size / 7.5), Math.max(22, initT.size / 7.5));
      terrainTex.bumpMap.repeat.set(Math.max(22, initT.size / 7.5), Math.max(22, initT.size / 7.5));
      const terrainGeo = new THREE.PlaneGeometry(initT.size, initT.size, initT.res - 1, initT.res - 1);
      terrainGeo.rotateX(-Math.PI / 2);
      const terrainMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: terrainTex.map,
        bumpMap: terrainTex.bumpMap,
        bumpScale: 0.14,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
      });
      const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
      terrainMesh.receiveShadow = true;
      terrainMesh.name = 'terrain';
      scene.add(terrainMesh);

      // Pluggable 3D custom map mesh container (used for raycast ground collision)
      let customMapGroup: THREE.Group | null = null;
      let loadedCustomMapKey: string | null = null;
      const groundRaycaster = new THREE.Raycaster();
      const _rayOrigin = new THREE.Vector3();
      const _rayDown = new THREE.Vector3(0, -1, 0);

      const sampleWorldGround = (t: TerrainState, objs: SceneObject[], x: number, z: number): number => {
        if (customMapGroup) {
          _rayOrigin.set(x, 260, z);
          groundRaycaster.set(_rayOrigin, _rayDown);
          const hits = groundRaycaster.intersectObject(customMapGroup, true);
          if (hits.length > 0 && Number.isFinite(hits[0].point.y)) {
            return hits[0].point.y;
          }
        }
        return sampleSurfaceHeight(t, objs, x, z);
      };

      // Extended horizon apron so ground never looks like a floating slab
      const horizonApron = new THREE.Mesh(
        new THREE.RingGeometry(initT.size * 0.48, initT.size * 3.0, 48),
        new THREE.MeshStandardMaterial({ color: '#618253', roughness: 0.96, metalness: 0 }),
      );
      horizonApron.rotation.x = -Math.PI / 2;
      horizonApron.position.y = -0.22;
      scene.add(horizonApron);

      // Coastal water plane (toggled by preset)
      const waterMat = new THREE.MeshStandardMaterial({
        color: '#257da8',
        roughness: 0.18,
        metalness: 0.18,
        transparent: true,
        opacity: 0.82,
      });
      const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(initT.size * 3.2, initT.size * 3.2), waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.y = -0.35;
      waterMesh.visible = false;
      scene.add(waterMesh);

      // Perimeter instanced trees for rich outdoor world boundary
      const borderTreeTrunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.0, 6);
      const borderTreeCrownGeo = new THREE.ConeGeometry(2.5, 5.4, 7);
      const borderTreeCount = 96;
      const borderTrunks = new THREE.InstancedMesh(
        borderTreeTrunkGeo,
        new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.95 }),
        borderTreeCount,
      );
      const borderCrowns = new THREE.InstancedMesh(
        borderTreeCrownGeo,
        new THREE.MeshStandardMaterial({ color: '#2e6333', roughness: 0.9 }),
        borderTreeCount,
      );
      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();
      const _treeQuat = new THREE.Quaternion();
      const _treeTiltQuat = new THREE.Quaternion();
      const _treeYawQuat = new THREE.Quaternion();
      const _treeAxis = new THREE.Vector3();
      const _treeUp = new THREE.Vector3(0, 1, 0);
      const _treeOffset = new THREE.Vector3();
      let borderTrees: BorderTreeData[] = [];
      let borderTreeDirty = false;
      const applyBorderTreeInstance = (tree: BorderTreeData, nowSec: number) => {
        const pose = getBorderTreePose(tree, nowSec);
        const effScale = tree.scale * pose.scale;
        _treeYawQuat.setFromAxisAngle(_treeUp, tree.rotY);
        if (pose.tiltRad > 0.001) {
          _treeAxis.set(tree.axisX, 0, tree.axisZ).normalize();
          _treeTiltQuat.setFromAxisAngle(_treeAxis, pose.tiltRad);
          _treeQuat.multiplyQuaternions(_treeTiltQuat, _treeYawQuat);
        } else {
          _treeQuat.copy(_treeYawQuat);
        }
        // Trunk centered at local +1.5 * effScale
        _treeOffset.set(0, 1.5 * effScale, 0).applyQuaternion(_treeQuat);
        dummy.position.set(tree.x + _treeOffset.x, tree.y + _treeOffset.y, tree.z + _treeOffset.z);
        dummy.quaternion.copy(_treeQuat);
        dummy.scale.set(effScale, effScale, effScale);
        dummy.updateMatrix();
        borderTrunks.setMatrixAt(tree.index, dummy.matrix);

        // Crown centered at local +4.4 * effScale
        _treeOffset.set(0, 4.4 * effScale, 0).applyQuaternion(_treeQuat);
        dummy.position.set(tree.x + _treeOffset.x, tree.y + _treeOffset.y, tree.z + _treeOffset.z);
        dummy.quaternion.copy(_treeQuat);
        dummy.scale.set(effScale, effScale, effScale);
        dummy.updateMatrix();
        borderCrowns.setMatrixAt(tree.index, dummy.matrix);
        borderTreeDirty = true;
      };
      const layoutPerimeterTrees = (t: TerrainState) => {
        borderTrees = computeBorderTreeData(borderTreeCount, t.size, (px, pz) => sampleTerrainHeight(t, px, pz));
        for (let i = 0; i < borderTrees.length; i++) {
          applyBorderTreeInstance(borderTrees[i], 0);
          tint.setHSL(0.29 + ((i % 5) - 2) * 0.015, 0.38, 0.28 + ((i % 4) * 0.03));
          borderCrowns.setColorAt(i, tint);
        }
        borderTrunks.instanceMatrix.needsUpdate = true;
        borderCrowns.instanceMatrix.needsUpdate = true;
        if (borderCrowns.instanceColor) borderCrowns.instanceColor.needsUpdate = true;
        borderTreeDirty = false;
      };
      layoutPerimeterTrees(initT);
      scene.add(borderTrunks, borderCrowns);

      // Base height/paint snapshots so explosive terrain craters cap cleanly and reset on demand
      let terrainBaseHeights: number[] = initT.heights.slice();
      let terrainBasePaint: number[] = initT.paint.slice();
      let lastTerrainPresetKey = `${initT.presetId}:${initT.size}:${initT.res}`;

      // Smash state for hardcoded world props: floworkos.com plank, SUBSCRIBE plank, counting tower, birthday cake
      const worldBillboardSmash = new Map<'domain' | 'cta', WorldPropSmashState>();
      const studioPropSmash = new Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>();

      // Soft contact shadow decal texture
      const contactShadowTex = createContactShadowTexture();

      // Selection ring
      const selectionRing = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.38, 32),
        new THREE.MeshBasicMaterial({
          color: '#f59e0b',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        }),
      );
      selectionRing.rotation.x = -Math.PI / 2;
      selectionRing.visible = false;
      scene.add(selectionRing);

      // Primary (Objek Utama) & Secondary (Objek Ke-2) halo rings
      const primaryRoleRing = new THREE.Mesh(
        new THREE.RingGeometry(1.08, 1.24, 32),
        new THREE.MeshBasicMaterial({
          color: '#10b981',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      );
      primaryRoleRing.rotation.x = -Math.PI / 2;
      primaryRoleRing.visible = false;
      scene.add(primaryRoleRing);

      const secondaryRoleRing = new THREE.Mesh(
        new THREE.RingGeometry(1.08, 1.24, 32),
        new THREE.MeshBasicMaterial({
          color: '#0ea5e9',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      );
      secondaryRoleRing.rotation.x = -Math.PI / 2;
      secondaryRoleRing.visible = false;
      scene.add(secondaryRoleRing);

      // Sky cloud deck for the Udara biome
      const cloudDeckGroup = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.95,
        metalness: 0,
        transparent: true,
        opacity: 0.9,
      });
      const cloudPuffGeo = new THREE.SphereGeometry(1, 10, 8);
      for (let i = 0; i < 24; i++) {
        const cluster = new THREE.Group();
        const ang = (i / 24) * Math.PI * 2;
        const rad = 52 + (i % 4) * 26;
        cluster.position.set(Math.cos(ang) * rad, -2.5 + (i % 5) * 4.5, Math.sin(ang) * rad);
        cluster.userData.baseX = cluster.position.x;
        cluster.userData.baseZ = cluster.position.z;
        cluster.userData.speed = 0.8 + (i % 3) * 0.5;
        for (let p = 0; p < 3; p++) {
          const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
          puff.scale.set(6.5 + p * 1.4, 2.5 + (p === 1 ? 1.2 : 0), 4.8 + p * 0.9);
          puff.position.set((p - 1) * 5.2, p === 1 ? 1.1 : 0, (p % 2) * 1.5);
          cluster.add(puff);
        }
        cloudDeckGroup.add(cluster);
      }
      cloudDeckGroup.visible = false;
      scene.add(cloudDeckGroup);

      // Soft round radial glow sprite shared by stars & fireflies (prevents harsh square WebGL points)
      const createGlowPointTexture = (): THREE.CanvasTexture => {
        const size = 64;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d')!;
        const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.28, 'rgba(255,255,255,0.85)');
        g.addColorStop(0.6, 'rgba(255,255,255,0.22)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        return tex;
      };
      const glowPointTex = createGlowPointTexture();

      // Night sky atmosphere: twinkling starfield + glowing moon (shown whenever timeOfDay === 'malam')
      const nightSkyGroup = new THREE.Group();
      nightSkyGroup.visible = false;
      const starCount = 520;
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const theta = ((i * 2.399963) % (Math.PI * 2));
        const phi = Math.acos(0.06 + (((i * 0.618034) % 1) * 0.92));
        const sr = 215 + (i % 5) * 14;
        starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * sr;
        starPos[i * 3 + 1] = Math.cos(phi) * sr;
        starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * sr;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const starMat = new THREE.PointsMaterial({
        color: '#e0f2fe',
        size: 3.1,
        map: glowPointTex,
        alphaTest: 0.02,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
      const starPoints = new THREE.Points(starGeo, starMat);
      nightSkyGroup.add(starPoints);

      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(8.5, 20, 16),
        new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false }),
      );
      moonMesh.position.set(-56, 54, -172);
      nightSkyGroup.add(moonMesh);

      const moonHalo = new THREE.Mesh(
        new THREE.SphereGeometry(16.5, 16, 12),
        new THREE.MeshBasicMaterial({
          color: '#bae6fd',
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false,
        }),
      );
      moonHalo.position.copy(moonMesh.position);
      nightSkyGroup.add(moonHalo);
      scene.add(nightSkyGroup);

      // Northern aurora ribbons (visible only on teluk_aurora biome)
      const auroraGroup = new THREE.Group();
      auroraGroup.visible = false;
      const auroraColors = ['#34d399', '#22d3ee', '#a78bfa'];
      const auroraMats: THREE.MeshBasicMaterial[] = [];
      for (let i = 0; i < 3; i++) {
        const curvePts: THREE.Vector3[] = [];
        for (let s = 0; s <= 12; s++) {
          const u = s / 12;
          const x = (u - 0.5) * 260;
          const y = 30 + i * 9 + Math.sin(u * Math.PI * 2 + i * 1.1) * 7.5;
          const z = -125 - i * 16 + Math.cos(u * Math.PI * 2.5 + i) * 18;
          curvePts.push(new THREE.Vector3(x, y, z));
        }
        const curve = new THREE.CatmullRomCurve3(curvePts);
        const tubeGeo = new THREE.TubeGeometry(curve, 40, 5.2 - i * 0.65, 6, false);
        const aMat = new THREE.MeshBasicMaterial({
          color: auroraColors[i],
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          fog: false,
        });
        auroraMats.push(aMat);
        const band = new THREE.Mesh(tubeGeo, aMat);
        band.scale.set(1, 2.1, 0.38);
        band.userData.baseY = band.position.y;
        auroraGroup.add(band);
      }
      scene.add(auroraGroup);

      // Floating glowing fireflies / festival ember motes (festival_lampion & hutan_kunang)
      const fireflyCount = 130;
      const fireflyBase = new Float32Array(fireflyCount * 3);
      const fireflyPos = new Float32Array(fireflyCount * 3);
      for (let i = 0; i < fireflyCount; i++) {
        const fx = Math.sin(i * 12.9898) * 58;
        const fy = 0.8 + ((i * 0.371) % 1) * 9.5;
        const fz = Math.cos(i * 78.233) * 58;
        fireflyBase[i * 3] = fx;
        fireflyBase[i * 3 + 1] = fy;
        fireflyBase[i * 3 + 2] = fz;
        fireflyPos[i * 3] = fx;
        fireflyPos[i * 3 + 1] = fy;
        fireflyPos[i * 3 + 2] = fz;
      }
      const fireflyGeo = new THREE.BufferGeometry();
      fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
      const fireflyMat = new THREE.PointsMaterial({
        color: '#fde047',
        size: 1.35,
        map: glowPointTex,
        alphaTest: 0.02,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
      fireflyPoints.visible = false;
      fireflyPoints.frustumCulled = false;
      scene.add(fireflyPoints);

      // Realistic volumetric VFX system (additive fire/sparks, billowing smoke/steam/mist, continuous pressurized water jet)
      const realisticVfx = createRealisticVfxSystem(scene);
      const weaponFx = createWeaponVisualSystem(scene);
      const weaponCooldownMap = new Map<string, number>();
      let manualWaterJetUntil = 0;
      let manualWaterJetOrigin = new THREE.Vector3();
      let manualWaterJetTarget = new THREE.Vector3();
      const scorchTex = createScorchTexture();
      const skidTex = createSkidTexture();
      const shockwaveTex = createShockwaveTexture();
      const rainStreakTex = createRainStreakTexture();
      const softSnowTex = createSmokeTexture();

      // Explosion shockwave ring & capped fire lights (<= 2 unshadowed lights for GPU budget)
      const shockwaveMat = new THREE.MeshBasicMaterial({
        map: shockwaveTex,
        color: '#ffb870',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const shockwaveMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shockwaveMat);
      shockwaveMesh.rotation.x = -Math.PI / 2;
      shockwaveMesh.visible = false;
      scene.add(shockwaveMesh);

      const fireLights = [
        new THREE.PointLight('#ff7b1a', 0, 22, 1.5),
        new THREE.PointLight('#ff5a14', 0, 22, 1.5),
      ];
      fireLights.forEach((l) => scene.add(l));

      // Pooled feathered charcoal explosion scorch decals beneath burning/exploded vehicles
      const scorchGeo = new THREE.PlaneGeometry(5.8, 5.8);
      const scorchPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[] = [];
      for (let i = 0; i < 10; i++) {
        const sm = new THREE.MeshBasicMaterial({
          map: scorchTex,
          color: '#ffffff',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(scorchGeo, sm);
        mesh.rotation.x = -Math.PI / 2;
        mesh.visible = false;
        scene.add(mesh);
        scorchPool.push({ mesh, mat: sm, life: 0 });
      }

      // Pooled feathered double-ribbed tire skidmark strips laid during hard braking or sharp turns
      const skidGeo = new THREE.PlaneGeometry(0.44, 1.68);
      const skidPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[] = [];
      for (let i = 0; i < 44; i++) {
        const skm = new THREE.MeshBasicMaterial({
          map: skidTex,
          color: '#ffffff',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(skidGeo, skm);
        mesh.rotation.x = -Math.PI / 2;
        mesh.visible = false;
        scene.add(mesh);
        skidPool.push({ mesh, mat: skm, life: 0 });
      }

      // Pooled flying metallic/bumper crash debris chunks
      const debrisGeo = new THREE.BoxGeometry(0.32, 0.22, 0.42);
      const debrisPool: {
        mesh: THREE.Mesh;
        mat: THREE.MeshStandardMaterial;
        vel: THREE.Vector3;
        spin: THREE.Vector3;
        life: number;
      }[] = [];
      for (let i = 0; i < 24; i++) {
        const dm = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7, metalness: 0.4 });
        const mesh = new THREE.Mesh(debrisGeo, dm);
        mesh.visible = false;
        scene.add(mesh);
        debrisPool.push({
          mesh,
          mat: dm,
          vel: new THREE.Vector3(),
          spin: new THREE.Vector3(),
          life: 0,
        });
      }

      // Brush preview ring for SKETCH tool
      const brushRing = new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1.0, 36),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      brushRing.rotation.x = -Math.PI / 2;
      brushRing.visible = false;
      scene.add(brushRing);

      // Waypoint path lines group
      const tracksGroup = new THREE.Group();
      scene.add(tracksGroup);

      // Ghost replay group
      const ghostsGroup = new THREE.Group();
      scene.add(ghostsGroup);

      // Particle burst pool (for destructible crates/cones & rainbow confetti, capped by Eco GPU mode)
      const particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
      const particles: ParticleItem[] = [];
      const MAX_PARTICLE_POOL = 90;
      for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
        const pm = new THREE.Mesh(
          particleGeo,
          new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.55 }),
        );
        pm.visible = false;
        scene.add(pm);
        particles.push({ mesh: pm, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
      }
      let particleCursor = 0;
      const spawnBurst = (pos: THREE.Vector3, colorHex: string, count = 12) => {
        const eco = getEcoConfig(Boolean(propsRef.current.ecoMode), propsRef.current.quality);
        const scaledCount = Math.max(2, Math.round(count * eco.confettiScale));
        const cap = Math.min(particles.length, eco.maxParticles);
        for (let i = 0; i < scaledCount; i++) {
          const p = particles[particleCursor % cap];
          particleCursor++;
          p.mesh.position.set(pos.x, pos.y + 0.5, pos.z);
          (p.mesh.material as THREE.MeshStandardMaterial).color.set(colorHex);
          p.vel.set(
            (Math.random() - 0.5) * 9.5,
            3.5 + Math.random() * 6.5,
            (Math.random() - 0.5) * 9.5,
          );
          p.life = 0;
          p.maxLife = 0.7 + Math.random() * 0.55;
          p.mesh.scale.setScalar(0.8 + Math.random() * 0.9);
          p.mesh.visible = true;
        }
      };

      // #14 Party Effects: Sky Rainbow Arch + Floating Soap Bubbles pool
      const rainbowGroup = new THREE.Group();
      const rainbowMats: THREE.MeshBasicMaterial[] = [];
      const skyRainbowColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#6366f1', '#a855f7'];
      skyRainbowColors.forEach((hex, idx) => {
        const rm = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        rainbowMats.push(rm);
        const arc = new THREE.Mesh(new THREE.TorusGeometry(68 - idx * 2.2, 1.05, 8, 48, Math.PI), rm);
        rainbowGroup.add(arc);
      });
      rainbowGroup.visible = false;
      scene.add(rainbowGroup);
      let partyRainbowTimer = 0;

      const bubbleGeo = new THREE.SphereGeometry(0.45, 10, 8);
      const bubbles: {
        mesh: THREE.Mesh;
        life: number;
        maxLife: number;
        vy: number;
        driftX: number;
        driftZ: number;
        phase: number;
      }[] = [];
      for (let i = 0; i < 28; i++) {
        const bm = new THREE.Mesh(
          bubbleGeo,
          new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? '#bae6fd' : i % 3 === 1 ? '#fbcfe8' : '#fef08a',
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
        );
        bm.visible = false;
        scene.add(bm);
        bubbles.push({ mesh: bm, life: 0, maxLife: 3, vy: 2.5, driftX: 0, driftZ: 0, phase: i * 0.7 });
      }
      let bubbleCursor = 0;

      const triggerPartyEffects = (centerPos: THREE.Vector3, includeRainbow = true) => {
        const eco = getEcoConfig(Boolean(propsRef.current.ecoMode), propsRef.current.quality);
        if (includeRainbow) {
          partyRainbowTimer = 8.5;
          rainbowGroup.position.set(centerPos.x, 4, centerPos.z - 55);
          rainbowGroup.rotation.y = 0;
          rainbowGroup.visible = true;
        }
        const bCount = Math.min(bubbles.length, eco.bubbleCount);
        for (let i = 0; i < bCount; i++) {
          const b = bubbles[bubbleCursor % Math.max(1, eco.bubbleCount)];
          bubbleCursor++;
          b.mesh.position.set(
            centerPos.x + (Math.random() - 0.5) * 14,
            centerPos.y + 0.8 + Math.random() * 2.5,
            centerPos.z + (Math.random() - 0.5) * 14,
          );
          b.vy = 2.2 + Math.random() * 2.8;
          b.driftX = (Math.random() - 0.5) * 1.4;
          b.driftZ = (Math.random() - 0.5) * 1.4;
          b.life = 0;
          b.maxLife = 2.8 + Math.random() * 1.8;
          b.mesh.scale.setScalar(0.55 + Math.random() * 0.95);
          b.mesh.visible = true;
        }
        const partyCols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899', '#a855f7'];
        partyCols.forEach((col, i) => {
          spawnBurst(
            new THREE.Vector3(centerPos.x + (i - 2.5) * 1.1, centerPos.y + 2.8, centerPos.z),
            col,
            7,
          );
        });
      };

      // #13 "Find It!" Quiz 3D Spotlight Beacon hovering above target object
      const quizBeaconGroup = new THREE.Group();
      const quizBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 3.0, 26, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#facc15',
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      quizBeam.position.y = 13;
      const quizRing = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 3.0, 32),
        new THREE.MeshBasicMaterial({
          color: '#fde047',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        }),
      );
      quizRing.rotation.x = -Math.PI / 2;
      quizRing.position.y = 0.25;
      const quizDiamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15, 0),
        new THREE.MeshBasicMaterial({ color: '#fde047' }),
      );
      quizDiamond.position.y = 7.2;
      quizBeaconGroup.add(quizBeam, quizRing, quizDiamond);
      quizBeaconGroup.visible = false;
      scene.add(quizBeaconGroup);

      const tunnelCooldownMap = new Map<string, number>();
      const paintTunnelStateMap = new Map<string, BoothCycleState>();
      const boothCooldownMap = new Map<string, number>();
      const runSmoothSpeedMap = new Map<string, number>();
      const runSmoothYawMap = new Map<string, number>();
      const _smoothedLookTarget = new THREE.Vector3();
      let smoothedLookReady = false;
      const activePaintTunnelIds = new Set<string>();
      let lastPaintAmbientAt = -10;
      let activeBoothCameraInfo: {
        actorId: string;
        phase: 'washing' | 'showcase';
        boothPos: THREE.Vector3;
        boothRotY: number;
        boothScale: number;
      } | null = null;
      const garageCooldownMap = new Map<string, number>();
      const trampolineCooldownMap = new Map<string, number>();
      const wobbleBridgeMap = new Map<string, { hitAt: number; intensity: number }>();
      const swingGateMap = new Map<string, { angle: number; vel: number; cooldownUntil: number }>();
      const trampolineBounceMap = new Map<string, number>();
      const actorAirHopMap = new Map<string, { vy: number; yOff: number }>();
      const dominoFallMap = new Map<
        string,
        { hitAt: number; dir: 1 | -1; chainStep: number; nextTriggered: boolean }
      >();
      const squashMap = new Map<string, number>();
      const eyeRigMap = new Map<
        string,
        { group: THREE.Group; leftPupil: THREE.Mesh; rightPupil: THREE.Mesh; blinkTimer: number; nextBlink: number }
      >();

      // Helper: create expressive blinking cartoon eyes (#22) attached to vehicle windshield
      const attachCartoonEyes = (entry: { rig: ModelRig; meta: SceneObject }) => {
        if (eyeRigMap.has(entry.meta.id)) return eyeRigMap.get(entry.meta.id)!;
        const g = new THREE.Group();
        const hz = Math.max(1.2, entry.meta.halfExtents.z * 0.72);
        const hy = Math.max(1.18, entry.meta.halfExtents.y * 0.98);
        g.position.set(0, hy, hz);
        const scleraGeo = new THREE.SphereGeometry(0.36, 12, 10);
        const scleraMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const pupilGeo = new THREE.SphereGeometry(0.18, 10, 8);
        const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
        const shineGeo = new THREE.SphereGeometry(0.06, 8, 6);
        const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

        const leftEye = new THREE.Mesh(scleraGeo, scleraMat);
        leftEye.position.set(-0.48, 0, 0);
        leftEye.scale.set(1, 1.18, 0.55);
        const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
        leftPupil.position.set(0, 0, 0.25);
        const lShine = new THREE.Mesh(shineGeo, shineMat);
        lShine.position.set(0.07, 0.08, 0.14);
        leftPupil.add(lShine);
        leftEye.add(leftPupil);

        const rightEye = new THREE.Mesh(scleraGeo, scleraMat);
        rightEye.position.set(0.48, 0, 0);
        rightEye.scale.set(1, 1.18, 0.55);
        const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
        rightPupil.position.set(0, 0, 0.25);
        const rShine = new THREE.Mesh(shineGeo, shineMat);
        rShine.position.set(0.07, 0.08, 0.14);
        rightPupil.add(rShine);
        rightEye.add(rightPupil);

        g.add(leftEye, rightEye);
        g.visible = Boolean(propsRef.current.cartoonEyes);
        entry.rig.bodyGroup.add(g);
        const rec = { group: g, leftPupil, rightPupil, blinkTimer: 0, nextBlink: 1.8 + Math.random() * 2.5 };
        eyeRigMap.set(entry.meta.id, rec);
        return rec;
      };

      // #24 Counting Physics Drop (1 → 20 transparent acrylic tower + numbered spheres)
      const countingTowerGroup = new THREE.Group();
      const towerBaseMeta: SceneObject = {
        id: '__counting_tower__',
        name: 'Menara Hitung',
        assetId: 'counting_tower',
        category: 'dekorasi',
        interaction: 'decor',
        position: { x: 10, y: 0, z: 6 },
        rotationY: 0,
        scale: 1,
        halfExtents: { x: 2.2, y: 6.2, z: 2.2 },
        color: '#38bdf8',
        mass: 1600,
        maxSpeed: 0,
        visible: true,
        isMainVehicle: false,
        waypoints: [],
      };
      const towerRig = buildSceneObjectRig(towerBaseMeta);
      countingTowerGroup.add(towerRig.root);
      countingTowerGroup.position.set(10, 0, 6);
      countingTowerGroup.visible = false;
      scene.add(countingTowerGroup);

      const countingBallPalette = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#a855f7'];
      const makeNumberTexture = (n: number, bg: string) => {
        const cv = document.createElement('canvas');
        cv.width = 128;
        cv.height = 128;
        const ctx2 = cv.getContext('2d');
        if (ctx2) {
          ctx2.fillStyle = bg;
          ctx2.fillRect(0, 0, 128, 128);
          ctx2.fillStyle = '#ffffff';
          ctx2.beginPath();
          ctx2.arc(64, 64, 42, 0, Math.PI * 2);
          ctx2.fill();
          ctx2.fillStyle = '#0f172a';
          ctx2.font = 'bold 54px sans-serif';
          ctx2.textAlign = 'center';
          ctx2.textBaseline = 'middle';
          ctx2.fillText(String(n), 64, 68);
        }
        return new THREE.CanvasTexture(cv);
      };
      const countBallGeo = new THREE.SphereGeometry(0.68, 16, 14);
      const countingBalls: { mesh: THREE.Mesh; y: number; vy: number; tx: number; tz: number; targetY: number; active: boolean }[] = [];
      for (let i = 1; i <= 20; i++) {
        const bMat = new THREE.MeshStandardMaterial({
          map: makeNumberTexture(i, countingBallPalette[(i - 1) % countingBallPalette.length]),
          roughness: 0.25,
          metalness: 0.05,
        });
        const bm = new THREE.Mesh(countBallGeo, bMat);
        bm.visible = false;
        bm.castShadow = !isSoftwareGl;
        countingTowerGroup.add(bm);
        const angle = (i * 2.399) % (Math.PI * 2);
        const ring = i <= 7 ? 0.95 : i <= 14 ? 1.05 : 0.72;
        countingBalls.push({
          mesh: bm,
          y: 13.5,
          vy: 0,
          tx: Math.cos(angle) * ring,
          tz: Math.sin(angle) * ring,
          targetY: 1.25 + Math.floor((i - 1) / 4) * 1.12,
          active: false,
        });
      }
      let countingState = createCountingDropState(false);

      // #26 Mini-Story 3 Babak Otomatis (Rescue Mode)
      const rescueGroup = new THREE.Group();
      const strandedRig = buildSceneObjectRig({
        ...towerBaseMeta,
        id: '__rescue_suv__',
        assetId: 'suv_offroad',
        name: 'SUV',
        category: 'kendaraan',
        interaction: 'vehicle',
        color: '#facc15',
      });
      const rescuerRig = buildSceneObjectRig({
        ...towerBaseMeta,
        id: '__rescue_truck__',
        assetId: 'dump_truck',
        name: 'Rescue Truck',
        category: 'kendaraan',
        interaction: 'vehicle',
        color: '#ef4444',
      });
      const rescueBeacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
      );
      rescueBeacon.position.set(0, 3.65, 1.2);
      rescuerRig.root.add(rescueBeacon);
      const winchGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(1, 1, 0),
      ]);
      const winchLine = new THREE.Line(
        winchGeo,
        new THREE.LineBasicMaterial({ color: '#fde047', linewidth: 3 }),
      );
      winchLine.visible = false;
      rescueGroup.add(strandedRig.root, rescuerRig.root, winchLine);
      rescueGroup.visible = false;
      scene.add(rescueGroup);
      let rescueElapsed = 0;
      let lastRescueAct: -1 | 0 | 1 | 2 = -1;

      // #33 Birthday Mode (Giant 3-tier cake + bobbing balloons)
      const birthdayGroup = new THREE.Group();
      const cakeRig = buildSceneObjectRig({
        ...towerBaseMeta,
        id: '__birthday_cake__',
        assetId: 'birthday_cake',
        name: 'Birthday Cake',
        color: '#f472b6',
      });
      cakeRig.root.scale.setScalar(1.35);
      birthdayGroup.add(cakeRig.root);

      // Dynamic 3D name plaque canvas texture on the cake body & glowing topper
      const cakeLabelCanvas = document.createElement('canvas');
      cakeLabelCanvas.width = 512;
      cakeLabelCanvas.height = 192;
      const cakeLabelTex = new THREE.CanvasTexture(cakeLabelCanvas);
      cakeLabelTex.colorSpace = THREE.SRGBColorSpace;
      const cakeRibbonCanvas = document.createElement('canvas');
      cakeRibbonCanvas.width = 1024;
      cakeRibbonCanvas.height = 192;
      const cakeRibbonTex = new THREE.CanvasTexture(cakeRibbonCanvas);
      cakeRibbonTex.colorSpace = THREE.SRGBColorSpace;
      cakeRibbonTex.wrapS = THREE.RepeatWrapping;

      const redrawBirthdayCakeText = (nameRaw: string, msgRaw: string, accentHex: string) => {
        const safeName = getBirthdaySafeName(nameRaw);
        const safeMsg = (msgRaw || 'HAPPY BIRTHDAY').trim().toUpperCase().slice(0, 22);

        // Topper plaque (double-sided crisp sign above candles)
        const ctxT = cakeLabelCanvas.getContext('2d');
        if (ctxT) {
          ctxT.clearRect(0, 0, 512, 192);
          ctxT.fillStyle = '#fffdf5';
          ctxT.beginPath();
          ctxT.roundRect(10, 10, 492, 172, 28);
          ctxT.fill();
          ctxT.lineWidth = 12;
          ctxT.strokeStyle = accentHex || '#f472b6';
          ctxT.stroke();
          ctxT.fillStyle = '#db2777';
          ctxT.font = '800 34px sans-serif';
          ctxT.textAlign = 'center';
          ctxT.textBaseline = 'middle';
          ctxT.fillText(safeMsg, 256, 62);
          ctxT.fillStyle = '#0f172a';
          const nameSize = safeName.length > 8 ? 62 : safeName.length > 5 ? 76 : 90;
          ctxT.font = `900 ${nameSize}px sans-serif`;
          ctxT.fillText(safeName, 256, 126);
          cakeLabelTex.needsUpdate = true;
        }

        // Wrap-around ribbon frosting band on Tier 1
        const ctxR = cakeRibbonCanvas.getContext('2d');
        if (ctxR) {
          ctxR.fillStyle = '#fffaf0';
          ctxR.fillRect(0, 0, 1024, 192);
          ctxR.fillStyle = accentHex || '#f472b6';
          ctxR.fillRect(0, 0, 1024, 22);
          ctxR.fillRect(0, 170, 1024, 22);
          ctxR.textAlign = 'center';
          ctxR.textBaseline = 'middle';
          for (const cx of [256, 768]) {
            ctxR.fillStyle = '#be185d';
            ctxR.font = '800 34px sans-serif';
            ctxR.fillText(safeMsg, cx, 64);
            ctxR.fillStyle = '#0f172a';
            const nSz = safeName.length > 8 ? 58 : 74;
            ctxR.font = `900 ${nSz}px sans-serif`;
            ctxR.fillText(safeName, cx, 126);
          }
          cakeRibbonTex.needsUpdate = true;
        }
      };

      // Wrap-around banner cylinder hugging Tier 1 of cakeRig
      const cakeRibbonMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(2.96, 3.04, 1.02, 40, 1, true),
        new THREE.MeshStandardMaterial({
          map: cakeRibbonTex,
          roughness: 0.35,
          metalness: 0.04,
          emissive: new THREE.Color('#ffffff'),
          emissiveMap: cakeRibbonTex,
          emissiveIntensity: 0.14,
        }),
      );
      cakeRibbonMesh.position.y = 1.06;
      cakeRig.root.add(cakeRibbonMesh);

      // Glowing double-sided cake topper plaque above the candles
      const topperGroup = new THREE.Group();
      const stickGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8);
      const stickMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.6 });
      const stickL = new THREE.Mesh(stickGeo, stickMat);
      stickL.position.set(-1.35, 5.15, 0);
      const stickR = new THREE.Mesh(stickGeo, stickMat);
      stickR.position.set(1.35, 5.15, 0);
      const plaqueFrame = new THREE.Mesh(
        new THREE.BoxGeometry(3.85, 1.5, 0.16),
        new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.55 }),
      );
      plaqueFrame.position.y = 6.2;
      const plaqueMat = new THREE.MeshBasicMaterial({ map: cakeLabelTex, transparent: true });
      const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.38), plaqueMat);
      plaqueFront.position.set(0, 6.2, 0.09);
      const plaqueBack = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.38), plaqueMat);
      plaqueBack.rotation.y = Math.PI;
      plaqueBack.position.set(0, 6.2, -0.09);
      topperGroup.add(stickL, stickR, plaqueFrame, plaqueFront, plaqueBack);
      cakeRig.root.add(topperGroup);

      let lastCakeTextKey = '';
      let lastCakeColor = '';
      redrawBirthdayCakeText('ARKA', 'HAPPY BIRTHDAY', '#f472b6');

      const bColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#a855f7', '#fb7185'];
      const partyBalloons: { mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const bx = Math.cos(ang) * 5.6;
        const bz = Math.sin(ang) * 5.6;
        const bal = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 14, 12),
          new THREE.MeshStandardMaterial({
            color: bColors[i],
            roughness: 0.22,
            metalness: 0.08,
            emissive: new THREE.Color(bColors[i]),
            emissiveIntensity: 0.16,
          }),
        );
        bal.scale.set(1, 1.22, 1);
        bal.position.set(bx, 5.5, bz);
        const str = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 4.2, 6),
          new THREE.MeshBasicMaterial({ color: '#e2e8f0' }),
        );
        str.position.y = -2.7;
        bal.add(str);
        birthdayGroup.add(bal);
        partyBalloons.push({ mesh: bal, baseX: bx, baseZ: bz, phase: i * 1.05 });
      }
      birthdayGroup.position.set(-10, 0, 6);
      birthdayGroup.visible = false;
      scene.add(birthdayGroup);

      // Tebak Suara! 3-Gate Mystery Stage (100% Auto Edu Mode #1)
      const guessSoundStage = createGuessSoundStage();
      scene.add(guessSoundStage.root);
      let guessSoundMachine: AutoEduMachineState | null = null;
      let guessSoundBoundSeq = -1;
      let guessSoundLastHudPushAt = 0;
      let guessSoundCountdownVal: 0 | 1 | 2 | 3 = 0;
      const gsCamPosTarget = new THREE.Vector3();
      const gsCamLookTarget = new THREE.Vector3();

      // #30 Weather & Theme Particle Pool (Snow / Rainbow Rain / Neon Night Party)
      const WEATHER_COUNT = 220;
      const weatherPositions = new Float32Array(WEATHER_COUNT * 3);
      const weatherColors = new Float32Array(WEATHER_COUNT * 3);
      const weatherSpeeds = new Float32Array(WEATHER_COUNT);
      for (let i = 0; i < WEATHER_COUNT; i++) {
        weatherPositions[i * 3] = (Math.random() - 0.5) * 95;
        weatherPositions[i * 3 + 1] = Math.random() * 38;
        weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 95;
        weatherSpeeds[i] = 4 + Math.random() * 7;
        weatherColors[i * 3] = 1;
        weatherColors[i * 3 + 1] = 1;
        weatherColors[i * 3 + 2] = 1;
      }
      const weatherGeo = new THREE.BufferGeometry();
      weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
      weatherGeo.setAttribute('color', new THREE.BufferAttribute(weatherColors, 3));
      const weatherMat = new THREE.PointsMaterial({
        size: 0.58,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
      weatherPoints.visible = false;
      scene.add(weatherPoints);
      const neonStageLight = new THREE.PointLight('#ec4899', 0, 90);
      neonStageLight.position.set(0, 18, 0);
      scene.add(neonStageLight);
      let appliedWeatherMode: SceneThemeEffect = 'none';

      // Two mandatory glowing 3D neon planks shown on ALL maps (customizable domain + customizable LIKE/COMMENT/SUBSCRIBE channel name)
      const neonPlanks = createNeonPlanksRig(
        propsRef.current.brandingSettings?.channelName,
        propsRef.current.brandingSettings?.domainText,
        propsRef.current.brandingSettings?.domainGlowColor,
        propsRef.current.brandingSettings?.neonGlowEnabled !== false,
      );
      scene.add(neonPlanks.group);

      // Custom Business Ad Billboards ("Reklame Bisnis") — global across ALL maps & ALL modes
      const adBillboardsGroup = new THREE.Group();
      adBillboardsGroup.name = 'custom_ad_billboards';
      scene.add(adBillboardsGroup);
      interface AdBillboardEntry {
        rig: AdBillboardRig;
        placement: AdBillboardPlacement;
        smash: AdBillboardSmashState | null;
        wobbleTimer: number;
      }
      const adBillboardEntries = new Map<string, AdBillboardEntry>();
      let lastAdBillboardSig = '';
      let activeAdModeKey: AdModeKey = 'manual';
      let activeAdVideoFormat: AdEffectiveVideoFormat = '16:9';
      const proofStore = createProofOfPlayStore(loadProofOfPlayEntries());
      let lastProofSampleAt = -1;
      let lastProofSaveAt = 0;
      let proofDirty = false;
      const _proofCorner = new THREE.Vector3();
      let adZoomState = createAdZoomState();
      let adZoomApplied = false;
      const adZoomSavedPos = new THREE.Vector3();
      const adZoomSavedLook = new THREE.Vector3();
      let adZoomSavedFov = 52;
      const _adZoomCamPos = new THREE.Vector3();
      const _adZoomLookAt = new THREE.Vector3();
      const _adZoomBlendedLook = new THREE.Vector3();
      const _frameBaseLook = new THREE.Vector3();
      let _frameBaseLookReady = false;
      let _frameAdZoomBlocked = false;
      const clearAdBillboards = () => {
        adBillboardEntries.forEach((entry) => {
          adBillboardsGroup.remove(entry.rig.group);
          entry.rig.dispose();
        });
        adBillboardEntries.clear();
      };
      const resetAdBillboardPoses = () => {
        adBillboardEntries.forEach((entry) => {
          entry.smash = null;
          entry.wobbleTimer = 0;
          entry.rig.group.position.set(entry.placement.x, entry.placement.y, entry.placement.z);
          entry.rig.group.rotation.set(0, entry.placement.rotationY, 0);
          entry.rig.group.visible = true;
        });
      };
      const buildEduStrategicContext = (
        cur: SimulatorViewportProps,
        activeSpellingLayout: SpellingLayout | null,
      ): { ctx: EduStrategicContext; sig: string } => {
        const focalTargets: Array<{ x: number; z: number }> = [];
        const washStations: WashStationTarget[] = [];
        let colorTunnelCount = 0;
        let eduBlockCount = 0;
        let routeWaypoints: Array<{ x: number; z: number }> = [];

        const planksLayout = computeNeonPlanksLayout(cur.terrain.size);
        const brandingRadius = Math.min(
          DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
          Math.max(24, cur.terrain.size * 0.2),
        );
        const brandingZones: EduBrandingZone[] = [
          { x: planksLayout.leftPlank.x, z: planksLayout.leftPlank.z, radius: brandingRadius },
          { x: planksLayout.rightPlank.x, z: planksLayout.rightPlank.z, radius: brandingRadius },
        ];

        const isEduObj = (assetId: string) =>
          assetId === 'color_tunnel' ||
          assetId === 'letter_block' ||
          assetId === 'shape_block' ||
          assetId === 'number_block' ||
          assetId === 'color_garage';

        for (const o of cur.objects) {
          if (o.assetId === 'color_tunnel' || o.assetId === 'foam_car_wash') {
            washStations.push({
              id: o.id,
              assetId: o.assetId,
              x: o.position.x,
              y: o.position.y,
              z: o.position.z,
              rotationY: o.rotationY ?? 0,
              scale: o.scale ?? 1,
            });
          }
          if (o.assetId === 'color_tunnel') {
            colorTunnelCount += 1;
            focalTargets.push({ x: o.position.x, z: o.position.z });
          } else if (isEduObj(o.assetId)) {
            eduBlockCount += 1;
            focalTargets.push({ x: o.position.x, z: o.position.z });
          }
          if (o.waypoints && o.waypoints.length >= 2 && (o.isMainVehicle || routeWaypoints.length === 0)) {
            routeWaypoints = o.waypoints.map((w) => ({ x: w.x, z: w.z }));
          }
        }

        let letterCount = 0;
        let shapeCount = 0;
        for (const o of cur.objects) {
          if (o.assetId === 'letter_block') letterCount += 1;
          else if (o.assetId === 'shape_block') shapeCount += 1;
        }

        const isGuessSoundMode = Boolean(cur.guessSoundPlan && cur.guessSoundPlan.rounds.length > 0);
        const isSpellMode =
          cur.activeStudioSubMode === 'spell' ||
          Boolean(cur.spellingHud) ||
          Boolean(cur.spelling?.active) ||
          Boolean(activeSpellingLayout);
        const isQuizMode = cur.activeStudioSubMode === 'quiz' || Boolean(cur.quizBanner);
        const isColorMode =
          cur.activeStudioSubMode === 'colors' || Boolean(cur.colorTunnelSettings?.active);
        const isCountingMode = Boolean(cur.countingDropActive);
        const sub = cur.activeStudioSubMode;

        let modeTag = 'none';
        if (isGuessSoundMode || isSpellMode) modeTag = 'spell';
        else if (isQuizMode) modeTag = 'quiz';
        else if (isColorMode) modeTag = 'colors';
        else if (sub === 'shapes') modeTag = 'shapes';
        else if (sub === 'az') modeTag = 'az';
        else if (isCountingMode) modeTag = 'count';
        else if (
          sub === 'track' ||
          sub === 'battle' ||
          sub === 'manual' ||
          sub === 'play' ||
          cur.adSurfaceMode === 'battle' ||
          cur.adSurfaceMode === 'track' ||
          cur.adSurfaceMode === 'free' ||
          cur.adSurfaceMode === 'manual'
        ) {
          modeTag = 'none';
        } else if (colorTunnelCount > 0) modeTag = 'colors';
        else if (shapeCount >= 2 && shapeCount >= letterCount) modeTag = 'shapes';
        else if (letterCount >= 2) modeTag = 'az';
        else if (eduBlockCount >= 2) modeTag = 'edu_blocks';

        const hasEduTargets =
          isGuessSoundMode
            ? true
            : modeTag === 'colors'
              ? washStations.length > 0 || isColorMode
              : modeTag === 'quiz'
                ? cur.objects.some(
                    (o) =>
                      o.visible !== false &&
                      (o.assetId === 'letter_block' ||
                        o.assetId === 'number_block' ||
                        o.assetId === 'shape_block' ||
                        o.interaction === 'animal'),
                  )
                : eduBlockCount >= 2 || isSpellMode || isCountingMode;

        let orderedTargets: EduOrderedTarget[] = [];
        if (modeTag === 'spell') {
          if (isGuessSoundMode && cur.guessSoundPlan) {
            routeWaypoints = cur.guessSoundPlan.rounds.flatMap((r) => [
              r.approachPos,
              r.stopPos,
              r.exitPos,
            ]);
            focalTargets.length = 0;
            focalTargets.push(...cur.guessSoundPlan.rounds.map((r) => r.stopPos));
            orderedTargets = cur.guessSoundPlan.rounds.map((r) => ({
              id: `gs_stop_${r.roundIndex}`,
              x: r.adAnchorPos.x,
              z: r.adAnchorPos.z,
              label: r.winner.labelId,
              headingRotY: r.headingRotY,
            }));
          } else if (activeSpellingLayout && activeSpellingLayout.letters.length > 0) {
            orderedTargets = activeSpellingLayout.letters.map((l) => ({
              id: `spell_${l.index}_${l.letter}`,
              x: l.x,
              z: l.z,
              label: l.letter,
              headingRotY: l.headingRotY,
            }));
          } else {
            orderedTargets = cur.objects
              .filter((o) => o.visible !== false && o.assetId === 'letter_block')
              .map((o) => ({
                id: o.id,
                x: o.position.x,
                z: o.position.z,
                label: normalizeAlphabetLetter(o.decalText ?? o.name) ?? o.name,
              }));
          }
        } else if (modeTag === 'az') {
          const blocks = cur.objects.filter((o) => o.visible !== false && o.assetId === 'letter_block');
          const picked: EduOrderedTarget[] = [];
          const usedIds = new Set<string>();
          let curX = 0;
          let curZ = 0;
          for (const targetCh of ALPHABET_LETTERS) {
            const matches = blocks.filter(
              (b) => normalizeAlphabetLetter(b.decalText ?? b.name) === targetCh,
            );
            if (matches.length === 0) continue;
            matches.sort(
              (a, b) =>
                Math.hypot(a.position.x - curX, a.position.z - curZ) -
                Math.hypot(b.position.x - curX, b.position.z - curZ),
            );
            const chosen = matches[0];
            usedIds.add(chosen.id);
            picked.push({ id: chosen.id, x: chosen.position.x, z: chosen.position.z, label: targetCh });
            curX = chosen.position.x;
            curZ = chosen.position.z;
          }
          // Append remaining duplicate letter blocks in stable order so every 5th block on the map obeys the rule
          const extras = blocks.filter((b) => !usedIds.has(b.id));
          for (const extra of extras) {
            picked.push({
              id: extra.id,
              x: extra.position.x,
              z: extra.position.z,
              label: normalizeAlphabetLetter(extra.decalText ?? extra.name) ?? extra.name,
            });
          }
          orderedTargets = picked;
        } else if (modeTag === 'shapes') {
          const blocks = cur.objects.filter((o) => o.visible !== false && o.assetId === 'shape_block');
          const picked: EduOrderedTarget[] = [];
          const usedIds = new Set<string>();
          let curX = 0;
          let curZ = 0;
          for (const def of SHAPE_DEFS) {
            const matches = blocks.filter(
              (b) => normalizeShapeKind(b.decalText ?? b.name) === def.id,
            );
            if (matches.length === 0) continue;
            matches.sort(
              (a, b) =>
                Math.hypot(a.position.x - curX, a.position.z - curZ) -
                Math.hypot(b.position.x - curX, b.position.z - curZ),
            );
            const chosen = matches[0];
            usedIds.add(chosen.id);
            picked.push({ id: chosen.id, x: chosen.position.x, z: chosen.position.z, label: def.labelEn });
            curX = chosen.position.x;
            curZ = chosen.position.z;
          }
          // Append remaining duplicate shape blocks in stable order so every 5th shape on the map obeys the rule
          const extras = blocks.filter((b) => !usedIds.has(b.id));
          for (const extra of extras) {
            picked.push({
              id: extra.id,
              x: extra.position.x,
              z: extra.position.z,
              label: extra.decalText ?? extra.name,
            });
          }
          orderedTargets = picked;
        } else if (modeTag === 'quiz') {
          orderedTargets = cur.objects
            .filter(
              (o) =>
                o.visible !== false &&
                (o.assetId === 'letter_block' ||
                  o.assetId === 'number_block' ||
                  o.assetId === 'shape_block' ||
                  o.interaction === 'animal'),
            )
            .slice()
            .sort((a, b) => {
              const angA = Math.atan2(a.position.z, a.position.x);
              const angB = Math.atan2(b.position.z, b.position.x);
              if (Math.abs(angA - angB) > 1e-4) return angA - angB;
              return a.id.localeCompare(b.id);
            })
            .map((o) => ({ id: o.id, x: o.position.x, z: o.position.z, label: o.decalText ?? o.name }));
        }

        const active = modeTag !== 'none' && hasEduTargets;
        const firstWp = routeWaypoints[0];
        const midWp = routeWaypoints[Math.floor(routeWaypoints.length * 0.5)];
        const washSig = washStations
          .map((w) => `${w.id}:${Math.round(w.x)},${Math.round(w.z)},${(w.rotationY ?? 0).toFixed(2)},${(w.scale ?? 1).toFixed(2)}`)
          .join(';');
        const spellSig =
          modeTag === 'spell' && activeSpellingLayout
            ? `${activeSpellingLayout.word}:${activeSpellingLayout.routeSeed}:${activeSpellingLayout.letters.length}`
            : '';
        const gsSig =
          isGuessSoundMode && cur.guessSoundPlan
            ? `${cur.guessSoundPlan.seedCode}:${cur.guessSoundPlan.lanePreset}:${cur.guessSoundRunSeq ?? 0}`
            : '';
        const ordSig = orderedTargets
          .map((t) => `${t.id ?? ''}:${Math.round(t.x)},${Math.round(t.z)}`)
          .join(';');
        const surfaceMode: 'battle' | 'track' | 'free' | 'manual' | undefined =
          cur.adSurfaceMode ??
          (sub === 'battle'
            ? 'battle'
            : sub === 'track'
              ? 'track'
              : sub === 'manual'
                ? 'free'
                : undefined);
        const mapAdSlots = getMapAdSlotsFile(cur.terrain.presetId)?.slots ?? [];
        const sig = `${active ? modeTag : 'none'}|sm:${surfaceMode ?? 'none'}|ms:${mapAdSlots.length}|sp:${spellSig}|gs:${gsSig}|w:${washSig}|o:${ordSig}|r:${routeWaypoints.length}:${firstWp ? Math.round(firstWp.x) : 0},${firstWp ? Math.round(firstWp.z) : 0}:${midWp ? Math.round(midWp.x) : 0},${midWp ? Math.round(midWp.z) : 0}|f:${focalTargets.length}`;

        return {
          ctx: {
            active,
            modeTag,
            routeWaypoints: active ? routeWaypoints : [],
            focalTargets: active ? focalTargets : [],
            orderedTargets: active ? orderedTargets : [],
            brandingZones,
            washStations,
            surfaceMode,
            mapAdSlots,
          },
          sig,
        };
      };

      const syncAdBillboards = (force = false, activeSpellingLayout: SpellingLayout | null = null) => {
        const cur = propsRef.current;
        const cfg = cur.adBillboardsConfig;
        const effFormat = resolveEffectiveAdVideoFormat(cfg?.videoFormat, cur.recordAspect);
        const { ctx: eduCtx, sig: eduSig } = buildEduStrategicContext(cur, activeSpellingLayout);
        const sig = cfg
          ? `${cur.terrain.presetId}|${cur.terrain.size}|${cur.adBillboardsResetNonce ?? 0}|${effFormat}|${eduSig}|${JSON.stringify(cfg)}`
          : 'none';
        if (!force && sig === lastAdBillboardSig) return;
        lastAdBillboardSig = sig;
        clearAdBillboards();
        if (!cfg || !cfg.enabled) return;

        const effWater =
          cur.terrain.customMapWaterLevel !== undefined
            ? cur.terrain.customMapWaterLevel
            : getPreset(cur.terrain.presetId).waterLevel;
        const avoidPoints: Array<{ x: number; z: number; radius: number }> = [
          { x: 0, z: 0, radius: 18 },
        ];
        for (const o of cur.objects) {
          if (o.assetId === 'color_tunnel') {
            avoidPoints.push({ x: o.position.x, z: o.position.z, radius: 15 });
          } else if (
            o.assetId === 'letter_block' ||
            o.assetId === 'shape_block' ||
            o.assetId === 'number_block' ||
            o.assetId === 'color_garage'
          ) {
            avoidPoints.push({ x: o.position.x, z: o.position.z, radius: 8.5 });
          }
        }
        const placements = computeAdBillboardPlacements(
          cfg,
          cur.terrain.size,
          (px, pz) => {
            const gy = sampleTerrainHeight(cur.terrain, px, pz);
            return effWater !== null ? Math.max(effWater + 0.35, gy) : gy;
          },
          avoidPoints,
          eduCtx,
          effFormat,
        );
        activeAdModeKey = normalizeAdModeKey(eduCtx.active ? eduCtx.modeTag : 'manual');
        activeAdVideoFormat = effFormat;
        const report = validateAdPlacements(
          placements,
          cur.terrain.size,
          eduCtx.brandingZones ?? [],
          activeAdModeKey,
          effFormat,
        );
        cur.onAdValidationReport?.(report);
        for (const pl of placements) {
          const rig = createAdBillboardRig(
            pl.item,
            cfg.doubleSided,
            pl.overhead === true,
            pl.placementKind ?? 'side',
            pl.decalW,
            pl.decalD,
          );
          rig.group.position.set(pl.x, pl.y, pl.z);
          rig.group.rotation.set(0, pl.rotationY, 0);
          adBillboardsGroup.add(rig.group);
          adBillboardEntries.set(pl.instanceId, { rig, placement: pl, smash: null, wobbleTimer: 0 });
        }
      };

      // Waving 3D Rider Mascot ("orang-orangan") riding on the active vehicle during Birthday & Spelling Mode
      const riderGroup = new THREE.Group();
      const riderTorso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.42, 0.58, 6, 12),
        new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.4 }),
      );
      riderTorso.position.y = 0.65;
      const riderHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 14, 12),
        new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 }),
      );
      riderHead.position.y = 1.48;
      // Cute smile eyes on front of head
      const rEyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
      const rEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), rEyeMat);
      rEyeL.position.set(-0.13, 1.52, 0.34);
      const rEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), rEyeMat);
      rEyeR.position.set(0.13, 1.52, 0.34);
      // Party hat (cone + glowing pom-pom) shown in Birthday Mode
      const partyHatGroup = new THREE.Group();
      const hatCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.72, 12),
        new THREE.MeshStandardMaterial({
          color: '#ec4899',
          roughness: 0.35,
          emissive: new THREE.Color('#ec4899'),
          emissiveIntensity: 0.25,
        }),
      );
      hatCone.position.y = 2.02;
      const hatPom = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#fde047' }),
      );
      hatPom.position.y = 2.42;
      partyHatGroup.add(hatCone, hatPom);
      partyHatGroup.visible = false;

      // Waving Arms (pivots at shoulders so arms raise & wave enthusiastically!)
      const armGeo = new THREE.CapsuleGeometry(0.14, 0.56, 4, 8);
      const armMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
      const leftArmPivot = new THREE.Group();
      leftArmPivot.position.set(-0.54, 1.0, 0);
      const leftArmMesh = new THREE.Mesh(armGeo, armMat);
      leftArmMesh.position.y = 0.28;
      const leftHand = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 }),
      );
      leftHand.position.y = 0.62;
      leftArmPivot.add(leftArmMesh, leftHand);
      leftArmPivot.rotation.z = 0.55;

      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(0.54, 1.0, 0);
      const rightArmMesh = new THREE.Mesh(armGeo, armMat);
      rightArmMesh.position.y = 0.28;
      const rightHand = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 }),
      );
      rightHand.position.y = 0.62;
      rightArmPivot.add(rightArmMesh, rightHand);
      rightArmPivot.rotation.z = -0.55;

      riderGroup.add(riderTorso, riderHead, rEyeL, rEyeR, partyHatGroup, leftArmPivot, rightArmPivot);
      riderGroup.scale.setScalar(1.25);
      riderGroup.visible = false;
      scene.add(riderGroup);
      let riderCelebrateTimer = 0;

      // Real 3D Sky Fireworks Particle Pool (multi-wave exploding spheres!)
      const FW_COUNT = 150;
      const fwGeo = new THREE.SphereGeometry(0.32, 6, 6);
      const fwColors = ['#fde047', '#ec4899', '#38bdf8', '#22c55e', '#a855f7', '#fb923c'];
      const fireworks: {
        mesh: THREE.Mesh;
        vel: THREE.Vector3;
        life: number;
        maxLife: number;
        active: boolean;
      }[] = [];
      for (let i = 0; i < FW_COUNT; i++) {
        const fm = new THREE.Mesh(
          fwGeo,
          new THREE.MeshBasicMaterial({ color: fwColors[i % fwColors.length] }),
        );
        fm.visible = false;
        scene.add(fm);
        fireworks.push({ mesh: fm, vel: new THREE.Vector3(), life: 0, maxLife: 1.5, active: false });
      }
      let fwCursor = 0;
      const launchFireworkBurst = (origin: THREE.Vector3, colorHex: string) => {
        const burstCount = 30;
        for (let i = 0; i < burstCount; i++) {
          const p = fireworks[fwCursor % FW_COUNT];
          fwCursor++;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 8 + Math.random() * 14;
          p.vel.set(
            Math.sin(phi) * Math.cos(theta) * spd,
            Math.cos(phi) * spd + 3.5,
            Math.sin(phi) * Math.sin(theta) * spd,
          );
          p.mesh.position.copy(origin);
          (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
          p.mesh.scale.setScalar(1.3);
          p.mesh.visible = true;
          p.life = 0;
          p.maxLife = 1.4 + Math.random() * 0.8;
          p.active = true;
        }
        propsRef.current.audioEngine.playFireworkBurst();
      };
      const queuedFireworks: { delay: number; origin: THREE.Vector3; color: string }[] = [];
      const triggerGrandFireworks = (center: THREE.Vector3) => {
        const isShort = propsRef.current.recordAspect === '9:16' || recordAspect === '9:16';
        const offsets = isShort
          ? [
              { dx: -4.2, dy: 10.5, dz: -4, col: '#fde047', delay: 0 },
              { dx: 4.2, dy: 12.2, dz: -5, col: '#ec4899', delay: 0.38 },
              { dx: 0, dy: 14.2, dz: -6, col: '#38bdf8', delay: 0.78 },
              { dx: -5.0, dy: 12.8, dz: -5, col: '#22c55e', delay: 1.18 },
              { dx: 4.8, dy: 11.4, dz: -3, col: '#a855f7', delay: 1.6 },
            ]
          : [
              { dx: -8.5, dy: 13.5, dz: -6, col: '#fde047', delay: 0 },
              { dx: 8.5, dy: 16.0, dz: -7, col: '#ec4899', delay: 0.4 },
              { dx: 0, dy: 18.0, dz: -10, col: '#38bdf8', delay: 0.8 },
              { dx: -10.5, dy: 15.0, dz: -8, col: '#22c55e', delay: 1.2 },
              { dx: 10.0, dy: 14.5, dz: -4, col: '#a855f7', delay: 1.65 },
            ];
        for (const o of offsets) {
          queuedFireworks.push({
            delay: o.delay,
            origin: new THREE.Vector3(center.x + o.dx, center.y + o.dy, center.z + o.dz),
            color: o.col,
          });
        }
      };

      // Object rig map + runtime physics map
      const rigMap = new Map<string, { rig: ModelRig; shadowDisc: THREE.Mesh; meta: SceneObject; customKeyBuilt?: string }>();
      const dynMap = new Map<string, VehicleDynState>();
      const chassisDynMap = new Map<string, VehicleChassisState>();
      const getChassisState = (id: string): VehicleChassisState => {
        let st = chassisDynMap.get(id);
        if (!st) {
          st = createVehicleChassisState();
          chassisDynMap.set(id, st);
        }
        return st;
      };
      const hashPhaseSeed = (id: string): number => {
        let h = 0;
        for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
        return (Math.abs(h) % 97) * 0.13;
      };
      const brokenSet = new Set<string>();
      const brokenAtMap = new Map<string, number>();
      const stuckTimerMap = new Map<string, number>();
      const gateCooldownMap = new Map<string, number>();
      let gateCount = 0;
      let lastAutoFocusId: string | null = null;
      const ballVelMap = new Map<string, { vx: number; vy: number; vz: number; yOff: number }>();
      const damageMap = new Map<string, number>(); // 0..1 visible vehicle dent
      const fireStateMap = new Map<string, VehicleFireState>();
      const vehicleDirtMap = new Map<string, number>(); // 0..1 mud accumulation from mud_puddle
      const lastPaintedDirtMap = new Map<string, number>();
      const carWashStateMap = new Map<string, CarWashState>();
      const activeWashBayIds = new Set<string>();
      let lastMudSplashAt = 0;
      let lastWashFxAt = 0;
      let lastWashAmbientAt = 0;
      let lastWashSoundAt = 0;
      const trafficAgentMap = new Map<string, TrafficAgentState>();
      const livingAgentMap = new Map<string, LivingWanderState>();
      const vehiclePairCrashCooldown = new Map<string, number>();
      const robloxPunchUntilMap = new Map<string, number>();
      const robloxPunchCooldownMap = new Map<string, number>();
      const robloxRecoilUntilMap = new Map<string, number>();
      const robloxWalkPhaseMap = new Map<string, number>();
      let naturalFrameTick = 0;
      interface NaturalRigBones {
        pelvis: THREE.Object3D | null;
        spine: THREE.Object3D | null;
        head: THREE.Object3D | null;
        thighL: THREE.Object3D | null;
        thighR: THREE.Object3D | null;
        shinL: THREE.Object3D | null;
        shinR: THREE.Object3D | null;
        footL: THREE.Object3D | null;
        footR: THREE.Object3D | null;
        upperArmL: THREE.Object3D | null;
        upperArmR: THREE.Object3D | null;
        forearmL: THREE.Object3D | null;
        forearmR: THREE.Object3D | null;
        propSwing: THREE.Object3D | null;
        tail1: THREE.Object3D | null;
        tail2: THREE.Object3D | null;
        foxTail1: THREE.Object3D | null;
        foxTail2: THREE.Object3D | null;
        earL: THREE.Object3D | null;
        earR: THREE.Object3D | null;
        pelvisBaseY: number;
      }
      interface NaturalAnimEntry {
        bones: NaturalRigBones;
        state: NaturalMotionState;
        lastTick: number;
      }
      const naturalAnimCache = new WeakMap<THREE.Object3D, NaturalAnimEntry>();
      const getNaturalAnimEntry = (rig: ModelRig, seedKey: string): NaturalAnimEntry | null => {
        const cached = naturalAnimCache.get(rig.bodyGroup);
        if (cached) return cached;
        const pelvis = rig.bodyGroup.getObjectByName('nat_pelvis') ?? null;
        if (!pelvis) return null;
        let seed = 0;
        for (let i = 0; i < seedKey.length; i++) seed += seedKey.charCodeAt(i);
        const created: NaturalAnimEntry = {
          bones: {
            pelvis,
            spine: rig.bodyGroup.getObjectByName('nat_spine') ?? null,
            head: rig.bodyGroup.getObjectByName('nat_head') ?? null,
            thighL: rig.bodyGroup.getObjectByName('nat_thigh_l') ?? null,
            thighR: rig.bodyGroup.getObjectByName('nat_thigh_r') ?? null,
            shinL: rig.bodyGroup.getObjectByName('nat_shin_l') ?? null,
            shinR: rig.bodyGroup.getObjectByName('nat_shin_r') ?? null,
            footL: rig.bodyGroup.getObjectByName('nat_foot_l') ?? null,
            footR: rig.bodyGroup.getObjectByName('nat_foot_r') ?? null,
            upperArmL: rig.bodyGroup.getObjectByName('nat_upper_arm_l') ?? null,
            upperArmR: rig.bodyGroup.getObjectByName('nat_upper_arm_r') ?? null,
            forearmL: rig.bodyGroup.getObjectByName('nat_forearm_l') ?? null,
            forearmR: rig.bodyGroup.getObjectByName('nat_forearm_r') ?? null,
            propSwing: rig.bodyGroup.getObjectByName('nat_prop_swing') ?? null,
            tail1: rig.bodyGroup.getObjectByName('nat_tail_1') ?? null,
            tail2: rig.bodyGroup.getObjectByName('nat_tail_2') ?? null,
            foxTail1: rig.bodyGroup.getObjectByName('nat_fox_tail_1') ?? null,
            foxTail2: rig.bodyGroup.getObjectByName('nat_fox_tail_2') ?? null,
            earL: rig.bodyGroup.getObjectByName('nat_ear_l') ?? null,
            earR: rig.bodyGroup.getObjectByName('nat_ear_r') ?? null,
            pelvisBaseY: pelvis.position.y,
          },
          state: createNaturalMotionState(seed),
          lastTick: -1,
        };
        naturalAnimCache.set(rig.bodyGroup, created);
        return created;
      };
      const ninjaLeapMap = new Map<
        string,
        {
          startedAt: number;
          duration: number;
          lastLeapAt: number;
          peak: number;
          dirX: number;
          dirZ: number;
          comboStep: NinjaComboStep;
          impactDone: boolean;
          landingDone: boolean;
          targetId: string | null;
          dashSpeed: number;
        }
      >();
      const ninjaSlashMap = new Map<string, { startedAt: number; duration: number; flip: boolean }>();
      const monsterSlamUntilMap = new Map<string, number>();
      const bossSummonedIds = new Set<string>();
      const battleRepelVelMap = new Map<string, { x: number; z: number }>();
      const battleSmoothYMap = new Map<string, number>();
      let boatWakeTickAt = 0;
      let fireFlameTickAt = 0;
      let fireCrackleAt = 0;
      let shockwaveTimer = 0;
      let scorchIdx = 0;
      let skidIdx = 0;
      let skidTickAt = 0;
      let debrisIdx = 0;
      let tireBurstTickAt = 0;
      let sirenTickAt = 0;
      let waterSprayTickAt = 0;
      let lastCrashSpot: { x: number; z: number; at: number } | null = null;
      let slowMoState: SlowMoState = {
        remainingSec: 0,
        durationSec: 1.25,
        timeScale: 1,
        targetPos: null,
      };
      let lightningState: LightningState = {
        flashIntensity: 0,
        nextBoltAt: 3.5,
        justStruck: false,
      };
      let activeBiomeWaterBaseY = -0.35;
      let activeBiomeWaveAmp = 0.08;
      const smashFlyMap = new Map<
        string,
        {
          vx: number;
          vy: number;
          vz: number;
          yOff: number;
          spinX: number;
          spinZ: number;
          bounces: number;
          settleAt: number;
          homeX: number;
          homeY: number;
          homeZ: number;
          homeRotY: number;
          homeScale: number;
          isHeavy: boolean;
        }
      >();
      const brokenHomeMap = new Map<string, { x: number; y: number; z: number; rotY: number; scale: number }>();
      const treeToppleMap = new Map<
        string,
        {
          hitAt: number;
          axisX: number;
          axisZ: number;
          homeScale: number;
          regrowBurstDone: boolean;
        }
      >();
      const knockbackMap = new Map<
        string,
        { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; recoverAt: number; cooldownUntil: number }
      >();
      let cameraShake = 0;
      let lastSmokeAt = 0;
      let lastSolidBounceAt = 0;
      const runDistMap = new Map<string, number>();
      const ghostRigs = new Map<string, ModelRig>();
      const ballVoiceCooldownMap = new Map<string, number>();
      const waypointSpriteTexCache = new Map<string, THREE.CanvasTexture>();
      let prevRunActive = propsRef.current.runSettings.active;
      let quizHitSentForId: string | null = null;

      // Dedicated clutter-free Word Spelling Track state ("ARKA,CAVA,SHANON,BUDI")
      const spellingGroup = new THREE.Group();
      scene.add(spellingGroup);
      let spellingBuildKey = '';
      let spellingLayout: SpellingLayout | null = null;
      let spellingElapsed = 0;
      let spellingLastHitCount = 0;
      let spellingCelebrated = false;
      let spellingLastHudEmit = 0;
      let spellingWordsCount = 1;
      let spellingWordIdx = 0;
      let spellingLastArchetype: SpellingRouteArchetype | undefined;
      let spellingLastTrailDust = 0;
      let spellingSmoothYaw = 0;
      let spellingYawInit = false;
      const spellingCamLook = new THREE.Vector3();
      let spellingCamInit = false;
      const spellingHiddenIds = new Set<string>();
      const sandboxHiddenIds = new Set<string>();
      let prevModeProfileId: ModeId | null = null;
      const restoreSandboxHiddenObjects = () => {
        sandboxHiddenIds.forEach((id) => {
          const e = rigMap.get(id);
          if (e && !brokenSet.has(id) && !spellingHiddenIds.has(id) && id !== cockpitHiddenId) {
            e.rig.root.visible = e.meta.visible;
            e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
          }
        });
        sandboxHiddenIds.clear();
      };
      const spellingRocketFiredSet = new Set<number>();
      const spellingBlastedSet = new Set<number>();
      const robloxRunTargetCooldownMap = new Map<string, number>();
      // Mode Tempur (Roblox vs Rival Roblox, Monster Raksasa, Gank Motor & Cars) runtime state
      const battleAgentMap = new Map<string, BattleAgentState>();
      const battleStats = {
        heroKos: 0,
        monsterKos: 0,
        gankKos: 0,
        carKos: 0,
        deaths: 0,
        lastEvent: null as string | null,
      };
      let battleHudEmitAt = 0;
      let battleWasActive = false;
      const battleCamLook = new THREE.Vector3();
      let battleCamInit = false;
      let battleLastCamPreset = '';
      let battleLastZoneKey = '';
      let battleZoneCamAngle = 0.35;
      let battleHeroHiddenForSniperId: string | null = null;
      let battleLockedTargetId: string | null = null;
      let battlePrevSniperTargetId: string | null = null;
      let battleDirectorStartAt = 0;
      let battleDirectorState: BattleDirectorState | null = null;
      let battleLastKoAt = -999;
      let battleLastHitMarkerAt = -999;
      let battleWaveStartAt = 0;
      let battleWaveClearedPending = false;
      let battleLastWaveNumber = 1;
      let battleActiveDirectorAngle: BattleDirectorAngle = 'wide';
      let battleEffectiveCamPreset: BattleCameraPreset = 'wide';
      const detonatedBarrelIds = new Set<string>();
      // v3: KO Ragdoll launch bodies, Air Drop parachute, Airstrike/Meteor rings, Hero Skin aura, Opening Hook & Boss Chase
      const battleRagdollMap = new Map<
        string,
        { vel: { x: number; y: number; z: number }; rot: { x: number; y: number; z: number }; angVel: { x: number; y: number; z: number }; until: number }
      >();
      let battleHookDone = false;
      let battleHookTriggerAt = 0.55;
      let battleStartElapsed = 0;
      let lastMeleeParryAt = -99;
      let lastRamHighlightAt = -99;
      let battleNextAirDropAt = 4.2;
      let battleNextAirstrikeAt = 3.2;
      let battleChaseIdx = 0;
      let battleChasePts: Array<{ x: number; z: number }> = [];
      let battleKillFeed: BattleKillFeedEntry[] = [];
      let battleKillSeq = 0;
      let battleStreak: BattleStreakState = { count: 0, label: null, lastKoAt: -999 };
      let battleGhostHpPct = 100;
      let battleHeroWeaponId = 'bazoka_blok';
      let battleHeroCooldownSec = 1.0;
      let battleHeroLastShotAt = -99;
      let latestBattleOverlayHud: BattleCanvasHudData | null = null;

      // Hero glowing Aura ring (tinted per HeroSkinPreset)
      const heroAuraGeo = new THREE.RingGeometry(1.15, 1.85, 32);
      heroAuraGeo.rotateX(-Math.PI / 2);
      const heroAuraMat = new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const heroAuraRing = new THREE.Mesh(heroAuraGeo, heroAuraMat);
      heroAuraRing.visible = false;
      scene.add(heroAuraRing);

      // Parachute Air Drop Supply Crate visual group
      const airDropGroup = new THREE.Group();
      const adCrateMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.4,
      });
      const adCrate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 2.1), adCrateMat);
      adCrate.position.y = 0.85;
      adCrate.castShadow = true;
      airDropGroup.add(adCrate);
      const adCross = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 0.35, 2.18),
        new THREE.MeshBasicMaterial({ color: '#facc15' }),
      );
      adCross.position.y = 0.85;
      airDropGroup.add(adCross);
      const adCanopy = new THREE.Group();
      const canopyMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        emissive: '#ea580c',
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.5,
      });
      const canopyDome = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        canopyMat,
      );
      canopyDome.position.y = 4.2;
      adCanopy.add(canopyDome);
      const ropeMat = new THREE.LineBasicMaterial({ color: '#e2e8f0' });
      [
        [-0.95, 0.95],
        [0.95, 0.95],
        [-0.95, -0.95],
        [0.95, -0.95],
      ].forEach(([rx, rz]) => {
        const rg = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(rx, 1.65, rz),
          new THREE.Vector3(rx * 2.3, 4.4, rz * 2.3),
        ]);
        adCanopy.add(new THREE.Line(rg, ropeMat));
      });
      airDropGroup.add(adCanopy);
      const adBeaconMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const adBeaconRing = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.85, 28), adBeaconMat);
      adBeaconRing.rotation.x = -Math.PI / 2;
      adBeaconRing.position.y = 0.14;
      airDropGroup.add(adBeaconRing);
      airDropGroup.visible = false;
      scene.add(airDropGroup);
      let activeAirDrop: { x: number; y: number; z: number; groundY: number; landed: boolean; color: string; spawnedAt: number } | null = null;

      // Pool of 4 Meteor / Airstrike warning rings + falling fireballs
      const airstrikes: Array<{
        active: boolean;
        x: number;
        z: number;
        groundY: number;
        radius: number;
        startAt: number;
        impactAt: number;
        ring: THREE.Mesh;
        ringMat: THREE.MeshBasicMaterial;
        meteor: THREE.Mesh;
      }> = [];
      const strikeRingGeo = new THREE.RingGeometry(0.62, 1.0, 32);
      strikeRingGeo.rotateX(-Math.PI / 2);
      const meteorGeo = new THREE.IcosahedronGeometry(1.35, 1);
      for (let i = 0; i < 4; i++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: '#ef4444',
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(strikeRingGeo, rMat);
        ring.visible = false;
        scene.add(ring);
        const meteor = new THREE.Mesh(
          meteorGeo,
          new THREE.MeshStandardMaterial({
            color: '#fb923c',
            emissive: '#ef4444',
            emissiveIntensity: 2.2,
            roughness: 0.3,
          }),
        );
        meteor.visible = false;
        scene.add(meteor);
        airstrikes.push({
          active: false,
          x: 0,
          z: 0,
          groundY: 0,
          radius: 6.5,
          startAt: 0,
          impactAt: 0,
          ring,
          ringMat: rMat,
          meteor,
        });
      }

      // Battle v4: Weapon Evolution, Destructible Cover, Boss Telegraph Attacks, Derby Ring & KOTH Capture Zone
      let heroEvo: HeroEvolutionState = createHeroEvolutionState();
      const coverStateMap = new Map<string, DestructibleCoverState>();
      let battleLastTelegraphAt = -99;
      let activeBossTelegraph: BossTelegraphAttack | null = null;
      let derbyRingRadiusLive = 64;
      let derbyAnchor = { x: 0, z: 0 };
      let kothNeedsAnchor = true;
      let kothZone: KothZoneState = createKothZoneState(0, 0, 13);

      // Boss Telegraph Ground Slam Ring + Fill Disc + Sweep Lane Plane
      const teleRingGeo = new THREE.RingGeometry(0.84, 1.0, 40);
      teleRingGeo.rotateX(-Math.PI / 2);
      const teleRingMat = new THREE.MeshBasicMaterial({
        color: '#f43f5e',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const teleRingMesh = new THREE.Mesh(teleRingGeo, teleRingMat);
      teleRingMesh.visible = false;
      scene.add(teleRingMesh);

      const teleFillGeo = new THREE.CircleGeometry(1.0, 36);
      teleFillGeo.rotateX(-Math.PI / 2);
      const teleFillMat = new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const teleFillMesh = new THREE.Mesh(teleFillGeo, teleFillMat);
      teleFillMesh.visible = false;
      scene.add(teleFillMesh);

      const teleLaneGeo = new THREE.PlaneGeometry(1, 1);
      teleLaneGeo.rotateX(-Math.PI / 2);
      const teleLaneMat = new THREE.MeshBasicMaterial({
        color: '#f43f5e',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const teleLaneMesh = new THREE.Mesh(teleLaneGeo, teleLaneMat);
      teleLaneMesh.visible = false;
      scene.add(teleLaneMesh);

      // Demolition Derby Shrinking Electric Ring
      const derbyRingGeo = new THREE.RingGeometry(0.955, 1.0, 64);
      derbyRingGeo.rotateX(-Math.PI / 2);
      const derbyRingMat = new THREE.MeshBasicMaterial({
        color: '#d946ef',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const derbyRingMesh = new THREE.Mesh(derbyRingGeo, derbyRingMat);
      derbyRingMesh.visible = false;
      scene.add(derbyRingMesh);

      const derbyWallGeo = new THREE.CylinderGeometry(1, 1, 5.5, 48, 1, true);
      const derbyWallMat = new THREE.MeshBasicMaterial({
        color: '#e879f9',
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const derbyWallMesh = new THREE.Mesh(derbyWallGeo, derbyWallMat);
      derbyWallMesh.visible = false;
      scene.add(derbyWallMesh);

      // King of the Hill Capture Zone Beacon
      const kothGroup = new THREE.Group();
      const kothFloorGeo = new THREE.RingGeometry(0.78, 1.0, 48);
      kothFloorGeo.rotateX(-Math.PI / 2);
      const kothMat = new THREE.MeshBasicMaterial({
        color: '#10b981',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const kothFloor = new THREE.Mesh(kothFloorGeo, kothMat);
      kothGroup.add(kothFloor);
      const kothDiscMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const kothDisc = new THREE.Mesh(teleFillGeo, kothDiscMat);
      kothGroup.add(kothDisc);
      const kothBeamGeo = new THREE.CylinderGeometry(0.98, 0.98, 18, 32, 1, true);
      const kothBeamMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const kothBeam = new THREE.Mesh(kothBeamGeo, kothBeamMat);
      kothBeam.position.y = 9;
      kothGroup.add(kothBeam);
      kothGroup.visible = false;
      scene.add(kothGroup);

      const sniperSightGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, 1, 0),
      ]);
      const sniperSightMat = new THREE.LineBasicMaterial({
        color: '#f43f5e',
        transparent: true,
        opacity: 0.72,
        depthTest: true,
      });
      const sniperSightLine = new THREE.Line(sniperSightGeo, sniperSightMat);
      sniperSightLine.visible = false;
      sniperSightLine.frustumCulled = false;
      scene.add(sniperSightLine);
      const restoreSniperHiddenHero = () => {
        if (battleHeroHiddenForSniperId) {
          const prev = rigMap.get(battleHeroHiddenForSniperId);
          if (prev) {
            prev.rig.root.visible = prev.meta.visible && !brokenSet.has(battleHeroHiddenForSniperId);
            prev.shadowDisc.visible = prev.rig.root.visible && prev.meta.assetId !== 'road_strip';
          }
          battleHeroHiddenForSniperId = null;
        }
      };
      const spellingGuideArrows: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
      const spellingLetterRigs: {
        rig: ModelRig;
        x: number;
        y: number;
        z: number;
        color: string;
        letter: string;
        fly: { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; active: boolean; hideAt: number } | null;
      }[] = [];
      let spellingTargetRing: THREE.Mesh | null = null;

      const clearSpellingScene = () => {
        spellingHiddenIds.forEach((id) => {
          const e = rigMap.get(id);
          if (e && !brokenSet.has(id)) {
            e.rig.root.visible = e.meta.visible;
            e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
          }
        });
        spellingHiddenIds.clear();
        spellingRocketFiredSet.clear();
        spellingBlastedSet.clear();
        while (spellingGroup.children.length > 0) {
          spellingGroup.remove(spellingGroup.children[0]);
        }
        spellingGuideArrows.length = 0;
        spellingLetterRigs.length = 0;
        spellingTargetRing = null;
        spellingLayout = null;
        spellingElapsed = 0;
        spellingLastHitCount = 0;
        spellingCelebrated = false;
        spellingYawInit = false;
        spellingCamInit = false;
        spellingBuildKey = '';
      };

      const rebuildSpellingLane = (cfg: SpellingSettings, terrainState: TerrainState, objs: SceneObject[]) => {
        clearSpellingScene();
        const words = parseWordList(cfg.rawInput);
        if (words.length === 0) return;
        spellingWordsCount = words.length;
        spellingWordIdx = ((cfg.wordIndex % words.length) + words.length) % words.length;
        const activeWord = words[spellingWordIdx];
        const randomSeed =
          Math.floor(Math.random() * 1e9) +
          spellingWordIdx * 997 +
          (cfg.rerollSeed ?? 0) * 7919 +
          Date.now() % 10000;
        const layout = computeSpellingLayout(activeWord, {
          mapSize: terrainState.size,
          secondsPerLetter: cfg.secondsPerLetter,
          celebrateSec: cfg.celebrateSec,
          routeSeed: randomSeed,
          excludeArchetype: spellingLastArchetype,
        });
        spellingLayout = layout;
        spellingLastArchetype = layout.archetype;

        // 1. Clear ONLY static obstacles sitting directly on the driving trail; keep living creatures & background vehicles visible beside the route!
        const spellArenaLim = Math.max(78, terrainState.size / 2 - 14);
        const spellRunnerChosen = resolveTourMainActor(objs, cfg.tourActorId);
        rigMap.forEach((entry, id) => {
          if (id === activeControlId || entry.meta.isMainVehicle || id === spellRunnerChosen?.id) return;
          if (entry.meta.assetId === 'hot_air_balloon') return;
          if (isPointInSpellingCorridor(entry.meta.position.x, entry.meta.position.z, layout, 10.5)) {
            if (
              isLivingCreature(entry.meta) ||
              entry.meta.interaction === 'vehicle' ||
              entry.meta.interaction === 'aircraft'
            ) {
              const nudged = nudgeOutsideSpellingCorridor(
                entry.rig.root.position.x,
                entry.rig.root.position.z,
                layout,
                14.5,
                spellArenaLim,
                Math.round(hashPhaseSeed(id) * 100),
              );
              const ny = sampleWorldGround(terrainState, objs, nudged.x, nudged.z);
              const isBoatOnWater =
                entry.meta.assetId === 'kapal_laut' &&
                waterMesh.visible &&
                ny < activeBiomeWaterBaseY;
              const elevY =
                entry.meta.interaction === 'aircraft'
                  ? Math.max(ny + 11, entry.meta.position.y)
                  : isBoatOnWater
                    ? activeBiomeWaterBaseY - 0.12
                    : ny;
              entry.rig.root.position.set(nudged.x, elevY, nudged.z);
              entry.shadowDisc.position.set(nudged.x, ny + 0.04, nudged.z);
              entry.rig.root.visible = entry.meta.visible && !brokenSet.has(id);
              entry.shadowDisc.visible = entry.meta.visible && !brokenSet.has(id);
              livingAgentMap.delete(id);
              trafficAgentMap.delete(id);
            } else {
              entry.rig.root.visible = false;
              entry.shadowDisc.visible = false;
              spellingHiddenIds.add(id);
            }
          }
        });

        // 2. Free-roam terrain-hugging GLOWING ENERGY TRAIL (ZERO boring asphalt, ZERO hill clipping, 100% continuous!)
        const sampleCount = Math.min(180, Math.max(80, Math.round(layout.totalDriveDist / 2.2)));
        const curvePts: THREE.Vector3[] = [];
        for (let i = 0; i <= sampleCount; i++) {
          const d = (i / sampleCount) * layout.totalDriveDist;
          const sp = sampleSpellingPath(layout, d);
          const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
          curvePts.push(new THREE.Vector3(sp.x, gy + 0.48, sp.z));
        }
        const smoothCurve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.4);
        const tubeGeo = new THREE.TubeGeometry(smoothCurve, sampleCount, 0.34, 6, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0ea5e9',
          emissiveIntensity: 0.75,
          roughness: 0.25,
          transparent: true,
          opacity: 0.78,
        });
        spellingGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

        // Floating glowing chevron arrows & rainbow guide orbs along the open terrain!
        const arrowGeo = new THREE.ConeGeometry(0.68, 1.45, 4);
        arrowGeo.rotateX(-Math.PI / 2);
        const arrowMat = new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 0.85,
          roughness: 0.2,
        });
        const orbGeo = new THREE.SphereGeometry(0.32, 10, 8);
        for (let d = 6; d < layout.totalDriveDist - 3; d += 11) {
          const sp = sampleSpellingPath(layout, d);
          const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
          const nearLetter = layout.letters.some((ln) => Math.abs(ln.distAlongPath - d) < 5.5);
          if (nearLetter) continue;
          const arrow = new THREE.Mesh(arrowGeo, arrowMat);
          arrow.position.set(sp.x, gy + 1.05, sp.z);
          arrow.rotation.y = sp.rotationY;
          spellingGroup.add(arrow);
          spellingGuideArrows.push({ mesh: arrow, baseY: gy + 1.05, phase: d * 0.25 });

          // Pair soft floating side sparkles framing the wild cross-country path
          const rX = Math.cos(sp.rotationY);
          const rZ = -Math.sin(sp.rotationY);
          const sideColor = layout.letters[Math.floor(d / 35) % layout.letters.length]?.color ?? '#facc15';
          const orbMat = new THREE.MeshBasicMaterial({ color: sideColor, transparent: true, opacity: 0.85 });
          for (const side of [-4.6, 4.6]) {
            const ox = sp.x + rX * side;
            const oz = sp.z + rZ * side;
            const ogy = sampleWorldGround(terrainState, objs, ox, oz);
            const orb = new THREE.Mesh(orbGeo, orbMat);
            orb.position.set(ox, ogy + 0.72, oz);
            spellingGroup.add(orb);
            spellingGuideArrows.push({ mesh: orb, baseY: ogy + 0.72, phase: d * 0.22 + side });
          }
        }

        // Playful golden hoop gates mid-leg between letters for thrilling arcade sightlines!
        const gateGeo = new THREE.TorusGeometry(4.4, 0.28, 10, 28);
        for (let i = 0; i < layout.letters.length - 1; i++) {
          const midDist = (layout.letters[i].distAlongPath + layout.letters[i + 1].distAlongPath) * 0.5;
          const sp = sampleSpellingPath(layout, midDist);
          const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
          const gateMat = new THREE.MeshStandardMaterial({
            color: layout.letters[i + 1].color,
            emissive: layout.letters[i + 1].color,
            emissiveIntensity: 0.45,
            roughness: 0.25,
            metalness: 0.35,
          });
          const gate = new THREE.Mesh(gateGeo, gateMat);
          gate.position.set(sp.x, gy + 3.6, sp.z);
          gate.rotation.y = sp.rotationY;
          spellingGroup.add(gate);
        }

        // 3. Giant vivid glossy 3D letter blocks planted directly on the real 3D terrain!
        layout.letters.forEach((node) => {
          const gy = sampleWorldGround(terrainState, objs, node.x, node.z);
          const fakeObj: SceneObject = {
            id: `spell_${layout.word}_${node.index}`,
            name: `Letter ${node.letter}`,
            assetId: 'letter_block',
            category: 'dekorasi',
            interaction: 'destructible',
            position: { x: node.x, y: gy, z: node.z },
            rotationY: node.headingRotY,
            scale: 1.9,
            color: node.color,
            decalText: node.letter,
            visible: true,
            waypoints: [],
            halfExtents: { x: 1.05, y: 1.05, z: 1.05 },
            mass: 50,
            maxSpeed: 0,
          };
          const rig = buildSceneObjectRig(fakeObj);
          rig.root.position.set(node.x, gy + 0.08, node.z);
          rig.root.rotation.y = node.headingRotY;
          rig.root.scale.setScalar(1.9);
          spellingGroup.add(rig.root);
          spellingLetterRigs.push({
            rig,
            x: node.x,
            y: gy + 0.08,
            z: node.z,
            color: node.color,
            letter: node.letter,
            fly: null,
          });
        });

        // 4. Glowing target ring highlighting the NEXT letter to hit
        spellingTargetRing = new THREE.Mesh(
          new THREE.RingGeometry(2.6, 3.55, 32),
          new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.94 }),
        );
        spellingTargetRing.rotation.x = -Math.PI / 2;
        if (layout.letters[0]) {
          const y0 = spellingLetterRigs[0]?.y ?? 0;
          spellingTargetRing.position.set(layout.letters[0].x, y0 + 0.22, layout.letters[0].z);
        }
        spellingGroup.add(spellingTargetRing);

        // 5. Snap camera immediately behind the truck at the start of the wild trail
        const sp0 = sampleSpellingPath(layout, 0);
        const gy0 = sampleWorldGround(terrainState, objs, sp0.x, sp0.z);
        const fX = -Math.sin(sp0.rotationY);
        const fZ = -Math.cos(sp0.rotationY);
        spellingSmoothYaw = sp0.rotationY;
        spellingYawInit = true;
        camera.position.set(sp0.x - fX * 14.0, gy0 + 5.8, sp0.z - fZ * 14.0);
        spellingCamLook.set(sp0.x + fX * 14, gy0 + 2.1, sp0.z + fZ * 14);
        spellingCamInit = true;
        camera.lookAt(spellingCamLook);
        spellingBuildKey = `${cfg.rawInput}|${cfg.secondsPerLetter}|${cfg.celebrateSec}|${cfg.wordIndex}|${cfg.rerollSeed ?? 0}|${terrainState.size}`;
      };

      const getWaypointNumberTex = (num: number, isStart: boolean): THREE.CanvasTexture => {
        const key = `${num}:${isStart ? 's' : 'm'}`;
        const hit = waypointSpriteTexCache.get(key);
        if (hit) return hit;
        const c = document.createElement('canvas');
        c.width = 96;
        c.height = 96;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = isStart ? '#10b981' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(48, 48, 40, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 7;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 46px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(num), 48, 51);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        waypointSpriteTexCache.set(key, tex);
        return tex;
      };

      // Active controlled object ID in Play mode
      let activeControlId: string | null = null;
      let cockpitHiddenId: string | null = null;
      let topFogBoosted = false;
      const restoreCockpitHidden = () => {
        if (!cockpitHiddenId) return;
        const prev = rigMap.get(cockpitHiddenId);
        if (
          prev &&
          !brokenSet.has(cockpitHiddenId) &&
          !spellingHiddenIds.has(cockpitHiddenId) &&
          !sandboxHiddenIds.has(cockpitHiddenId)
        ) {
          prev.rig.root.visible = prev.meta.visible;
        }
        cockpitHiddenId = null;
      };
      let driverCharacterId: string | null = null;
      let boardedVehicleId: string | null = null;
      let prevMode: AppMode = propsRef.current.mode;

      // Multi-layer recording
      let isRecordingLayer = false;
      let layerStartElapsed = 0;
      let layerFrames: RecordedFrame[] = [];
      let layerReplayElapsed = 0;

      // Canvas video recording (offscreen cover-crop compositor prevents 9:16 squish!)
      let mediaRecorder: MediaRecorder | null = null;
      let activeRecordSessionId = 0;
      let recordCanvas: HTMLCanvasElement | null = null;
      let recordCtx: CanvasRenderingContext2D | null = null;
      let recordPrevSize: { w: number; h: number; pr: number } | null = null;
      let recordAspect: '16:9' | '9:16' = '16:9';
      let brandingLogoImg: HTMLImageElement | null = null;
      let brandingLogoSrc = '';

      // Helper: stamp #31 Auto Branding watermark onto recording canvas
      const drawBrandingOverlay = (ctx2: CanvasRenderingContext2D, w: number, h: number) => {
        const br = propsRef.current.brandingSettings;
        if (!br || !br.enabled) return;
        const targetSrc = br.logoDataUrl ?? '';
        if (targetSrc !== brandingLogoSrc) {
          brandingLogoSrc = targetSrc;
          if (targetSrc) {
            const img = new Image();
            img.src = targetSrc;
            brandingLogoImg = img;
          } else {
            brandingLogoImg = null;
          }
        }
        const isPortrait = h > w;
        const scale = Math.max(0.55, Math.min(2.0, (isPortrait ? w : h) / 1080));
        const pad = (isPortrait ? 32 : 26) * scale;
        const badgeH = (isPortrait ? 46 : 56) * scale;
        const text = (br.channelName || 'FLOW KIDS TV').toUpperCase();
        ctx2.save();
        ctx2.font = `800 ${Math.round((isPortrait ? 20 : 24) * scale)}px sans-serif`;
        const tw = ctx2.measureText(text).width;
        const logoW = brandingLogoImg && brandingLogoImg.complete ? (isPortrait ? 36 : 44) * scale : 0;
        const pillW = tw + logoW + 42 * scale;
        ctx2.fillStyle = 'rgba(13, 19, 28, 0.82)';
        ctx2.beginPath();
        ctx2.roundRect(pad, pad, pillW, badgeH, 12 * scale);
        ctx2.fill();
        ctx2.fillStyle = br.accentColor || '#f59e0b';
        ctx2.fillRect(pad, pad + 8 * scale, 6 * scale, badgeH - 16 * scale);
        if (brandingLogoImg && brandingLogoImg.complete && logoW > 0) {
          ctx2.drawImage(brandingLogoImg, pad + 14 * scale, pad + 6 * scale, badgeH - 12 * scale, badgeH - 12 * scale);
        }
        ctx2.fillStyle = '#f8fafc';
        ctx2.textBaseline = 'middle';
        ctx2.fillText(text, pad + 22 * scale + logoW, pad + badgeH / 2 + 1);
        if (br.showCta && br.ctaText) {
          const cta = br.ctaText.toUpperCase();
          ctx2.font = `800 ${Math.round((isPortrait ? 18 : 22) * scale)}px sans-serif`;
          const cw = ctx2.measureText(cta).width + 32 * scale;
          const ctaX = w - pad - cw;
          // In 9:16 portrait mode, pin CTA chip cleanly at top-right so it never clashes with bottom Driver Speech Bubble
          const ctaY = isPortrait ? pad : h - pad - badgeH;
          ctx2.fillStyle = br.accentColor || '#f59e0b';
          ctx2.beginPath();
          ctx2.roundRect(ctaX, ctaY, cw, badgeH, 12 * scale);
          ctx2.fill();
          ctx2.fillStyle = '#0f172a';
          ctx2.textAlign = 'center';
          ctx2.fillText(cta, ctaX + cw / 2, ctaY + badgeH / 2 + 1);
        }
        ctx2.restore();
      };

      // Composite ALL live studio overlays (WordBuilderHUD, Birthday Banner, Finale Card, Driver CTA Bubble, Quiz, Edu, Rescue)
      const drawAllRecordOverlays = (ctx2: CanvasRenderingContext2D, w: number, h: number) => {
        drawBrandingOverlay(ctx2, w, h);
        const curP = propsRef.current;
        const lang: GlobalLangCode = curP.globalLang ?? (curP.spelling?.voiceLang === 'id' ? 'id' : 'en');
        const bSet = curP.birthdaySettings;
        const bannerText = bSet?.active ? buildBirthdayBanner(bSet, lang) : '';
        const finale = curP.birthdayFinale
          ? {
              name: curP.birthdayFinale.name,
              message: curP.birthdayFinale.message,
              wishLine: GLOBAL_LANGUAGES[lang].birthdayTemplate(curP.birthdayFinale.name),
            }
          : null;
        drawStudioOverlaysOnCanvas(ctx2, w, h, {
          isPortrait: h > w,
          spellingActive: Boolean(curP.spelling?.active),
          spellingHud: curP.spellingHud ?? null,
          birthdayActive: Boolean(bSet?.active),
          birthdayBannerText: bannerText,
          birthdayFinale: finale,
          driverCtaMsg: curP.driverCtaMsg ?? null,
          rescueSubtitle: curP.rescueModeActive ? curP.rescueSubtitle ?? null : null,
          eduPopup: curP.eduPopup ?? null,
          quizBanner: curP.quizBanner ?? null,
          battleHud:
            curP.battleSettings?.active && curP.battleSettings.showBattleHud !== false
              ? latestBattleOverlayHud
              : null,
        });
      };

      // Keyboard state
      const keys = new Set<string>();
      let pendingSpaceJump = false;
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        keys.add(e.code);
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'PageUp', 'PageDown'].includes(e.code)) {
          if (propsRef.current.mode === 'play') e.preventDefault();
        }
        if (propsRef.current.mode === 'play') {
          if (e.code === 'Space' && !e.repeat) pendingSpaceJump = true;
          if (e.code === 'KeyF') sceneApiRef.current?.enterOrExitVehicle();
          if (e.code === 'KeyC') {
            const active = activeControlId ? rigMap.get(activeControlId)?.meta : undefined;
            if (active && active.interaction !== 'aircraft') {
              sceneApiRef.current?.toggleTrailerHitch();
            }
          }
          if (e.code === 'KeyK') propsRef.current.onLightCycle?.();
          if (e.code === 'KeyR') sceneApiRef.current?.repairActiveVehicle();
          if (e.code === 'KeyE') sceneApiRef.current?.fireActiveWeapon();
          if (e.code === 'KeyV') propsRef.current.onHoverToggle?.();
          if (e.code === 'KeyB') propsRef.current.audioEngine.setHorn(true);
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keys.delete(e.code);
        if (e.code === 'KeyB') propsRef.current.audioEngine.setHorn(false);
      };
      const clearInputs = () => {
        keys.clear();
        pendingSpaceJump = false;
        propsRef.current.audioEngine.setHorn(false);
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', clearInputs);
      document.addEventListener('visibilitychange', clearInputs);

      // Sync terrain geometry + vertex colors
      const syncTerrain = (t: TerrainState) => {
        const preset = getPreset(t.presetId);
        const needed = t.res * t.res;
        let geoToUse = terrainMesh.geometry as THREE.PlaneGeometry;
        const sizeChanged = currentTerrainSize !== t.size;
        const resChanged = currentTerrainRes !== t.res;
        if (sizeChanged || resChanged) {
          const next = new THREE.PlaneGeometry(t.size, t.size, t.res - 1, t.res - 1);
          next.rotateX(-Math.PI / 2);
          terrainMesh.geometry.dispose();
          terrainMesh.geometry = next;
          geoToUse = next;
          currentTerrainSize = t.size;
          currentTerrainRes = t.res;

          const rep = Math.max(22, t.size / 7.5);
          terrainTex.map.repeat.set(rep, rep);
          terrainTex.bumpMap.repeat.set(rep, rep);

          horizonApron.geometry.dispose();
          horizonApron.geometry = new THREE.RingGeometry(t.size * 0.48, t.size * 3.0, 48);
          waterMesh.geometry.dispose();
          waterMesh.geometry = new THREE.PlaneGeometry(t.size * 3.2, t.size * 3.2);
          camera.far = Math.max(1200, t.size * 3.5);
          camera.updateProjectionMatrix();
          controls.maxDistance = Math.max(260, t.size * 0.85);
        }
        const posAttr = geoToUse.attributes.position as THREE.BufferAttribute;
        const colors = new Float32Array(needed * 3);
        const baseCol = new THREE.Color(t.groundTint || preset.groundTint);
        const tmp = new THREE.Color();

        for (let i = 0; i < needed; i++) {
          const h = t.heights[i] ?? 0;
          posAttr.setY(i, h);
          const pCode = t.paint[i] ?? 0;
          if (pCode === 0) {
            tmp.copy(baseCol);
          } else {
            tmp.copy(PAINT_COLORS[pCode] ?? baseCol);
          }
          // Subtle height shading
          const shade = Math.max(0.84, Math.min(1.12, 0.96 + h * 0.015));
          colors[i * 3] = tmp.r * shade;
          colors[i * 3 + 1] = tmp.g * shade;
          colors[i * 3 + 2] = tmp.b * shade;
        }
        posAttr.needsUpdate = true;
        geoToUse.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geoToUse.computeVertexNormals();
        if (sizeChanged || resChanged) {
          layoutPerimeterTrees(t);
        }

        // Sync custom pluggable 3D map overlay mesh (real collision raycast)
        const desiredMapKey = t.customMapKey ?? null;
        if (desiredMapKey !== loadedCustomMapKey || (desiredMapKey && !customMapGroup)) {
          if (customMapGroup) {
            scene.remove(customMapGroup);
            customMapGroup = null;
          }
          loadedCustomMapKey = desiredMapKey;
          if (desiredMapKey) {
            const mapMesh = getCachedCustomModel(desiredMapKey);
            if (mapMesh) {
              mapMesh.traverse((c) => {
                if ((c as THREE.Mesh).isMesh) {
                  c.receiveShadow = true;
                }
              });
              scene.add(mapMesh);
              customMapGroup = mapMesh;
              terrainMesh.visible = false;
              borderTrunks.visible = false;
              borderCrowns.visible = false;
            } else {
              terrainMesh.visible = true;
              borderTrunks.visible = true;
              borderCrowns.visible = true;
            }
          } else {
            terrainMesh.visible = true;
            borderTrunks.visible = true;
            borderCrowns.visible = true;
          }
        }

        // Update water, sky clouds, border biome foliage & apron colors
        const biomeCfg = getBiomeVisualConfig(preset.id);
        activeBiomeWaveAmp = biomeCfg.waterWaveAmp;
        waterMat.color.set(biomeCfg.waterColor);
        waterMat.opacity = biomeCfg.waterOpacity;
        if (biomeCfg.waterEmissive) {
          waterMat.emissive.set(biomeCfg.waterEmissive);
          waterMat.emissiveIntensity = biomeCfg.waterEmissiveIntensity ?? 0.65;
        } else {
          waterMat.emissive.set('#000000');
          waterMat.emissiveIntensity = 0;
        }
        cloudDeckGroup.visible = biomeCfg.hasFloatingClouds;
        auroraGroup.visible = t.presetId === 'teluk_aurora';
        if (t.presetId === 'festival_lampion') {
          fireflyPoints.visible = true;
          fireflyMat.color.set('#fbbf24');
          fireflyMat.size = 1.55;
        } else if (t.presetId === 'hutan_kunang') {
          fireflyPoints.visible = true;
          fireflyMat.color.set('#5eead4');
          fireflyMat.size = 1.45;
        } else {
          fireflyPoints.visible = false;
        }

        const effWater =
          t.customMapWaterLevel !== undefined
            ? t.customMapWaterLevel
            : preset.waterLevel;
        if (effWater !== null) {
          waterMesh.visible = true;
          activeBiomeWaterBaseY = effWater;
          waterMesh.position.y = effWater;
        } else {
          waterMesh.visible = false;
        }
        (horizonApron.material as THREE.MeshStandardMaterial).color.set(biomeCfg.apronColor);
        if (!desiredMapKey) {
          const showTrees = !biomeCfg.hideBorderTrees;
          borderTrunks.visible = showTrees;
          borderCrowns.visible = showTrees;
          (borderTrunks.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderTrunkColor);
          (borderCrowns.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderCrownColor);
        }

        const nextPresetKey = `${t.presetId}:${t.size}:${t.res}`;
        if (nextPresetKey !== lastTerrainPresetKey || sizeChanged || resChanged) {
          const presetChanged = lastTerrainPresetKey !== '' && nextPresetKey !== lastTerrainPresetKey;
          lastTerrainPresetKey = nextPresetKey;
          terrainBaseHeights = t.heights.slice();
          terrainBasePaint = t.paint.slice();
          worldBillboardSmash.clear();
          studioPropSmash.clear();
          if (presetChanged) {
            dynMap.clear();
            trafficAgentMap.clear();
            runDistMap.clear();
            actorAirHopMap.clear();
            smashFlyMap.clear();
            knockbackMap.clear();
            ballVelMap.clear();
            fireStateMap.clear();
            damageMap.clear();
            squashMap.clear();
            battleSmoothYMap.clear();
            battleRepelVelMap.clear();
            activeControlId = null;
            driverCharacterId = null;
            boardedVehicleId = null;
            objectsSyncRef.current.dirty = true;
          }
          neonPlanks.domainPlank.visible = true;
          neonPlanks.ctaPlank.visible = true;
          neonPlanks.domainPlank.rotation.set(0, 0, 0);
          neonPlanks.ctaPlank.rotation.set(0, 0, 0);
          layoutPerimeterTrees(t);
        }

        // Always ground both mandatory neon planks solidly above terrain & water/lava on every map
        if (!worldBillboardSmash.has('domain') && !worldBillboardSmash.has('cta')) {
          neonPlanks.updatePlacement(t.size, (px, pz) => {
            const gy = sampleTerrainHeight(t, px, pz);
            return effWater !== null ? Math.max(effWater + 0.4, gy) : gy;
          });
        }
      };

      // Sync visual lighting / atmosphere
      const syncVisual = (v: VisualSettings, presetId: TerrainState['presetId']) => {
        const preset = getPreset(presetId);
        renderer.toneMappingExposure = v.exposure;
        canvas.style.filter = `contrast(${v.contrast}) saturate(${v.saturation})`;

        const az = THREE.MathUtils.degToRad(v.sunAzimuth);
        const el = THREE.MathUtils.degToRad(v.sunElevation);
        const r = 75;
        sun.position.set(
          Math.cos(el) * Math.sin(az) * r,
          Math.sin(el) * r,
          Math.cos(el) * Math.cos(az) * r,
        );

        let skyHex = preset.skyHorizon;
        let sunHex = '#fff4da';
        let hemiSky = '#c8e4ff';
        let hemiGround = '#6b624d';
        let hemiInt = 0.85;

        if (v.timeOfDay === 'sore') {
          skyHex = '#efc89b';
          sunHex = '#ffd29d';
          hemiSky = '#ffddb8';
          hemiInt = 0.72;
        } else if (v.timeOfDay === 'senja') {
          skyHex = '#a96e7d';
          sunHex = '#ff9a62';
          hemiSky = '#c2838c';
          hemiGround = '#3e3540';
          hemiInt = 0.56;
        } else if (v.timeOfDay === 'malam') {
          // Respect each native night map's own atmospheric horizon tint
          skyHex = preset.defaultTimeOfDay === 'malam' ? preset.skyHorizon : '#0f1729';
          sunHex = preset.id === 'festival_lampion' ? '#e8c49a' : preset.id === 'teluk_aurora' ? '#66d6d0' : preset.id === 'hutan_kunang' ? '#6de0c6' : '#9ab8eb';
          hemiSky = preset.id === 'festival_lampion' ? '#2c2052' : preset.id === 'teluk_aurora' ? '#11414f' : preset.id === 'hutan_kunang' ? '#123935' : '#283d6b';
          hemiGround = preset.id === 'festival_lampion' ? '#181120' : preset.id === 'teluk_aurora' ? '#0d1a24' : '#0b161a';
          hemiInt = preset.defaultTimeOfDay === 'malam' ? 0.46 : 0.42;
        }

        nightSkyGroup.visible = v.timeOfDay === 'malam';

        if (v.weather === 'mendung' && v.timeOfDay !== 'malam') {
          skyHex = '#9aa6b5';
          sunHex = '#e2e8f0';
          hemiSky = '#aeb8c7';
          hemiInt = 0.9;
        }

        scene.background = new THREE.Color(skyHex);
        scene.fog = new THREE.Fog(skyHex, Math.max(25, v.fogDistance * 0.42), v.fogDistance);
        sun.color.set(sunHex);
        const effSunIntensity =
          v.timeOfDay === 'malam' && preset.defaultTimeOfDay === 'malam'
            ? Math.max(0.62, Math.min(0.88, v.sunIntensity + 0.18))
            : v.sunIntensity;
        sun.intensity = v.weather === 'mendung' ? effSunIntensity * 0.55 : effSunIntensity;
        sun.shadow.radius = v.shadowSoftness;
        hemi.color.set(hemiSky);
        hemi.groundColor.set(hemiGround);
        hemi.intensity = hemiInt;

        // Toggle street lamps emissive based on time of day
        const nightFactor = v.timeOfDay === 'malam' ? 2.6 : v.timeOfDay === 'senja' ? 1.5 : 0.18;
        rigMap.forEach(({ rig }) => {
          for (const bulb of rig.lampBulbMeshes) {
            (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = nightFactor;
          }
        });
      };

      // Sync track waypoint visualizers
      const rebuildTracks = (objs: SceneObject[], selectedId: string | null) => {
        const disposedGeos = new Set<THREE.BufferGeometry>();
        const disposedMats = new Set<THREE.Material>();
        while (tracksGroup.children.length > 0) {
          const child = tracksGroup.children.pop()!;
          const obj3 = child as THREE.Mesh | THREE.Line;
          if (obj3.geometry && !disposedGeos.has(obj3.geometry)) {
            disposedGeos.add(obj3.geometry);
            obj3.geometry.dispose();
          }
          const mat = obj3.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => {
              if (!disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            });
          } else if (mat && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
          tracksGroup.remove(child);
        }
        const terrain = propsRef.current.terrain;
        for (const obj of objs) {
          if (obj.waypoints.length < 1) continue;
          const isSel = obj.id === selectedId;
          const pts = obj.waypoints.map(
            (w) => new THREE.Vector3(w.x, sampleTerrainHeight(terrain, w.x, w.z) + 0.35, w.z),
          );
          if (pts.length >= 2) {
            const lineGeo = new THREE.BufferGeometry().setFromPoints(
              propsRef.current.runSettings.loop && pts.length >= 2 ? [...pts, pts[0]] : pts,
            );
            const lineMat = new THREE.LineBasicMaterial({
              color: isSel ? '#f59e0b' : '#10b981',
              linewidth: 2,
            });
            tracksGroup.add(new THREE.Line(lineGeo, lineMat));
          }
          // Numbered node discs + crisp floating order badges (1, 2, 3...)
          const nodeGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 14);
          pts.forEach((p, idx) => {
            const isStart = idx === 0;
            const nodeMat = new THREE.MeshBasicMaterial({
              color: isStart ? '#10b981' : isSel ? '#fbbf24' : '#34d399',
            });
            const m = new THREE.Mesh(nodeGeo, nodeMat);
            m.position.copy(p);
            if (isStart) m.scale.set(1.35, 1.4, 1.35);
            tracksGroup.add(m);

            const spriteMat = new THREE.SpriteMaterial({
              map: getWaypointNumberTex(idx + 1, isStart),
              depthTest: false,
            });
            const sprite = new THREE.Sprite(spriteMat);
            sprite.position.set(p.x, p.y + 1.85, p.z);
            sprite.scale.set(1.45, 1.45, 1);
            sprite.renderOrder = 20;
            tracksGroup.add(sprite);
          });
        }
      };

      // Sync scene objects
      const syncObjects = (objs: SceneObject[], selectedId: string | null) => {
        const keep = new Set(objs.map((o) => o.id));
        for (const [id, entry] of rigMap.entries()) {
          if (!keep.has(id)) {
            scene.remove(entry.rig.root);
            scene.remove(entry.shadowDisc);
            rigMap.delete(id);
            dynMap.delete(id);
            runDistMap.delete(id);
            runSmoothSpeedMap.delete(id);
            runSmoothYawMap.delete(id);
          }
        }

        const terrain = propsRef.current.terrain;
        for (const obj of objs) {
          let entry = rigMap.get(obj.id);
          const customAvailable = obj.customModelKey ? Boolean(getCachedCustomModel(obj.customModelKey)) : false;
          const customKeyMarker = obj.assetId === 'letter_block'
            ? `letter:${normalizeAlphabetLetter(obj.decalText ?? obj.name)}:${obj.color}`
            : obj.assetId === 'number_block'
              ? `number:${normalizeNumberValue(obj.decalText ?? obj.name)}:${obj.color}`
              : obj.assetId === 'shape_block'
                ? `shape:${normalizeShapeKind(obj.decalText ?? obj.name)}:${obj.color}`
                : obj.assetId === 'color_tunnel'
                  ? `tunnel:${parsePaintTunnelSpec(obj.decalText) ? 'paint_booth' : 'rainbow'}`
                  : obj.customModelKey
                    ? `${obj.customModelKey}:${customAvailable ? '1' : '0'}`
                    : undefined;
          if (
            !entry ||
            entry.meta.assetId !== obj.assetId ||
            entry.customKeyBuilt !== customKeyMarker
          ) {
            if (entry) {
              scene.remove(entry.rig.root);
              scene.remove(entry.shadowDisc);
            }
            let rig: ModelRig;
            try {
              rig = buildSceneObjectRig(obj);
            } catch {
              rig = buildSceneObjectRig({ ...obj, assetId: 'crate', customModelKey: undefined });
              propsRef.current.onToast(`Gagal menampilkan aset "${obj.name}", memakai placeholder.`);
            }
            rig.root.userData.objectId = obj.id;
            rig.root.traverse((c) => { c.userData.objectId = obj.id; });
            scene.add(rig.root);

            const shadowSize = Math.max(obj.halfExtents.x, obj.halfExtents.z) * 2.5;
            const shadowDisc = new THREE.Mesh(
              new THREE.PlaneGeometry(shadowSize, shadowSize),
              new THREE.MeshBasicMaterial({
                map: contactShadowTex,
                transparent: true,
                depthWrite: false,
                opacity: obj.assetId === 'road_strip' || obj.assetId === 'hot_air_balloon' ? 0 : 0.65,
              }),
            );
            shadowDisc.rotation.x = -Math.PI / 2;
            scene.add(shadowDisc);

            entry = { rig, shadowDisc, meta: { ...obj }, customKeyBuilt: customKeyMarker };
            rigMap.set(obj.id, entry);
          }

          const isLivePaintBooth =
            Boolean(entry) &&
            entry.meta.assetId === 'color_tunnel' &&
            obj.assetId === 'color_tunnel' &&
            Boolean(parsePaintTunnelSpec(entry.meta.decalText)) &&
            Boolean(parsePaintTunnelSpec(obj.decalText)) &&
            Boolean(propsRef.current.runSettings.active);
          const preservedColor = isLivePaintBooth ? entry.meta.color : obj.color;
          const preservedDecal = isLivePaintBooth ? entry.meta.decalText : obj.decalText;
          entry.meta = {
            ...obj,
            color: preservedColor,
            decalText: preservedDecal,
            position: { ...obj.position },
            waypoints: obj.waypoints.map((w) => ({ ...w })),
          };
          if (!isLivePaintBooth) {
            updateRigColor(entry.rig, obj.color);
            applyDecalToRig(entry.rig, obj.decalText ?? '');
          }
          entry.rig.root.visible =
            obj.visible && !brokenSet.has(obj.id) && !sandboxHiddenIds.has(obj.id);
          entry.rig.root.scale.setScalar(obj.scale);
          entry.shadowDisc.scale.setScalar(obj.scale);
          entry.shadowDisc.visible = entry.rig.root.visible && obj.assetId !== 'road_strip';

          // Don't snap controlled vehicle back to props position during Play or Battle mode
          const preserveDyn =
            (propsRef.current.mode === 'play' || Boolean(propsRef.current.battleSettings?.active)) &&
            dynMap.has(obj.id);
          if (!preserveDyn) {
            actorAirHopMap.delete(obj.id);
            knockbackMap.delete(obj.id);
            const terrainY = sampleTerrainHeight(terrain, obj.position.x, obj.position.z);
            const isBoatOnWater =
              obj.assetId === 'kapal_laut' &&
              waterMesh.visible &&
              terrainY < activeBiomeWaterBaseY;
            const isAerialKeepY =
              obj.assetId === 'hot_air_balloon' ||
              obj.assetId === 'ring_gate' ||
              (obj.interaction === 'aircraft' && !obj.isParked && obj.position.y > terrainY + 0.5);
            const isStackOrSurface =
              obj.interaction === 'surface' || obj.assetId === 'crate';
            const groundY = isAerialKeepY
              ? obj.position.y
              : isBoatOnWater
                ? activeBiomeWaterBaseY - 0.12
                : isStackOrSurface
                  ? Math.max(obj.position.y, terrainY)
                  : terrainY;
            entry.rig.root.position.set(obj.position.x, groundY, obj.position.z);
            entry.rig.root.rotation.y = obj.rotationY;
            entry.shadowDisc.position.set(
              obj.position.x,
              (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : terrainY) + 0.04,
              obj.position.z,
            );
            dynMap.set(obj.id, {
              position: { x: obj.position.x, y: groundY, z: obj.position.z },
              rotationY: obj.rotationY,
              speed: 0,
              steerAngle: 0,
              wheelSpin: 0,
              pitch: 0,
              roll: 0,
              verticalVel: 0,
            });
          }
        }

        // Choose main Character in normal Play/Editor (exempting Eja Kata / Auto A-Z / Shape Tour which honor chosen vehicle/aircraft)
        const mainObj =
          propsRef.current.spelling?.active || propsRef.current.runSettings.active
            ? resolveTourMainActor(objs, propsRef.current.spelling?.tourActorId)
            : (pickPlayMainCharacter(objs) ?? pickFallbackMainActor(objs));
        if (!activeControlId || !rigMap.has(activeControlId)) {
          activeControlId = mainObj?.id ?? null;
        } else if (propsRef.current.mode === 'editor' && mainObj && rigMap.has(mainObj.id) && !driverCharacterId) {
          activeControlId = mainObj.id;
        }

        // Update selection ring
        if (selectedId && rigMap.has(selectedId) && propsRef.current.mode === 'editor') {
          const sel = rigMap.get(selectedId)!;
          const r = Math.max(sel.meta.halfExtents.x, sel.meta.halfExtents.z) * sel.meta.scale * 1.15;
          selectionRing.visible = true;
          selectionRing.scale.set(r, r, 1);
          selectionRing.position.set(
            sel.rig.root.position.x,
            sel.rig.root.position.y + 0.14,
            sel.rig.root.position.z,
          );
        } else {
          selectionRing.visible = false;
        }

        rebuildTracks(objs, selectedId);
      };

      // Raycasting & pointer interaction (select / drag / sculpt / paint / draw track)
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let isDraggingObj = false;
      let dragObjId: string | null = null;
      let isBrushing = false;
      let pointerDownPos = { x: 0, y: 0 };
      let flattenAnchorY: number | undefined;
      let lastBrushEmit = 0;

      const updatePointer = (ev: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (ev: PointerEvent) => {
        if (ev.button !== 0) return;
        propsRef.current.audioEngine.unlock();
        updatePointer(ev);
        pointerDownPos = { x: ev.clientX, y: ev.clientY };

        const cur = propsRef.current;
        if (
          cur.mode === 'play' &&
          cur.battleSettings?.active &&
          (cur.battleSettings.sniperMode || cur.battleSettings.cameraPreset === 'sniper')
        ) {
          sceneApiRef.current?.fireActiveWeapon();
          return;
        }
        if (cur.mode === 'editor') {
          raycaster.setFromCamera(pointer, camera);

          // 1. Drawing RUN waypoints (snaps EXACTLY onto clicked letters/shapes/balls/objects!)
          if (cur.runSettings.drawingTrack) {
            const selEntry = cur.selectedId ? rigMap.get(cur.selectedId) : undefined;
            const selIsMovable =
              selEntry &&
              (selEntry.meta.interaction === 'vehicle' ||
                selEntry.meta.interaction === 'aircraft' ||
                selEntry.meta.interaction === 'character' ||
                selEntry.meta.interaction === 'animal');
            const targetId = selIsMovable
              ? selEntry.meta.id
              : activeControlId ?? cur.objects.find((o) => o.interaction === 'vehicle')?.id;
            if (!targetId) {
              cur.onToast('Pilih kendaraan dulu untuk menggambar lintasan.');
              return;
            }
            const targetObj = cur.objects.find((o) => o.id === targetId);
            const nextNum = (targetObj?.waypoints.length ?? 0) + 1;

            // Check 3D objects first so clicking directly on Letter A / C / Triangle snaps to exact center!
            const snapRoots = Array.from(rigMap.values())
              .filter((v) => v.rig.root.visible && v.meta.id !== targetId && v.meta.assetId !== 'road_strip')
              .map((v) => v.rig.root);
            const objHit = raycaster.intersectObjects(snapRoots, true)[0];
            if (objHit) {
              const hitId = objHit.object.userData.objectId as string | undefined;
              const hitEntry = hitId ? rigMap.get(hitId) : undefined;
              if (hitEntry) {
                const hx = Number(hitEntry.rig.root.position.x.toFixed(2));
                const hz = Number(hitEntry.rig.root.position.z.toFixed(2));
                const hy = Number(sampleTerrainHeight(cur.terrain, hx, hz).toFixed(2));
                if (!cur.runSettings.active) runDistMap.delete(targetId);
                cur.onAddWaypoint(targetId, { x: hx, y: hy, z: hz });
                cur.onToast(`Titik #${nextNum} tepat di "${hitEntry.meta.name}"!`);
                return;
              }
            }

            const hit = raycaster.intersectObject(terrainMesh, false)[0];
            if (hit) {
              if (!cur.runSettings.active) runDistMap.delete(targetId);
              cur.onAddWaypoint(targetId, {
                x: Number(hit.point.x.toFixed(2)),
                y: Number(hit.point.y.toFixed(2)),
                z: Number(hit.point.z.toFixed(2)),
              });
            }
            return;
          }

          // 2. Terrain brush sculpting/painting
          if (cur.brush.tool !== 'none') {
            const hit = raycaster.intersectObject(terrainMesh, false)[0];
            if (hit) {
              isBrushing = true;
              controls.enabled = false;
              flattenAnchorY = sampleTerrainHeight(cur.terrain, hit.point.x, hit.point.z);
              const nextT = applyTerrainBrush(cur.terrain, hit.point.x, hit.point.z, cur.brush, 0.08, flattenAnchorY);
              cur.onTerrainChange(nextT);
              lastBrushEmit = performance.now();
            }
            return;
          }

          // 3. Select / drag existing object
          const roots = Array.from(rigMap.values())
            .filter((v) => v.rig.root.visible)
            .map((v) => v.rig.root);
          const hits = raycaster.intersectObjects(roots, true);
          if (hits.length > 0) {
            const objId = hits[0].object.userData.objectId as string | undefined;
            if (objId) {
              cur.onSelectObject(objId);
              if (objId === cur.selectedId) {
                isDraggingObj = true;
                dragObjId = objId;
                controls.enabled = false;
              }
              return;
            }
          }
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        updatePointer(ev);
        const cur = propsRef.current;

        if (cur.mode === 'editor' && cur.brush.tool !== 'none') {
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObject(terrainMesh, false)[0];
          if (hit) {
            brushRing.visible = true;
            brushRing.position.set(hit.point.x, hit.point.y + 0.16, hit.point.z);
            brushRing.scale.set(cur.brush.radius, cur.brush.radius, 1);
            if (isBrushing && performance.now() - lastBrushEmit > 55) {
              const nextT = applyTerrainBrush(cur.terrain, hit.point.x, hit.point.z, cur.brush, 0.08, flattenAnchorY);
              cur.onTerrainChange(nextT);
              lastBrushEmit = performance.now();
            }
          } else {
            brushRing.visible = false;
          }
          return;
        }
        brushRing.visible = false;

        if (isDraggingObj && dragObjId) {
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObject(terrainMesh, false)[0];
          if (hit) {
            const entry = rigMap.get(dragObjId);
            if (entry) {
              const y =
                entry.meta.assetId === 'hot_air_balloon' || entry.meta.assetId === 'ring_gate'
                  ? entry.meta.position.y
                  : hit.point.y;
              entry.rig.root.position.set(hit.point.x, y, hit.point.z);
              entry.shadowDisc.position.set(hit.point.x, hit.point.y + 0.04, hit.point.z);
              selectionRing.position.set(hit.point.x, y + 0.14, hit.point.z);
            }
          }
        }
      };

      const onPointerUp = (ev: PointerEvent) => {
        if (isBrushing) {
          isBrushing = false;
          controls.enabled = true;
          flattenAnchorY = undefined;
        }
        if (isDraggingObj && dragObjId) {
          isDraggingObj = false;
          controls.enabled = true;
          const entry = rigMap.get(dragObjId);
          if (entry) {
            propsRef.current.onObjectTransform(
              dragObjId,
              {
                x: Number(entry.rig.root.position.x.toFixed(2)),
                y: Number(entry.rig.root.position.y.toFixed(2)),
                z: Number(entry.rig.root.position.z.toFixed(2)),
              },
              entry.rig.root.rotation.y,
            );
          }
          dragObjId = null;
          return;
        }

        // Deselect on empty ground click (short click, not orbit drag)
        const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
        if (moved < 5 && propsRef.current.mode === 'editor' && !propsRef.current.runSettings.drawingTrack && propsRef.current.brush.tool === 'none') {
          updatePointer(ev);
          raycaster.setFromCamera(pointer, camera);
          const roots = Array.from(rigMap.values()).map((v) => v.rig.root);
          const hits = raycaster.intersectObjects(roots, true);
          if (hits.length === 0) {
            propsRef.current.onSelectObject(null);
          }
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      // Expose imperative API
      sceneApiRef.current = {
        focusObject: (id: string) => {
          if (terrainSyncRef.current.dirty) {
            terrainSyncRef.current.dirty = false;
            syncTerrain(propsRef.current.terrain);
            syncVisual(propsRef.current.visual, propsRef.current.terrain.presetId);
            rebuildTracks(propsRef.current.objects, propsRef.current.selectedId);
          }
          if (visualSyncRef.current.dirty) {
            visualSyncRef.current.dirty = false;
            syncVisual(propsRef.current.visual, propsRef.current.terrain.presetId);
          }
          if (objectsSyncRef.current.dirty) {
            objectsSyncRef.current.dirty = false;
            syncObjects(propsRef.current.objects, propsRef.current.selectedId);
          }
          const entry = rigMap.get(id);
          if (!entry) return;
          const p = entry.rig.root.position;
          const yaw = entry.rig.root.rotation.y || 0;
          const radius = Math.max(entry.meta.halfExtents.x, entry.meta.halfExtents.z, 1.2) * (entry.meta.scale || 1);
          const isChar = entry.meta.interaction === 'character';
          const dist = isChar
            ? Math.max(5.5, Math.min(9.5, radius * 4.4))
            : Math.max(7.2, Math.min(18, radius * 3.1));
          const heightOffset = isChar ? 2.4 : Math.max(3.2, radius * 1.15);
          const targetY = p.y + (isChar ? 1.45 : Math.max(1.0, radius * 0.4));
          // 3/4 front-right angle so the character/vehicle face is clearly framed
          const camYaw = yaw + 0.52;
          controls.target.set(p.x, targetY, p.z);
          camera.position.set(
            p.x - Math.sin(camYaw) * dist,
            p.y + heightOffset,
            p.z - Math.cos(camYaw) * dist,
          );
          controls.update();
          renderer.render(scene, camera);
        },
        resetCamera: () => {
          controls.target.set(0, 1.5, -2);
          camera.position.set(18, 13, 28);
          controls.update();
        },
        captureThumbnail: () => {
          try {
            renderer.render(scene, camera);
            return canvas.toDataURL('image/jpeg', 0.6);
          } catch {
            return undefined;
          }
        },
        captureHighResPng: (w = 1920, h = 1080) => {
          try {
            const prevW = container.clientWidth || window.innerWidth;
            const prevH = container.clientHeight || window.innerHeight;
            const prevPr = renderer.getPixelRatio();
            renderer.setPixelRatio(1);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
            const dataUrl = canvas.toDataURL('image/png');
            renderer.setPixelRatio(prevPr);
            renderer.setSize(prevW, prevH, false);
            camera.aspect = prevW / prevH;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
            return dataUrl;
          } catch {
            return undefined;
          }
        },
        renderPreviewThumbnail: (customModelKey: string) => {
          try {
            const preview = getCachedCustomModel(customModelKey);
            if (!preview) return undefined;
            const miniScene = new THREE.Scene();
            miniScene.background = new THREE.Color('#131b29');
            miniScene.add(new THREE.HemisphereLight('#ffffff', '#334155', 1.4));
            const dir = new THREE.DirectionalLight('#fff2cc', 2.0);
            dir.position.set(8, 12, 10);
            miniScene.add(dir);
            miniScene.add(preview);
            const box = new THREE.Box3().setFromObject(preview);
            const center = new THREE.Vector3();
            const size = new THREE.Vector3();
            box.getCenter(center);
            box.getSize(size);
            const maxDim = Math.max(size.x, size.y, size.z, 1);
            const miniCam = new THREE.PerspectiveCamera(42, 1, 0.1, maxDim * 20);
            miniCam.position.set(center.x + maxDim * 1.15, center.y + maxDim * 0.75, center.z + maxDim * 1.25);
            miniCam.lookAt(center);

            const prevW = container.clientWidth || window.innerWidth;
            const prevH = container.clientHeight || window.innerHeight;
            renderer.setSize(256, 256, false);
            renderer.render(miniScene, miniCam);
            const thumb = canvas.toDataURL('image/jpeg', 0.8);
            renderer.setSize(prevW, prevH, false);
            renderer.render(scene, camera);
            return thumb;
          } catch {
            return undefined;
          }
        },
        snapAllObjectsToGround: () => {
          const t = propsRef.current.terrain;
          const all = propsRef.current.objects;
          actorAirHopMap.clear();
          rigMap.forEach((entry, id) => {
            if (entry.meta.assetId === 'hot_air_balloon' || entry.meta.assetId === 'ring_gate') return;
            const gy = sampleWorldGround(t, all, entry.rig.root.position.x, entry.rig.root.position.z);
            if (entry.meta.interaction === 'aircraft' && !entry.meta.isParked && entry.rig.root.position.y > gy + 0.5) return;
            const isBoatOnWater =
              entry.meta.assetId === 'kapal_laut' &&
              waterMesh.visible &&
              gy < activeBiomeWaterBaseY;
            const targetY = isBoatOnWater ? activeBiomeWaterBaseY - 0.12 : gy;
            entry.rig.root.position.y = targetY;
            entry.shadowDisc.position.set(entry.rig.root.position.x, (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : gy) + 0.04, entry.rig.root.position.z);
            entry.shadowDisc.scale.setScalar(entry.meta.scale);
            const ds = dynMap.get(id);
            if (ds) ds.position.y = targetY;
          });
        },
        resetDestructibles: () => {
          brokenSet.clear();
          brokenAtMap.clear();
          smashFlyMap.forEach((info, oid) => {
            const e = rigMap.get(oid);
            if (e) {
              e.rig.root.position.set(info.homeX, info.homeY, info.homeZ);
              e.rig.root.rotation.set(0, info.homeRotY, 0);
              e.rig.root.scale.setScalar(info.homeScale);
              e.rig.bodyGroup.rotation.set(0, 0, 0);
              e.rig.root.visible = e.meta.visible;
              e.shadowDisc.position.set(info.homeX, info.homeY + 0.04, info.homeZ);
              e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
            }
          });
          smashFlyMap.clear();
          brokenHomeMap.forEach((home, oid) => {
            const e = rigMap.get(oid);
            if (e) {
              e.rig.root.position.set(home.x, home.y, home.z);
              e.rig.root.rotation.set(0, home.rotY, 0);
              e.rig.root.scale.setScalar(home.scale);
              e.rig.bodyGroup.rotation.set(0, 0, 0);
              e.shadowDisc.position.set(home.x, home.y + 0.04, home.z);
            }
          });
          brokenHomeMap.clear();
          treeToppleMap.forEach((info, oid) => {
            const e = rigMap.get(oid);
            if (e) {
              e.rig.root.rotation.set(0, e.meta.rotationY, 0);
              e.rig.root.scale.setScalar(info.homeScale);
              e.rig.bodyGroup.rotation.set(0, 0, 0);
            }
          });
          treeToppleMap.clear();
          dominoFallMap.forEach((_, oid) => {
            const e = rigMap.get(oid);
            if (e) e.rig.bodyGroup.rotation.set(0, 0, 0);
          });
          dominoFallMap.clear();
          wobbleBridgeMap.clear();
          swingGateMap.clear();
          trampolineBounceMap.clear();
          actorAirHopMap.clear();
          fireStateMap.clear();
          damageMap.clear();
          vehicleDirtMap.clear();
          lastPaintedDirtMap.clear();
          carWashStateMap.clear();
          activeWashBayIds.clear();
          vehiclePairCrashCooldown.clear();
          battleAgentMap.clear();
          shockwaveTimer = 0;
          shockwaveMesh.visible = false;
          realisticVfx.clear();
          weaponFx.clear();
          manualWaterJetUntil = 0;
          slowMoState = { remainingSec: 0, durationSec: 1.25, timeScale: 1, targetPos: null };
          lastCrashSpot = null;
          scorchPool.forEach((s) => { s.life = 0; s.mesh.visible = false; });
          skidPool.forEach((s) => { s.life = 0; s.mesh.visible = false; });
          debrisPool.forEach((d) => { d.life = 0; d.mesh.visible = false; });
          // Restore perimeter trees, neon billboards, studio props, and cratered terrain
          for (const bt of borderTrees) {
            if (bt.hitAt !== null) {
              bt.hitAt = null;
              bt.regrowBurstDone = false;
              applyBorderTreeInstance(bt, 0);
            }
          }
          if (borderTreeDirty) {
            borderTrunks.instanceMatrix.needsUpdate = true;
            borderCrowns.instanceMatrix.needsUpdate = true;
            borderTreeDirty = false;
          }
          worldBillboardSmash.clear();
          studioPropSmash.clear();
          resetAdBillboardPoses();
          neonPlanks.domainPlank.visible = true;
          neonPlanks.ctaPlank.visible = true;
          const resetCur = propsRef.current;
          const resetEffWater =
            resetCur.terrain.customMapWaterLevel !== undefined
              ? resetCur.terrain.customMapWaterLevel
              : getPreset(resetCur.terrain.presetId).waterLevel;
          neonPlanks.updatePlacement(resetCur.terrain.size, (px, pz) => {
            const gy = sampleTerrainHeight(resetCur.terrain, px, pz);
            return resetEffWater !== null ? Math.max(resetEffWater + 0.4, gy) : gy;
          });
          if (terrainBaseHeights.length === resetCur.terrain.heights.length) {
            for (let i = 0; i < terrainBaseHeights.length; i++) {
              resetCur.terrain.heights[i] = terrainBaseHeights[i];
              resetCur.terrain.paint[i] = terrainBasePaint[i];
            }
            syncTerrain(resetCur.terrain);
          }
          rigMap.forEach((e) => {
            e.rig.root.visible = e.meta.visible;
            e.rig.bodyGroup.scale.set(1, 1, 1);
            e.rig.bodyGroup.rotation.set(0, 0, 0);
            updateRigColor(e.rig, e.meta.color);
            e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
          });
          propsRef.current.onToast('Semua objek hancur, pohon batasan, plang, dan kawah tanah dipulihkan.');
        },
        resetRunVehicles: () => {
          runDistMap.clear();
          trafficAgentMap.clear();
          fireStateMap.clear();
          damageMap.clear();
          vehicleDirtMap.clear();
          lastPaintedDirtMap.clear();
          carWashStateMap.clear();
          activeWashBayIds.clear();
          rigMap.forEach((e, id) => {
            e.rig.bodyGroup.scale.set(1, 1, 1);
            e.rig.bodyGroup.rotation.set(0, 0, 0);
            updateRigColor(e.rig, e.meta.color);
            if (e.meta.waypoints.length > 0) {
              const first = e.meta.waypoints[0];
              const gy = sampleTerrainHeight(propsRef.current.terrain, first.x, first.z);
              const s = dynMap.get(id);
              if (s) {
                s.position = { x: first.x, y: gy, z: first.z };
                s.speed = 0;
              }
              e.rig.root.position.set(first.x, gy, first.z);
            }
          });
          propsRef.current.onToast('Kendaraan RUN disusun ulang ke titik awal.');
        },
        repairActiveVehicle: () => {
          const targetId = activeControlId ?? propsRef.current.selectedId;
          if (!targetId) return;
          const entry = rigMap.get(targetId);
          if (!entry) return;
          damageMap.delete(targetId);
          fireStateMap.delete(targetId);
          vehicleDirtMap.delete(targetId);
          lastPaintedDirtMap.delete(targetId);
          carWashStateMap.delete(targetId);
          entry.rig.bodyGroup.scale.set(1, 1, 1);
          entry.rig.bodyGroup.rotation.set(0, 0, 0);
          updateRigColor(entry.rig, entry.meta.color);
          const bag = battleAgentMap.get(targetId);
          if (bag && bag.respawnAt === null) {
            bag.hp = 1.0;
          }
          realisticVfx.emitMist(entry.rig.root.position, '#bae6fd', 6, 1.15);
          propsRef.current.audioEngine.playPop();
          propsRef.current.onToast(`${entry.meta.name} diperbaiki 100%!`);
        },
        fireActiveWeapon: () => {
          const curP = propsRef.current;
          if (curP.mode !== 'play') return;
          const targetId = activeControlId ?? curP.selectedId;
          if (!targetId) return;
          const entry = rigMap.get(targetId);
          if (!entry) return;
          const battleSniperOn = Boolean(
            curP.battleSettings?.active &&
              (curP.battleSettings.sniperMode || curP.battleSettings.cameraPreset === 'sniper'),
          );
          const baseSpec = getWeaponForObject(entry.meta);
          const spec = battleSniperOn
            ? {
                ...SNIPER_WEAPON,
                assetId: entry.meta.assetId,
                vehicleName: entry.meta.name,
                muzzleOffsetY: baseSpec.muzzleOffsetY,
                muzzleOffsetForward: baseSpec.muzzleOffsetForward,
              }
            : baseSpec;
          const lastFired = weaponCooldownMap.get(targetId) ?? -99;
          if (!canFireWeapon(lastFired, clockElapsed, spec)) return;
          weaponCooldownMap.set(targetId, clockElapsed);
          if (curP.battleSettings?.active && targetId === (activeControlId ?? curP.selectedId)) {
            battleHeroLastShotAt = clockElapsed;
          }

          const dyn = dynMap.get(targetId);
          const origin = {
            x: entry.rig.root.position.x,
            y: entry.rig.root.position.y,
            z: entry.rig.root.position.z,
          };
          const yaw = entry.rig.root.rotation.y;
          const pitch = dyn?.pitch ?? 0;

          if (battleSniperOn) {
            const camDir = new THREE.Vector3();
            camera.getWorldDirection(camDir);
            const camPos = camera.position.clone();
            let hitId: string | null = null;
            let hitEntry: { rig: ModelRig; meta: SceneObject } | undefined;

            if (battleLockedTargetId && battleLockedTargetId !== targetId) {
              const locked = rigMap.get(battleLockedTargetId);
              if (locked && locked.meta.visible) {
                const lBag = isBattleCombatant(locked.meta) ? battleAgentMap.get(battleLockedTargetId) : undefined;
                const lFs = !isBattleCombatant(locked.meta) ? fireStateMap.get(battleLockedTargetId) : undefined;
                const alive = isBattleCombatant(locked.meta)
                  ? !lBag || lBag.respawnAt === null
                  : lFs?.stage !== 'exploded';
                if (alive) {
                  hitId = battleLockedTargetId;
                  hitEntry = locked;
                }
              }
            }

            if (!hitEntry) {
              let bestScore = Infinity;
              rigMap.forEach((cand, cid) => {
                if (cid === targetId || !cand.meta.visible) return;
                const isComb = isBattleCombatant(cand.meta);
                const isVeh = cand.meta.interaction === 'vehicle' || cand.meta.interaction === 'aircraft';
                if (!isComb && !isVeh) return;
                const cBag = isComb ? battleAgentMap.get(cid) : undefined;
                const cFs = isVeh ? fireStateMap.get(cid) : undefined;
                const alive = isComb ? !cBag || cBag.respawnAt === null : cFs?.stage !== 'exploded';
                if (!alive) return;
                const aimY = isMonsterAsset(cand.meta) ? 2.5 : 1.35;
                const toT = new THREE.Vector3(
                  cand.rig.root.position.x - camPos.x,
                  cand.rig.root.position.y + aimY - camPos.y,
                  cand.rig.root.position.z - camPos.z,
                );
                const dist = toT.length();
                if (dist < 1 || dist > 260) return;
                const align = toT.divideScalar(dist).dot(camDir);
                if (align > 0.94 && (1 - align) * 200 + dist * 0.08 < bestScore) {
                  bestScore = (1 - align) * 200 + dist * 0.08;
                  hitId = cid;
                  hitEntry = cand;
                }
              });
            }

            const rightVec = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
            const inScopeCam = curP.battleSettings?.cameraPreset === 'sniper';
            const muzzleVec = new THREE.Vector3(
              origin.x + Math.cos(yaw) * 0.72 - Math.sin(yaw) * spec.muzzleOffsetForward,
              origin.y + spec.muzzleOffsetY,
              origin.z - Math.sin(yaw) * 0.72 - Math.cos(yaw) * spec.muzzleOffsetForward,
            );
            const endPt = hitEntry
              ? (() => {
                  const pt = computeSniperAimPoint(hitEntry.rig.root.position, isMonsterAsset(hitEntry.meta));
                  return new THREE.Vector3(pt.x, pt.y, pt.z);
                })()
              : camPos.clone().addScaledVector(camDir, 240);

            if (hitEntry) {
              const dx = endPt.x - origin.x;
              const dz = endPt.z - origin.z;
              entry.rig.root.rotation.y = Math.atan2(-dx, -dz);
            }
            const beamStart = inScopeCam
              ? camPos
                  .clone()
                  .addScaledVector(
                    endPt.clone().sub(camPos).normalize(),
                    Math.min(4.2, endPt.distanceTo(camPos) * 0.2),
                  )
                  .add(new THREE.Vector3(0, -0.06, 0))
              : muzzleVec;
            const sniperProf = getWeaponFireProfile('sniper_rail');
            curP.audioEngine.playWeaponFire('sniper_rail', { priority: true, distanceScale: 1 });
            weaponFx.showLaser(beamStart, endPt, sniperProf.flameColor, 0.28, inScopeCam);
            weaponFx.spawnWave(endPt, 6.8, 0.34, sniperProf.waveColor);
            realisticVfx.emitFlame(beamStart, sniperProf.muzzleFlameIntensity * 0.72, sniperProf.muzzleFlameSpread, sniperProf.flameColor);
            realisticVfx.emitSparks(endPt, sniperProf.impactSparkCount, 1.55, sniperProf.emberColor);
            realisticVfx.emitFireExplosion(endPt, sniperProf.impactFlameScale * 0.85, 16, sniperProf.flameColor);
            cameraShake = Math.max(cameraShake, 0.16);

            if (hitEntry && hitId) {
              const dmgMult = curP.battleSettings?.active ? BATTLE_HERO_DAMAGE_MULT : 1;
              if (isBattleCombatant(hitEntry.meta)) {
                const bag = battleAgentMap.get(hitId);
                if (bag && bag.respawnAt === null) {
                  const baseHpScale = isMonsterAsset(hitEntry.meta)
                    ? BATTLE_MONSTER_MAX_HP_SCALE
                    : isGankMotorAsset(hitEntry.meta)
                      ? BATTLE_GANK_MAX_HP_SCALE
                      : 1;
                  const hpScale = baseHpScale === 1 ? undefined : baseHpScale;
                  const res = applyBattleDamage(
                    bag.hp,
                    false,
                    spec.damage * dmgMult,
                    clockElapsed,
                    BATTLE_RIVAL_RESPAWN_SEC,
                    false,
                    hpScale,
                  );
                  bag.hp = res.nextHp;
                  bag.respawnAt = res.respawnAt;
                  if (res.justKo) {
                    realisticVfx.emitExplosionPlume(endPt);
                    curP.audioEngine.playExplosion(0.62, { priority: true, distanceScale: 1 });
                    curP.onHeroHitMarker?.('kill');
                    if (isMonsterAsset(hitEntry.meta)) battleStats.monsterKos += 1;
                    else if (isGankMotorAsset(hitEntry.meta)) battleStats.gankKos += 1;
                    else battleStats.heroKos += 1;
                  } else {
                    curP.onHeroHitMarker?.('hit');
                  }
                }
              } else if (hitEntry.meta.interaction === 'vehicle' || hitEntry.meta.interaction === 'aircraft') {
                const prevStage = fireStateMap.get(hitId)?.stage;
                const { next, justExploded } = applyDamageTick(
                  fireStateMap.get(hitId),
                  Math.max(0.25, spec.damage * dmgMult),
                  clockElapsed,
                );
                fireStateMap.set(hitId, next);
                damageMap.set(hitId, next.damage);
                if (justExploded) {
                  realisticVfx.emitExplosionPlume(endPt);
                  updateRigColor(hitEntry.rig, '#2b2d30');
                  curP.audioEngine.playExplosion(0.85, { priority: true, distanceScale: 1 });
                }
                if (prevStage !== 'exploded' && next.stage === 'exploded') {
                  battleStats.carKos += 1;
                }
              }
              realisticVfx.emitSmoke(endPt, '#3f3f46', 4, 1.1, 0.55);
            }
            return;
          }

          const manualFireProf = getWeaponFireProfile(spec.weaponId);
          curP.audioEngine.playWeaponFire(spec.weaponId, { priority: true, distanceScale: 1 });
          if (isHeroCharacter(entry.meta)) {
            robloxRecoilUntilMap.set(targetId, clockElapsed + 0.28);
            const fX = -Math.sin(yaw);
            const fZ = -Math.cos(yaw);
            const rX = Math.cos(yaw);
            const rZ = -Math.sin(yaw);
            const frontPos = new THREE.Vector3(
              origin.x + rX * 0.78 + fX * 2.1,
              origin.y + 2.12,
              origin.z + rZ * 0.78 + fZ * 2.1,
            );
            realisticVfx.emitFlame(frontPos, manualFireProf.muzzleFlameIntensity, manualFireProf.muzzleFlameSpread, manualFireProf.flameColor);
            realisticVfx.emitSparks(frontPos, manualFireProf.muzzleSparkCount, 1.05, manualFireProf.emberColor);
            if (spec.weaponId === 'bazoka_blok' || spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket' || spec.weaponId === 'raptor_baja_rocket') {
              const backPos = new THREE.Vector3(
                origin.x + rX * 0.78 - fX * 1.45,
                origin.y + 2.08,
                origin.z + rZ * 0.78 - fZ * 1.45,
              );
              realisticVfx.emitSmoke(frontPos, '#e2e8f0', 4, 1.1, 0.52);
              realisticVfx.emitFlame(backPos, 1.15, 0.62, manualFireProf.flameColor);
              realisticVfx.emitSmoke(backPos, '#94a3b8', 6, 1.35, 0.62);
              if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.34);
            }
          }

          // Collect enemy/other vehicle candidates in range
          const otherVehCandidates: { id: string; pos: { x: number; y: number; z: number } }[] = [];
          rigMap.forEach((o, oid) => {
            if (oid === targetId) return;
            if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft' || o.meta.interaction === 'character') {
              otherVehCandidates.push({ id: oid, pos: o.rig.root.position });
            }
          });

          const spawnC = computeWeaponSpawn(origin, yaw, pitch, spec, 0);
          const muzzleVec = new THREE.Vector3(spawnC.pos.x, spawnC.pos.y, spawnC.pos.z);

          if (spec.mode === 'water_stream') {
            manualWaterJetUntil = clockElapsed + 0.55;
            manualWaterJetOrigin.copy(muzzleVec);
            manualWaterJetTarget.set(
              muzzleVec.x + spawnC.dir.x * 18,
              Math.max(0.6, muzzleVec.y - 1.8 + spawnC.dir.y * 18),
              muzzleVec.z + spawnC.dir.z * 18,
            );
            realisticVfx.emitFlame(muzzleVec, manualFireProf.muzzleFlameIntensity, manualFireProf.muzzleFlameSpread, manualFireProf.flameColor);
            realisticVfx.emitSparks(muzzleVec, manualFireProf.muzzleSparkCount, 1.0, manualFireProf.emberColor);
            realisticVfx.emitMist(manualWaterJetTarget, '#e0f2fe', 5, 1.35);
            realisticVfx.emitFlame(manualWaterJetTarget, 0.55, 0.65, manualFireProf.flameColor);
            rigMap.forEach((o, oid) => {
              if (oid === targetId) return;
              const d = o.rig.root.position.distanceTo(manualWaterJetTarget);
              if (d < 9.5) {
                if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
                  const prevDmg = damageMap.get(oid) ?? 0;
                  if (prevDmg > 0) {
                    const nextDmg = Math.max(0, prevDmg - 0.35);
                    damageMap.set(oid, nextDmg);
                    const fs = fireStateMap.get(oid);
                    if (fs) {
                      fs.damage = nextDmg;
                      if (nextDmg < 0.28) fs.stage = 'intact';
                      else if (nextDmg < 0.56) fs.stage = 'smoking';
                    }
                    if (nextDmg === 0) {
                      fireStateMap.delete(oid);
                      damageMap.delete(oid);
                      o.rig.bodyGroup.scale.set(1, 1, 1);
                      o.rig.bodyGroup.rotation.set(0, 0, 0);
                      updateRigColor(o.rig, o.meta.color);
                      realisticVfx.emitSmoke(o.rig.root.position, '#f1f5f9', 6, 1.35, 0.55);
                      curP.onPlaygroundEvent?.('water', `API ${o.meta.name} DIPADAMKAN!`, '#38bdf8');
                    }
                  }
                  const od = dynMap.get(oid);
                  if (od) od.speed *= 0.4;
                }
              }
            });
            return;
          }

          if (spec.mode === 'melee_slash') {
            const prevLeap = ninjaLeapMap.get(targetId);
            const comboStep = nextNinjaComboStep(prevLeap?.comboStep ?? -1);
            const flip = comboStep === 1;
            let fX = -Math.sin(yaw);
            let fZ = -Math.cos(yaw);
            let slashYaw = yaw;
            let lockTargetId: string | null = null;
            let lockDist = 11.5;

            // Auto-aim leap toward closest visible enemy/vehicle/destructible ahead within 24m
            let bestTargetScore = Infinity;
            rigMap.forEach((cand, cid) => {
              if (cid === targetId || !cand.rig.root.visible || brokenSet.has(cid)) return;
              if (
                cand.meta.interaction !== 'character' &&
                cand.meta.interaction !== 'vehicle' &&
                cand.meta.interaction !== 'aircraft' &&
                cand.meta.interaction !== 'destructible'
              ) {
                return;
              }
              const dx = cand.rig.root.position.x - entry.rig.root.position.x;
              const dz = cand.rig.root.position.z - entry.rig.root.position.z;
              const d = Math.hypot(dx, dz);
              if (d < 1.2 || d > 24) return;
              const dot = (dx / d) * fX + (dz / d) * fZ;
              if (dot < 0.15) return;
              const score = d * (1.25 - dot * 0.45);
              if (score < bestTargetScore) {
                bestTargetScore = score;
                lockTargetId = cid;
                lockDist = d;
                fX = dx / d;
                fZ = dz / d;
                slashYaw = Math.atan2(-fX, -fZ);
                entry.rig.root.rotation.y = slashYaw;
                const odSelf = dynMap.get(targetId);
                if (odSelf) odSelf.rotationY = slashYaw;
              }
            });

            const duration = comboStep === 2 ? 0.68 : comboStep === 1 ? 0.6 : 0.56;
            const peak =
              comboStep === 2
                ? NINJA_FINISHER_HEIGHT
                : Math.min(5.2, Math.max(NINJA_CLOSE_JUMP_HEIGHT, lockDist * 0.28));
            const dashSpeed = lockTargetId ? Math.max(15, Math.min(34, (lockDist - 1.2) / 0.42)) : 16.5;

            ninjaSlashMap.set(targetId, { startedAt: clockElapsed, duration: 0.34, flip });
            ninjaLeapMap.set(targetId, {
              startedAt: clockElapsed,
              duration,
              lastLeapAt: clockElapsed,
              peak,
              dirX: fX,
              dirZ: fZ,
              comboStep,
              impactDone: false,
              landingDone: false,
              targetId: lockTargetId,
              dashSpeed,
            });
            // Instant crisp launch glint + wind ring so input feels ultra-responsive
            const launchPos = entry.rig.root.position.clone();
            weaponFx.spawnSlashArc(launchPos, slashYaw, 3.8, manualFireProf.flameColor, 0.28, flip, comboStep === 2 ? 0.5 : 0.2);
            realisticVfx.emitFlame(
              new THREE.Vector3(launchPos.x + fX * 1.3, launchPos.y + 1.3, launchPos.z + fZ * 1.3),
              manualFireProf.muzzleFlameIntensity,
              manualFireProf.muzzleFlameSpread,
              manualFireProf.flameColor,
            );
            realisticVfx.emitMist(launchPos, '#fb923c', 5, 1.05);
            realisticVfx.emitSparks(
              new THREE.Vector3(launchPos.x + fX * 1.4, launchPos.y + 1.35, launchPos.z + fZ * 1.4),
              manualFireProf.muzzleSparkCount,
              1.05,
              manualFireProf.emberColor,
            );
            return;
          }

          if (spec.mode === 'radial_wave') {
            const center = new THREE.Vector3(origin.x, origin.y, origin.z);
            weaponFx.spawnWave(center, spec.blastRadius, spec.ttlSec, manualFireProf.waveColor);
            realisticVfx.emitFlame(center, manualFireProf.muzzleFlameIntensity, manualFireProf.muzzleFlameSpread, manualFireProf.flameColor);
            realisticVfx.emitSparks(center, manualFireProf.muzzleSparkCount, 1.35, manualFireProf.emberColor);
            if (spec.effectKind === 'heal') {
              // Heal self + nearby vehicles!
              damageMap.delete(targetId);
              fireStateMap.delete(targetId);
              entry.rig.bodyGroup.scale.set(1, 1, 1);
              entry.rig.bodyGroup.rotation.set(0, 0, 0);
              updateRigColor(entry.rig, entry.meta.color);
              realisticVfx.emitMist(center, '#6ee7b7', 10, 1.45);
              rigMap.forEach((o, oid) => {
                if (o.meta.interaction !== 'vehicle' && o.meta.interaction !== 'aircraft') return;
                if (o.rig.root.position.distanceTo(center) <= spec.blastRadius) {
                  damageMap.delete(oid);
                  fireStateMap.delete(oid);
                  o.rig.bodyGroup.scale.set(1, 1, 1);
                  o.rig.bodyGroup.rotation.set(0, 0, 0);
                  updateRigColor(o.rig, o.meta.color);
                  realisticVfx.emitMist(o.rig.root.position, '#6ee7b7', 6, 1.2);
                }
              });
              curP.onPlaygroundEvent?.('heal', `${spec.weaponName} AKTIF!`, manualFireProf.waveColor);
              return;
            }
            realisticVfx.emitSmoke(center, manualFireProf.smokeColor, 8, 1.7, 0.65);
            if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.36);
            rigMap.forEach((o, oid) => {
              if (oid === targetId) return;
              const d = o.rig.root.position.distanceTo(center);
              if (d <= spec.blastRadius) {
                const dx = o.rig.root.position.x - origin.x;
                const dz = o.rig.root.position.z - origin.z;
                const len = Math.hypot(dx, dz) || 1;
                if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
                  const od = dynMap.get(oid);
                  if (od) {
                    od.position.x += (dx / len) * Math.min(4.5, spec.knockback * 0.16);
                    od.position.z += (dz / len) * Math.min(4.5, spec.knockback * 0.16);
                    od.speed = spec.effectKind === 'electric' ? 0 : -spec.knockback * 0.5;
                    o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
                  }
                  trafficAgentMap.delete(oid);
                  const curD = damageMap.get(oid) ?? 0;
                  const nextD = Math.min(1, curD + Math.max(0.05, spec.damage));
                  damageMap.set(oid, nextD);
                  if (spec.effectKind === 'fire' && nextD >= 0.55) {
                    const { next } = applyDamageTick(fireStateMap.get(oid), spec.damage, clockElapsed);
                    fireStateMap.set(oid, next);
                  }
                } else if (o.meta.interaction === 'destructible' || o.meta.assetId === 'crate' || o.meta.assetId === 'barrier') {
                  o.rig.root.position.x += (dx / len) * 2.2;
                  o.rig.root.position.z += (dz / len) * 2.2;
                } else if (o.meta.interaction === 'character' && o.meta.assetId === 'roblox_avatar') {
                  const bag = battleAgentMap.get(oid);
                  if (bag && bag.respawnAt === null && spec.damage > 0) {
                    const dmgRes = applyBattleDamage(
                      bag.hp,
                      false,
                      spec.damage,
                      clockElapsed,
                      o.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      Boolean(o.meta.isMainVehicle),
                    );
                    bag.hp = dmgRes.nextHp;
                    bag.respawnAt = dmgRes.respawnAt;
                    if (dmgRes.justKo) {
                      realisticVfx.emitExplosionPlume(o.rig.root.position);
                      curP.audioEngine.playExplosion(0.55);
                      if (o.meta.isMainVehicle) battleStats.deaths += 1;
                      else if (entry.meta.isMainVehicle) {
                        battleStats.heroKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      }
                    }
                  }
                }
              }
            });
            if (!curP.battleSettings?.active) {
              curP.onPlaygroundEvent?.('weapon', `${spec.weaponName.toUpperCase()}!`, spec.color);
            }
            return;
          }

          if (spec.mode === 'beam') {
            const hit = findWeaponTargetInCone(spawnC.pos, spawnC.dir, otherVehCandidates, 48, 0.85);
            const endPt = hit
              ? new THREE.Vector3(hit.pos.x, hit.pos.y + 1.1, hit.pos.z)
              : new THREE.Vector3(
                  spawnC.pos.x + spawnC.dir.x * 42,
                  Math.max(0.4, spawnC.pos.y + spawnC.dir.y * 42),
                  spawnC.pos.z + spawnC.dir.z * 42,
                );
            weaponFx.showLaser(muzzleVec, endPt, manualFireProf.flameColor, 0.32);
            weaponFx.spawnWave(endPt, 6.8, 0.38, manualFireProf.waveColor);
            realisticVfx.emitFlame(muzzleVec, manualFireProf.muzzleFlameIntensity, manualFireProf.muzzleFlameSpread, manualFireProf.flameColor);
            realisticVfx.emitFireExplosion(endPt, manualFireProf.impactFlameScale, manualFireProf.impactSparkCount, manualFireProf.flameColor);
            // Emit fiery sparks along the scorching beam path
            for (let bStep = 1; bStep <= 3; bStep++) {
              const midB = muzzleVec.clone().lerp(endPt, bStep / 4);
              realisticVfx.emitFlame(midB, 0.65, 0.35, manualFireProf.flameColor);
            }
            if (hit) {
              const target = rigMap.get(hit.id);
              if (target) {
                if (target.meta.interaction === 'character' && target.meta.assetId === 'roblox_avatar') {
                  const bag = battleAgentMap.get(hit.id);
                  if (bag && bag.respawnAt === null) {
                    const dmgRes = applyBattleDamage(
                      bag.hp,
                      false,
                      spec.damage,
                      clockElapsed,
                      target.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      Boolean(target.meta.isMainVehicle),
                    );
                    bag.hp = dmgRes.nextHp;
                    bag.respawnAt = dmgRes.respawnAt;
                    if (dmgRes.justKo) {
                      realisticVfx.emitExplosionPlume(endPt);
                      if (target.meta.isMainVehicle) battleStats.deaths += 1;
                      else if (entry.meta.isMainVehicle) {
                        battleStats.heroKos += 1;
                        battleStats.lastEvent = `KO ${target.meta.name}!`;
                      }
                    }
                  }
                } else {
                  const od = dynMap.get(hit.id);
                  if (od) od.speed *= -0.3;
                  const nextD = Math.min(1, (damageMap.get(hit.id) ?? 0) + spec.damage);
                  damageMap.set(hit.id, nextD);
                  if (nextD >= 0.55) {
                    const { next } = applyDamageTick(fireStateMap.get(hit.id), spec.damage, clockElapsed);
                    fireStateMap.set(hit.id, next);
                  }
                }
                realisticVfx.emitSmoke(endPt, '#3f3f46', 4, 1.1, 0.6);
              }
            }
            return;
          }

          // Projectile / Dual Projectile / Homing Missile
          const homingTarget =
            spec.mode === 'homing'
              ? findWeaponTargetInCone(spawnC.pos, spawnC.dir, otherVehCandidates, 72, 0.35)
              : null;
          const offsets = spec.mode === 'dual_projectile' ? [-0.95, 0.95] : [0];
          for (const side of offsets) {
            const sp = computeWeaponSpawn(origin, yaw, pitch, spec, side);
            const mPos = new THREE.Vector3(sp.pos.x, sp.pos.y, sp.pos.z);
            const mVel = new THREE.Vector3(sp.vel.x, sp.vel.y, sp.vel.z);
            weaponFx.spawnProjectile(mPos, mVel, spec, targetId, homingTarget?.id ?? null);
            realisticVfx.emitFlame(mPos, manualFireProf.muzzleFlameIntensity, manualFireProf.muzzleFlameSpread, manualFireProf.flameColor);
            realisticVfx.emitSparks(mPos, manualFireProf.muzzleSparkCount, 0.95, manualFireProf.emberColor);
            realisticVfx.emitSmoke(mPos, manualFireProf.smokeColor, manualFireProf.isFireball ? 2 : 1, 0.65, 0.42);
          }
          if (spec.weaponId === 'lava_breath') {
            monsterSlamUntilMap.set(targetId, clockElapsed + 0.62);
            weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 10.5, 0.48, '#ff4500');
            if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.32);
          } else if (spec.weaponId === 'citizen_blaster') {
            weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 6.8, 0.36, '#ff7700');
            if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.18);
          } else if (manualFireProf.isFireball) {
            weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 4.6, 0.32, manualFireProf.waveColor);
            if (entry.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.16);
          } else if (entry.meta.isMainVehicle) {
            cameraShake = Math.max(cameraShake, spec.damage > 0.35 ? 0.16 : 0.06);
          }
        },
        switchActiveVehicle: (targetId: string) => {
          const entry = rigMap.get(targetId);
          if (!entry) return;
          activeControlId = targetId;
          propsRef.current.onFocusedObjectChange?.(entry.meta);
          propsRef.current.onToast(`Mengemudikan: ${entry.meta.name}`);
        },
        enterOrExitVehicle: () => {
          const active = activeControlId ? rigMap.get(activeControlId) : null;
          if (!active) return;

          if (active.meta.interaction === 'character') {
            // Look for nearest vehicle/aircraft within 7m
            let bestId: string | null = null;
            let bestDist = 7.5;
            rigMap.forEach((cand, id) => {
              if (cand.meta.interaction === 'vehicle' || cand.meta.interaction === 'aircraft') {
                const dist = cand.rig.root.position.distanceTo(active.rig.root.position);
                if (dist < bestDist) {
                  bestDist = dist;
                  bestId = id;
                }
              }
            });
            if (bestId) {
              const vehEntry = rigMap.get(bestId);
              driverCharacterId = active.meta.id;
              boardedVehicleId = bestId;
              active.rig.root.visible = false;
              active.shadowDisc.visible = false;
              activeControlId = bestId;
              if (propsRef.current.battleSettings?.active) {
                const existingBag = battleAgentMap.get(bestId);
                if (!existingBag) {
                  battleAgentMap.set(bestId, {
                    targetId: null,
                    patrolX: vehEntry?.rig.root.position.x ?? 0,
                    patrolZ: vehEntry?.rig.root.position.z ?? 0,
                    strafeDir: 1,
                    retargetAt: clockElapsed,
                    lastShotAt: clockElapsed - 2,
                    strafeSwitchAt: clockElapsed + 2,
                    hp: 1.0,
                    respawnAt: null,
                  });
                } else if (existingBag.respawnAt !== null) {
                  existingBag.hp = 1.0;
                  existingBag.respawnAt = null;
                }
              }
              if (vehEntry) propsRef.current.onFocusedObjectChange?.(vehEntry.meta);
              propsRef.current.onToast(`Entered ${vehEntry?.meta.name ?? 'vehicle'}`);
            } else {
              propsRef.current.onToast('Move closer to a vehicle (< 7.5m) to enter.');
            }
          } else {
            // Exit vehicle back to driver character (making character the primary object again)
            let charEntry = driverCharacterId ? rigMap.get(driverCharacterId) : undefined;
            if (!charEntry) {
              for (const v of rigMap.values()) {
                if (v.meta.interaction === 'character') { charEntry = v; break; }
              }
            }
            if (charEntry) {
              const p = active.rig.root.position;
              const sideX = Math.cos(active.rig.root.rotation.y) * 2.8;
              const sideZ = -Math.sin(active.rig.root.rotation.y) * 2.8;
              const ex = p.x + sideX;
              const ez = p.z + sideZ;
              const ey = sampleTerrainHeight(propsRef.current.terrain, ex, ez);
              charEntry.rig.root.position.set(ex, ey, ez);
              charEntry.rig.root.visible = true;
              charEntry.shadowDisc.visible = true;
              const ds = dynMap.get(charEntry.meta.id);
              if (ds) ds.position = { x: ex, y: ey, z: ez };
              activeControlId = charEntry.meta.id;
              driverCharacterId = null;
              boardedVehicleId = null;
              propsRef.current.onFocusedObjectChange?.(charEntry.meta);
              propsRef.current.onToast(`Exited ${active.meta.name}`);
            } else {
              propsRef.current.onToast('Add a character in the KARAKTER tab to exit vehicles.');
            }
          }
        },
        toggleTrailerHitch: () => {
          const active = activeControlId ? rigMap.get(activeControlId) : null;
          if (!active || active.meta.interaction !== 'vehicle') return;
          // Check if a trailer is currently hitched to this vehicle
          let hitchedEntry: { meta: SceneObject } | null = null;
          rigMap.forEach((v) => {
            if (v.meta.interaction === 'trailer' && v.meta.hitchedToId === active.meta.id) {
              hitchedEntry = v;
            }
          });
          if (hitchedEntry) {
            (hitchedEntry as { meta: SceneObject }).meta.hitchedToId = null;
            propsRef.current.onToast('Trailer dilepas.');
            return;
          }
          // Find nearest unhitched trailer within 8.5m
          let best: { meta: SceneObject } | null = null;
          let bestDist = 9.0;
          rigMap.forEach((v) => {
            if (v.meta.interaction === 'trailer' && !v.meta.hitchedToId) {
              const dist = v.rig.root.position.distanceTo(active.rig.root.position);
              if (dist < bestDist) {
                bestDist = dist;
                best = v;
              }
            }
          });
          if (best) {
            (best as { meta: SceneObject }).meta.hitchedToId = active.meta.id;
            propsRef.current.onToast(`Trailer tersambung ke ${active.meta.name}`);
          } else {
            propsRef.current.onToast('Tidak ada trailer di dekat kendaraan.');
          }
        },
        startVideoRecording: (aspect, resolution = '1080p', customName, preferredFormat = 'mp4') => {
          if (typeof MediaRecorder === 'undefined') {
            propsRef.current.onToast('Browser tidak mendukung rekam video kanvas.');
            return false;
          }
          const sessionId = ++activeRecordSessionId;
          try {
            const maxDim = Math.max(1920, (renderer.capabilities as unknown as { maxTextureSize?: number }).maxTextureSize ?? 4096);
            const dims = getRecordDimensions(aspect, resolution, Math.min(maxDim, 4096));
            const localChunks: Blob[] = [];
            const localAspect = aspect;
            const localResolution = resolution;
            const localWidth = dims.width;
            const localHeight = dims.height;
            const localCustomName = customName;
            recordAspect = localAspect;

            // Composite onto an offscreen canvas with EXACT cover-crop (ZERO stretch/squish on 9:16!)
            // Keep main WebGL canvas & camera matched to the real viewport so live preview is NEVER distorted!
            const offCanvas = document.createElement('canvas');
            offCanvas.width = localWidth;
            offCanvas.height = localHeight;
            const offCtx = offCanvas.getContext('2d');
            if (!offCtx || !offCanvas.captureStream) {
              propsRef.current.onToast('Browser tidak mendukung rekam video kanvas.');
              return false;
            }
            recordCanvas = offCanvas;
            recordCtx = offCtx;

            // Initial blit frame before MediaRecorder starts
            renderer.render(scene, camera);
            const crop = computeCoverCrop(canvas.width, canvas.height, offCanvas.width, offCanvas.height);
            offCtx.drawImage(canvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, offCanvas.width, offCanvas.height);
            drawAllRecordOverlays(offCtx, offCanvas.width, offCanvas.height);

            // Unlock Web Audio, keep recording stream active, and mux fresh cloned audio tracks (screams, SFX, music) with video!
            propsRef.current.audioEngine.setRecordingActive(true);
            const videoStream = offCanvas.captureStream(30);
            const localVideoTracks = videoStream.getVideoTracks();
            const rawAudioTracks = propsRef.current.audioEngine.getRecordingAudioTracks(true);
            const sharedDestTracks = new Set(propsRef.current.audioEngine.getRecordingAudioTracks(false));
            const clonedAudioTracks = rawAudioTracks.filter((t) => !sharedDestTracks.has(t));
            const stopLocalSessionTracks = () => {
              localVideoTracks.forEach((t) => {
                try {
                  t.stop();
                } catch {
                  // ignore
                }
              });
              clonedAudioTracks.forEach((t) => {
                try {
                  t.stop();
                } catch {
                  // ignore
                }
              });
            };
            const stream = new MediaStream([
              ...localVideoTracks,
              ...rawAudioTracks,
            ]);
            const candidates = getRecordMimeCandidates(preferredFormat, rawAudioTracks.length > 0).filter((m) =>
              MediaRecorder.isTypeSupported(m),
            );
            const fallbackMime = pickRecordMimeType((m) => MediaRecorder.isTypeSupported(m));
            const tryList = candidates.length > 0 ? candidates : [fallbackMime];
            let chosenRecorder: MediaRecorder | null = null;
            let chosenMime = 'video/webm';
            for (const candidate of tryList) {
              try {
                const recorderOpts: MediaRecorderOptions = {
                  mimeType: candidate,
                  videoBitsPerSecond: dims.bitrate,
                };
                if (rawAudioTracks.length > 0) {
                  recorderOpts.audioBitsPerSecond = 128_000;
                }
                chosenRecorder = new MediaRecorder(stream, recorderOpts);
                chosenMime = candidate;
                break;
              } catch {
                // Try next codec candidate (e.g. if video-only avc1 rejects audio track)
              }
            }
            if (!chosenRecorder) {
              chosenRecorder = new MediaRecorder(stream, { videoBitsPerSecond: dims.bitrate });
              chosenMime = chosenRecorder.mimeType || 'video/webm';
            }
            const localRecorder = chosenRecorder;
            const localMimeType = chosenMime;
            const localFormat: RecordFormat = localMimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
            const localStartMs = Date.now();
            mediaRecorder = localRecorder;
            localRecorder.ondataavailable = (ev) => {
              if (ev.data.size > 0) localChunks.push(ev.data);
            };
            localRecorder.onstop = () => {
              const actualType = localMimeType.startsWith('video/mp4') ? 'video/mp4' : 'video/webm';
              const actualFmt: RecordFormat = actualType === 'video/mp4' ? 'mp4' : 'webm';
              const blob = new Blob(localChunks, { type: actualType });
              const url = URL.createObjectURL(blob);
              const durationSec = Math.max(1, Math.round((Date.now() - localStartMs) / 1000));
              const isLatestSession = sessionId === activeRecordSessionId;
              stopLocalSessionTracks();
              if (isLatestSession) {
                recordCanvas = null;
                recordCtx = null;
                if (!mediaRecorder || mediaRecorder === localRecorder) {
                  mediaRecorder = null;
                  propsRef.current.audioEngine.setRecordingActive(false);
                }
                if (recordPrevSize) {
                  renderer.setPixelRatio(recordPrevSize.pr);
                  renderer.setSize(recordPrevSize.w, recordPrevSize.h, false);
                  camera.aspect = recordPrevSize.w / recordPrevSize.h;
                  camera.updateProjectionMatrix();
                  recordPrevSize = null;
                }
              }
              propsRef.current.audioEngine.ensureRunning();
              propsRef.current.onVideoSaved({
                id: `clip_${Date.now().toString(36)}_${sessionId}`,
                name: localCustomName || `Rekaman ${localResolution.toUpperCase()} ${new Date().toLocaleTimeString('id-ID')}`,
                url,
                aspect: localAspect,
                resolution: localResolution,
                format: actualFmt,
                mimeType: localMimeType,
                width: localWidth,
                height: localHeight,
                durationSec,
                sizeBytes: blob.size,
                createdAt: new Date().toISOString(),
              });
            };
            // Re-arm opening hook blast slightly after recording begins so frame 0-1s captures the explosion!
            if (propsRef.current.battleSettings?.active && propsRef.current.battleSettings.openingHook !== false) {
              battleHookDone = false;
              battleHookTriggerAt = clockElapsed - battleStartElapsed + 0.25;
            }
            localRecorder.start(250);
            const resLabel = localResolution.toUpperCase();
            const fmtLabel = localFormat.toUpperCase();
            const fellBack = preferredFormat === 'mp4' && localFormat !== 'mp4';
            propsRef.current.onToast(
              fellBack
                ? `Browser belum mendukung MP4 langsung — rekam ${resLabel} (${localAspect}) sebagai WebM.`
                : dims.clamped || isSoftwareGl
                  ? `Rekam ${fmtLabel} ${resLabel} (${localAspect}) dimulai.`
                  : `Rekam ${fmtLabel} ${resLabel} (${localWidth}×${localHeight}) dimulai!`,
            );
            return true;
          } catch {
            if (sessionId === activeRecordSessionId) {
              propsRef.current.audioEngine.setRecordingActive(false);
              recordCanvas = null;
              recordCtx = null;
              if (recordPrevSize) {
                renderer.setPixelRatio(recordPrevSize.pr);
                renderer.setSize(recordPrevSize.w, recordPrevSize.h, false);
                camera.aspect = recordPrevSize.w / recordPrevSize.h;
                camera.updateProjectionMatrix();
                recordPrevSize = null;
              }
            }
            propsRef.current.onToast('Gagal memulai perekaman video.');
            return false;
          }
        },
        stopVideoRecording: () => {
          const rec = mediaRecorder;
          if (rec && rec.state !== 'inactive') {
            mediaRecorder = null;
            rec.stop();
          }
        },
        startLayerRecording: () => {
          layerFrames = [];
          layerStartElapsed = clockElapsed;
          isRecordingLayer = true;
          propsRef.current.onToast('Merekam gerakan kendaraan (Layer)...');
        },
        stopLayerRecording: () => {
          isRecordingLayer = false;
          if (layerFrames.length < 2 || !activeControlId) return null;
          const active = rigMap.get(activeControlId);
          if (!active) return null;
          const dur = layerFrames[layerFrames.length - 1].t;
          return {
            id: `layer_${Date.now().toString(36)}`,
            name: `${active.meta.name} (${dur.toFixed(1)}d)`,
            assetId: active.meta.assetId,
            color: active.meta.color,
            duration: dur,
            frames: layerFrames,
          };
        },
        getObjectsLiveSnapshot: () => {
          return Array.from(rigMap.values()).map((e) => ({
            ...e.meta,
            position: {
              x: Number(e.rig.root.position.x.toFixed(2)),
              y: Number(e.rig.root.position.y.toFixed(2)),
              z: Number(e.rig.root.position.z.toFixed(2)),
            },
            rotationY: e.rig.root.rotation.y,
          }));
        },
      };

      // Initial sync
      syncTerrain(propsRef.current.terrain);
      syncVisual(propsRef.current.visual, propsRef.current.terrain.presetId);
      syncObjects(propsRef.current.objects, propsRef.current.selectedId);
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Software-WebGL friendly frame pacing
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const afterDraw = (next: () => void) => {
        if (!isSoftwareGl) {
          rafId = requestAnimationFrame(next);
          return;
        }
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          if (!sync || gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED) {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(next, 80);
          } else {
            timerId = window.setTimeout(poll, 8);
          }
        };
        poll();
      };

      // Pre-allocated math helpers
      const _camDesired = new THREE.Vector3();
      const _lookTarget = new THREE.Vector3();
      const _fwd = new THREE.Vector3();
      const _right = new THREE.Vector3();

      let disposed = false;
      let rafId = 0;
      let timerId = 0;
      let lastTime = performance.now();
      let clockElapsed = 0;
      let lastHudEmit = 0;
      let lastSampleRecord = 0;
      let frameCount = 0;
      let fpsTimer = 0;
      let currentFps = 60;

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const baseDt = Math.min(0.05, Math.max(0.001, rawDt));
        slowMoState = stepSlowMoState(slowMoState, baseDt);
        const dt = baseDt * slowMoState.timeScale;
        clockElapsed += dt;
        frameCount++;
        fpsTimer += rawDt;
        if (fpsTimer >= 0.6) {
          currentFps = Math.round(frameCount / fpsTimer);
          frameCount = 0;
          fpsTimer = 0;
        }

        const cur = propsRef.current;

        // GOLDEN RULE #1B & #2: Single-Active-Mode JSON Sandbox Resolver + Exclusive Transition Wipe
        const activeModeProfile = resolveActiveModeProfile({
          mode: cur.mode,
          paused: Boolean(cur.runSettings.paused),
          guessSoundActive: Boolean(cur.guessSoundPlan),
          spellingActive: Boolean(cur.spelling?.active),
          quizActive: Boolean(cur.quizTargetId || cur.quizBanner),
          colorTunnelActive: Boolean(cur.colorTunnelSettings?.active),
          countingDropActive: Boolean(cur.countingDropActive),
          rescueActive: Boolean(cur.rescueModeActive),
          battleActive: Boolean(cur.battleSettings?.active),
          runActive: Boolean(cur.runSettings.active),
        });
        const modeCleanup = computeModeTransitionCleanup(prevModeProfileId, activeModeProfile.id);
        if (modeCleanup.changed) {
          prevModeProfileId = activeModeProfile.id;
          if (modeCleanup.flushTransientAudio) {
            cur.audioEngine.flushAllTransientAudio();
          }
          if (modeCleanup.clearTrafficAgents) trafficAgentMap.clear();
          if (modeCleanup.clearRunDistances) runDistMap.clear();
          if (modeCleanup.clearQuizLatch) quizHitSentForId = null;
          if (modeCleanup.clearCrashMemory) lastCrashSpot = null;
          if (modeCleanup.restoreSandboxHidden) restoreSandboxHiddenObjects();
          if (modeCleanup.teardownSpellingScene) {
            clearSpellingScene();
          }
          if (modeCleanup.teardownGuessSoundStage && guessSoundBoundSeq !== -1) {
            guessSoundBoundSeq = -1;
            guessSoundMachine = null;
            guessSoundCountdownVal = 0;
            guessSoundStage.root.visible = false;
            guessSoundStage.disposeActors();
            cur.onGuessSoundHud?.(null);
            syncAdBillboards(true);
          }
          if (modeCleanup.teardownRescueState && lastRescueAct !== -1) {
            lastRescueAct = -1;
            rescueElapsed = 0;
            rescueGroup.visible = false;
          }
        }
        cur.audioEngine.applyModeAudioPolicy(activeModeProfile.audio);

        // Enforce background mover visibility isolation (hide/freeze_hide/stage_only)
        if (shouldHideBackgroundMovers(activeModeProfile)) {
          rigMap.forEach((entry, id) => {
            if (!isBackgroundMoverInteraction(entry.meta.interaction)) return;
            sandboxHiddenIds.add(id);
            entry.rig.root.visible = false;
            entry.shadowDisc.visible = false;
            const ds = dynMap.get(id);
            if (ds && Math.abs(ds.speed) > 0.001) ds.speed = 0;
          });
        } else if (sandboxHiddenIds.size > 0) {
          restoreSandboxHiddenObjects();
        }

        // Quality & Eco GPU sync
        if (qualitySyncRef.current.dirty) {
          qualitySyncRef.current.dirty = false;
          const eco = getEcoConfig(Boolean(cur.ecoMode), cur.quality);
          renderer.setPixelRatio(
            isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, eco.maxPixelRatio),
          );
          renderer.shadowMap.enabled = !isSoftwareGl && eco.shadowsEnabled;
          sun.castShadow = !isSoftwareGl && eco.shadowsEnabled;
          if (!isSoftwareGl && sun.shadow.mapSize.x !== eco.shadowMapSize) {
            sun.shadow.mapSize.set(eco.shadowMapSize, eco.shadowMapSize);
            sun.shadow.map?.dispose();
            sun.shadow.map = null;
          }
        }

        if (terrainSyncRef.current.dirty) {
          terrainSyncRef.current.dirty = false;
          syncTerrain(cur.terrain);
          syncVisual(cur.visual, cur.terrain.presetId);
          rebuildTracks(cur.objects, cur.selectedId);
        }
        if (visualSyncRef.current.dirty) {
          visualSyncRef.current.dirty = false;
          syncVisual(cur.visual, cur.terrain.presetId);
        }
        if (objectsSyncRef.current.dirty) {
          objectsSyncRef.current.dirty = false;
          syncObjects(cur.objects, cur.selectedId);
        }

        // Clean-feed guide visibility (hide editor waypoints/rings in Live & Play modes)
        const hideGuides = Boolean(cur.liveSettings?.active) || cur.mode === 'play';
        tracksGroup.visible = !hideGuides && !cur.spelling?.active;
        if (hideGuides) {
          selectionRing.visible = false;
          brushRing.visible = false;
        }

        // Mode transition hygiene
        if (prevMode !== cur.mode) {
          prevMode = cur.mode;
          clearInputs();
          if (cur.mode === 'play') {
            selectionRing.visible = false;
            brushRing.visible = false;
            const main =
              cur.spelling?.active || cur.runSettings.active
                ? resolveTourMainActor(cur.objects, cur.spelling?.tourActorId)
                : (pickPlayMainCharacter(cur.objects) ?? pickFallbackMainActor(cur.objects));
            if (main && !driverCharacterId) activeControlId = main.id;
            controls.enabled = cur.cameraMode === 'orbit';
          } else {
            if (driverCharacterId) {
              const drv = rigMap.get(driverCharacterId);
              if (drv) {
                drv.rig.root.visible = drv.meta.visible;
                drv.shadowDisc.visible = drv.meta.visible;
              }
              driverCharacterId = null;
              boardedVehicleId = null;
            }
            controls.enabled = true;
            cur.audioEngine.updateEngine(false, 0, 20);
          }
        }

        const boundsHalf = cur.terrain.size / 2;
        const objs = cur.objects;

        // Increment frame counter so articulated natural characters step cleanly once per frame
        naturalFrameTick += 1;

        // Ambient animations (balloons, propellers, animals, custom AnimationMixer & stickman wobble)
        rigMap.forEach((entry) => {
          const { meta, rig } = entry;
          if (rig.mixer) {
            rig.mixer.update(dt);
          } else if (rig.isCustomModel && (meta.interaction === 'character' || meta.interaction === 'animal')) {
            const ds = dynMap.get(meta.id);
            const moving = Math.abs(ds?.speed ?? 0) > 0.2 || cur.runSettings.active;
            if (moving) {
              rig.bodyGroup.position.y = Math.abs(Math.sin(clockElapsed * 8 + meta.position.x)) * 0.14;
              rig.bodyGroup.rotation.z = Math.sin(clockElapsed * 8 + meta.position.x) * 0.06;
            }
          }
          if (meta.assetId === 'hot_air_balloon') {
            const bm = computeBalloonMotion(clockElapsed, hashPhaseSeed(meta.id));
            rig.root.position.y = meta.position.y + bm.bobY;
            rig.bodyGroup.rotation.set(bm.tiltX, bm.yaw, bm.tiltZ);
            const flame = rig.bodyGroup.getObjectByName('balloon_flame') as THREE.Mesh | undefined;
            if (flame) {
              flame.scale.set(1, bm.burnerScaleY, 1);
              (flame.material as THREE.MeshStandardMaterial).emissiveIntensity = bm.burnerIntensity;
            }
          }
          if (meta.assetId === 'helicopter' || meta.assetId === 'prop_plane' || meta.assetId === 'kapal_laut' || (rig.isCustomModel && rig.propellers.length > 0)) {
            const isFlown = cur.mode === 'play' && meta.id === activeControlId;
            const ds = dynMap.get(meta.id);
            const speedNow = ds?.speed ?? 0;
            const seed = hashPhaseSeed(meta.id);
            if (meta.assetId === 'helicopter' || meta.assetId === 'prop_plane') {
              const gUnder = sampleWorldGround(cur.terrain, objs, rig.root.position.x, rig.root.position.z);
              const alt = Math.max(0, rig.root.position.y - gUnder);
              const am = computeAircraftMotion({
                assetId: meta.assetId,
                speed: speedNow,
                basePitch: 0,
                baseRoll: 0,
                isFlown,
                altitudeAboveGround: alt,
                clockSec: clockElapsed,
                phaseSeed: seed,
              });
              rig.propellers.forEach((p, idx) => {
                if (meta.assetId === 'helicopter') {
                  if (idx === 0) p.rotation.y += am.mainPropRate * dt;
                  else p.rotation.x += am.tailPropRate * dt;
                } else {
                  p.rotation.z += am.mainPropRate * dt;
                }
              });
              if (!isFlown && alt > 1.2) {
                rig.bodyGroup.position.y = am.hoverOffsetY;
                rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
              }
            } else if (meta.assetId === 'kapal_laut') {
              const bm = computeBoatMotion({
                speed: speedNow,
                basePitch: 0,
                baseRoll: 0,
                clockSec: clockElapsed,
                phaseSeed: seed,
              });
              rig.propellers.forEach((p, idx) => {
                if (idx === 0) p.rotation.y += bm.radarRate * dt;
                else p.rotation.z += bm.propRate * dt;
              });
              if (waterMesh.visible && meta.id !== activeControlId) {
                const gUnder = sampleWorldGround(cur.terrain, objs, rig.root.position.x, rig.root.position.z);
                if (gUnder < activeBiomeWaterBaseY) {
                  rig.root.position.y = activeBiomeWaterBaseY - 0.12 + bm.heaveY;
                  rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
                }
              }
            } else {
              const spinRate = isFlown ? 24 : 3.5;
              rig.propellers.forEach((p) => {
                p.rotation.z += spinRate * dt;
              });
            }
          }
          if (meta.interaction === 'animal' && rig.limbs.length > 0) {
            const ds = dynMap.get(meta.id);
            const speedNow = Math.abs(ds?.speed ?? 0);
            if (cur.mode === 'play' && !cur.runSettings.paused && speedNow > 0.35) {
              cur.audioEngine.tickMovementStep(meta.assetId, speedNow, Math.max(4, meta.maxSpeed || 10), clockElapsed);
            }
            const am = computeAnimalMotion({
              assetId: meta.assetId,
              speed: speedNow,
              clockSec: clockElapsed,
              phaseSeed: hashPhaseSeed(meta.id),
            });
            rig.limbs.forEach((limb, idx) => {
              limb.rotation.x = am.legAngles[idx % 4];
            });
            const animalBody = rig.bodyGroup.getObjectByName('animal_body');
            if (animalBody) {
              animalBody.position.y = (animalBody.userData.baseY ??= animalBody.position.y) + am.bodyBobY;
              animalBody.rotation.set(am.bodyPitch, 0, am.bodyRoll);
              animalBody.scale.y = am.breathScaleY;
            }
            const animalHead = rig.bodyGroup.getObjectByName('animal_head');
            if (animalHead) {
              animalHead.rotation.set(am.headPitch, am.headYaw, 0);
            }
            const animalTail = rig.bodyGroup.getObjectByName('animal_tail');
            if (animalTail) {
              animalTail.rotation.set(am.tailPitch, am.tailYaw, 0);
            }
            const earL = rig.bodyGroup.getObjectByName('animal_ear_l');
            if (earL) earL.rotation.x = am.earFlickL;
            const earR = rig.bodyGroup.getObjectByName('animal_ear_r');
            if (earR) earR.rotation.x = am.earFlickR;
          }
          if (meta.assetId === 'oak_tree') {
            const canopy = rig.bodyGroup.getObjectByName('tree_canopy');
            if (canopy) {
              const sw = computeTreeSway({
                assetId: 'oak_tree',
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(meta.id),
              });
              canopy.rotation.set(sw.canopyPitch, sw.canopyYaw, sw.canopyRoll);
            }
          } else if (meta.assetId === 'pine_tree') {
            const sw = computeTreeSway({
              assetId: 'pine_tree',
              clockSec: clockElapsed,
              phaseSeed: hashPhaseSeed(meta.id),
            });
            for (let i = 0; i < 4; i++) {
              const tier = rig.bodyGroup.getObjectByName(`tree_tier_${i}`);
              if (tier) {
                tier.rotation.set(sw.tierPitch[i], sw.canopyYaw * (0.5 + i * 0.25), sw.tierRoll[i]);
              }
            }
          } else if (meta.assetId === 'street_lamp') {
            const halo = rig.bodyGroup.getObjectByName('lamp_halo') as THREE.Mesh | undefined;
            if (halo && rig.lampBulbMeshes.length > 0) {
              const bulbMat = rig.lampBulbMeshes[0].material as THREE.MeshStandardMaterial;
              const ls = computeLampHalo(bulbMat.emissiveIntensity, clockElapsed, hashPhaseSeed(meta.id));
              (halo.material as THREE.MeshBasicMaterial).opacity = ls.haloOpacity;
              halo.visible = ls.haloOpacity > 0.005;
              halo.scale.set(ls.haloScale, 1, ls.haloScale);
            }
          } else if (meta.assetId === 'barrier') {
            const bState = computeBarrierBeacon(clockElapsed, hashPhaseSeed(meta.id));
            const bL = rig.bodyGroup.getObjectByName('barrier_beacon_l') as THREE.Mesh | undefined;
            const bR = rig.bodyGroup.getObjectByName('barrier_beacon_r') as THREE.Mesh | undefined;
            if (bL) (bL.material as THREE.MeshStandardMaterial).emissiveIntensity = bState.leftIntensity;
            if (bR) (bR.material as THREE.MeshStandardMaterial).emissiveIntensity = bState.rightIntensity;
          } else if (meta.assetId === 'crate' && meta.isExplosiveBarrel) {
            const cap = rig.bodyGroup.getObjectByName('barrel_warn_cap') as THREE.Mesh | undefined;
            if (cap) {
              (cap.material as THREE.MeshStandardMaterial).emissiveIntensity = computeBarrelWarnPulse(
                clockElapsed,
                hashPhaseSeed(meta.id),
              );
            }
          } else if (meta.assetId === 'ring_gate') {
            const rg = computeRingGateMotion(clockElapsed, hashPhaseSeed(meta.id));
            const spinner = rig.bodyGroup.getObjectByName('ring_spinner');
            if (spinner) spinner.rotation.z = rg.spinZ;
            for (let i = 0; i < 12; i++) {
              const inten = rg.ledIntensities[i];
              const lf = rig.bodyGroup.getObjectByName(`ring_led_${i}`) as THREE.Mesh | undefined;
              const lb = rig.bodyGroup.getObjectByName(`ring_led_back_${i}`) as THREE.Mesh | undefined;
              if (lf) (lf.material as THREE.MeshStandardMaterial).emissiveIntensity = inten;
              if (lb) (lb.material as THREE.MeshStandardMaterial).emissiveIntensity = inten;
            }
          } else if (meta.assetId === 'birthday_cake') {
            const seed = hashPhaseSeed(meta.id);
            for (let i = 0; i < 5; i++) {
              const fPivot = rig.bodyGroup.getObjectByName(`cake_flame_${i}`);
              if (fPivot) {
                const cf = computeCandleFlame(clockElapsed, i, seed);
                fPivot.scale.set(1, cf.scaleY, 1);
                fPivot.rotation.z = cf.tiltZ;
                const mesh = fPivot.children[0] as THREE.Mesh | undefined;
                if (mesh) (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = cf.intensity;
              }
            }
          }
          if (isNaturalNightHeroAsset(meta)) {
            const nat = getNaturalAnimEntry(rig, meta.id);
            if (nat && nat.lastTick !== naturalFrameTick) {
              const ds = dynMap.get(meta.id);
              const speedNow = Math.abs(ds?.speed ?? 0);
              const headingNow = rig.root.rotation.y;
              const style = getNaturalGaitStyle(meta.assetId);
              const pose = stepNaturalCharacterPose(nat.state, style, speedNow, dt, headingNow, false);
              nat.lastTick = naturalFrameTick;
              const b = nat.bones;
              if (b.pelvis) {
                b.pelvis.position.y = b.pelvisBaseY + pose.pelvisY;
                b.pelvis.position.x = pose.pelvisX;
                b.pelvis.rotation.set(pose.pelvisPitch, pose.pelvisYaw, pose.pelvisRoll);
              }
              if (b.spine) {
                b.spine.rotation.set(pose.spinePitch, pose.spineYaw, pose.spineRoll);
                b.spine.scale.y = pose.spineScaleY;
              }
              if (b.head) b.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
              if (b.thighL) b.thighL.rotation.x = pose.thighLX;
              if (b.thighR) b.thighR.rotation.x = pose.thighRX;
              if (b.shinL) b.shinL.rotation.x = pose.shinLX;
              if (b.shinR) b.shinR.rotation.x = pose.shinRX;
              if (b.footL) b.footL.rotation.x = pose.footLX;
              if (b.footR) b.footR.rotation.x = pose.footRX;
              if (b.upperArmL) {
                b.upperArmL.rotation.x = pose.upperArmLX;
                b.upperArmL.rotation.z = pose.upperArmLZ;
              }
              if (b.upperArmR) {
                b.upperArmR.rotation.x = pose.upperArmRX;
                b.upperArmR.rotation.z = pose.upperArmRZ;
              }
              if (b.forearmL) b.forearmL.rotation.x = pose.forearmLX;
              if (b.forearmR) b.forearmR.rotation.x = pose.forearmRX;
              if (b.propSwing) {
                // Counter-rotate hanging lantern so gravity always pulls straight down + damped inertia swing
                b.propSwing.rotation.x = -(pose.upperArmRX + pose.forearmRX) + pose.propSwingX;
                b.propSwing.rotation.z = pose.propSwingZ;
              }
              if (b.tail1) {
                b.tail1.rotation.x = pose.tail1X;
                b.tail1.rotation.z = pose.tail1Z;
              }
              if (b.tail2) {
                b.tail2.rotation.x = pose.tail2X;
                b.tail2.rotation.z = pose.tail2Z;
              }
              if (b.foxTail1) {
                b.foxTail1.rotation.x = pose.foxTail1X;
                b.foxTail1.rotation.y = pose.foxTail1Y;
              }
              if (b.foxTail2) {
                b.foxTail2.rotation.x = pose.foxTail2X;
                b.foxTail2.rotation.y = pose.foxTail2Y;
              }
              if (b.earL) {
                b.earL.rotation.x = pose.earLX;
                b.earL.rotation.z = pose.earLZ;
              }
              if (b.earR) {
                b.earR.rotation.x = pose.earRX;
                b.earR.rotation.z = pose.earRZ;
              }
            }
          }
        });

        // Helper: trigger tree topple sideways away from hit normal (then regrow automatically)
        const triggerTreeTopple = (oid: string, nx: number, nz: number, impactSpd: number) => {
          if (treeToppleMap.has(oid)) return;
          const entry = rigMap.get(oid);
          if (!entry) return;
          const len = Math.hypot(nx, nz) || 1;
          const ux = nx / len;
          const uz = nz / len;
          // Transform world hit normal into tree root's local frame so tree ALWAYS falls away from car
          const c = Math.cos(-entry.meta.rotationY);
          const s = Math.sin(-entry.meta.rotationY);
          const lx = ux * c - uz * s;
          const lz = ux * s + uz * c;
          treeToppleMap.set(oid, {
            hitAt: clockElapsed,
            axisX: lz,
            axisZ: -lx,
            homeScale: entry.meta.scale,
            regrowBurstDone: false,
          });
          spawnBurst(
            new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 3.2 * entry.meta.scale, entry.rig.root.position.z),
            '#4ade80',
            16,
          );
          realisticVfx.emitSmoke(entry.rig.root.position, '#7c5f42', 4, 1.05, 0.48);
          cur.audioEngine.playCrash(Math.min(0.85, Math.max(0.35, impactSpd / 20)));
        };

        // Helper: trigger topple on instanced perimeter tree ("pohon batasan")
        const triggerBorderTreeTopple = (tree: BorderTreeData, nx: number, nz: number, impactSpd: number) => {
          if (tree.hitAt !== null) return;
          const len = Math.hypot(nx, nz) || 1;
          const ux = nx / len;
          const uz = nz / len;
          tree.hitAt = clockElapsed;
          tree.axisX = uz;
          tree.axisZ = -ux;
          tree.regrowBurstDone = false;
          spawnBurst(new THREE.Vector3(tree.x, tree.y + 3.2 * tree.scale, tree.z), '#4ade80', 14);
          realisticVfx.emitSmoke(new THREE.Vector3(tree.x, tree.y + 0.5, tree.z), '#7c5f42', 4, 1.0, 0.45);
          cur.audioEngine.playCrash(Math.min(0.85, Math.max(0.35, impactSpd / 20)));
        };

        // Helper: trigger smash/launch on neon billboards (floworkos.com / SUBSCRIBE)
        const triggerWorldBillboardSmash = (key: 'domain' | 'cta', nx: number, nz: number, impactSpd: number) => {
          if (worldBillboardSmash.has(key)) return;
          const plankObj = key === 'domain' ? neonPlanks.domainPlank : neonPlanks.ctaPlank;
          const accentColor = key === 'domain' ? (cur.brandingSettings?.domainGlowColor || '#00f0ff') : '#ff2bd6';
          worldBillboardSmash.set(
            key,
            createWorldPropSmash(
              { x: plankObj.position.x, y: plankObj.position.y, z: plankObj.position.z },
              plankObj.rotation.y,
              nx,
              nz,
              impactSpd,
              clockElapsed,
              true,
            ),
          );
          const center = new THREE.Vector3(plankObj.position.x, plankObj.position.y + 5.2, plankObj.position.z);
          spawnBurst(center, accentColor, 26);
          realisticVfx.emitSparks(center, 26, 1.6);
          realisticVfx.emitExplosionPlume(center);
          weaponFx.spawnWave(new THREE.Vector3(plankObj.position.x, plankObj.position.y + 0.4, plankObj.position.z), 12, 0.55, accentColor);
          cur.audioEngine.playExplosion(0.65, { priority: true, distanceScale: 1 });
        };

        // Helper: break off & topple/fall a custom Reklame Bisnis billboard when hit
        const triggerAdBillboardSmash = (
          entry: AdBillboardEntry,
          nx: number,
          nz: number,
          impactSpd: number,
        ) => {
          if (entry.smash) return;
          const cfg = cur.adBillboardsConfig;
          // Protected Sponsor Slot: stay upright and wobble gently so commercial branding stays intact!
          if (cfg && shouldProtectAdBillboard(entry.rig.item, cfg, activeAdModeKey)) {
            entry.wobbleTimer = Math.max(entry.wobbleTimer, 0.55);
            const center = new THREE.Vector3(
              entry.placement.x,
              entry.placement.y + entry.rig.collider.boardCenterY,
              entry.placement.z,
            );
            spawnBurst(center, entry.placement.item.frameColor || '#fbbf24', 10);
            return;
          }
          const respawnDelay = cfg?.respawnOnHit ? Math.max(3, cfg.respawnDelaySec || 10) : null;
          entry.smash = createAdBillboardSmash(
            { x: entry.placement.x, y: entry.placement.y, z: entry.placement.z },
            entry.placement.rotationY,
            nx,
            nz,
            impactSpd,
            clockElapsed,
            entry.rig.collider.thickness,
            respawnDelay,
          );
          const center = new THREE.Vector3(
            entry.placement.x,
            entry.placement.y + entry.rig.collider.boardCenterY,
            entry.placement.z,
          );
          spawnBurst(center, entry.placement.item.frameColor || '#f59e0b', 24);
          realisticVfx.emitSparks(center, 22, 1.45);
          realisticVfx.emitSmoke(
            new THREE.Vector3(entry.placement.x, entry.placement.y + 0.8, entry.placement.z),
            '#94a3b8',
            5,
            1.1,
            0.55,
          );
          cur.audioEngine.playCrash(Math.min(0.95, Math.max(0.42, impactSpd / 15)));
        };

        // Helper: trigger smash/launch on studio mode props (countingTowerGroup / birthdayGroup)
        const triggerStudioPropSmash = (key: 'counting_tower' | 'birthday_cake', nx: number, nz: number, impactSpd: number) => {
          if (studioPropSmash.has(key)) return;
          const grp = key === 'counting_tower' ? countingTowerGroup : birthdayGroup;
          if (!grp.visible) return;
          studioPropSmash.set(
            key,
            createWorldPropSmash(
              { x: grp.position.x, y: grp.position.y, z: grp.position.z },
              grp.rotation.y,
              nx,
              nz,
              impactSpd,
              clockElapsed,
              true,
            ),
          );
          const col = key === 'counting_tower' ? '#38bdf8' : '#f472b6';
          spawnBurst(new THREE.Vector3(grp.position.x, grp.position.y + 3.0, grp.position.z), col, 22);
          realisticVfx.emitSparks(grp.position, 18, 1.3);
          cur.audioEngine.playCrash(Math.min(0.95, Math.max(0.45, impactSpd / 16)));
        };

        // Helper: carve visible capped crater + scorched soil directly into tanah (terrain)
        const applyTerrainCraterAt = (x: number, z: number, radius: number, depth: number) => {
          if (customMapGroup) return;
          const cr = carveTerrainCrater(cur.terrain, terrainBaseHeights, x, z, radius, depth, 2.6, 2);
          if (!cr.changed) return;
          const geo = terrainMesh.geometry as THREE.PlaneGeometry;
          const posAttr = geo.attributes.position as THREE.BufferAttribute;
          let colAttr = geo.attributes.color as THREE.BufferAttribute | undefined;
          const baseCol = new THREE.Color(cur.terrain.groundTint || getPreset(cur.terrain.presetId).groundTint);
          const soilCol = new THREE.Color('#4b3d30');
          const res = cur.terrain.res;
          const padMinX = Math.max(0, cr.minGx - 1);
          const padMaxX = Math.min(res - 1, cr.maxGx + 1);
          const padMinZ = Math.max(0, cr.minGz - 1);
          const padMaxZ = Math.min(res - 1, cr.maxGz + 1);
          for (let gz = padMinZ; gz <= padMaxZ; gz++) {
            for (let gx = padMinX; gx <= padMaxX; gx++) {
              const idx = gz * res + gx;
              const h = cur.terrain.heights[idx] ?? 0;
              posAttr.setY(idx, h);
              if (colAttr) {
                const pCode = cur.terrain.paint[idx] ?? 0;
                const src = pCode === 2 ? soilCol : pCode === 0 ? baseCol : (PAINT_COLORS[pCode] ?? baseCol);
                const shade = Math.max(0.76, Math.min(1.12, 0.96 + h * 0.015));
                colAttr.setXYZ(idx, src.r * shade, src.g * shade, src.b * shade);
              }
            }
          }
          posAttr.needsUpdate = true;
          if (colAttr) colAttr.needsUpdate = true;
          geo.computeVertexNormals();
        };

        // Helper: unified solid collision + destruction check against ALL non-rigMap world props
        const collideActorWithWorldProps = (
          pos: { x: number; y: number; z: number },
          actorRadius: number,
          impactSpd: number,
          isRoblox: boolean,
          onPush: (dx: number, dz: number) => void,
          onHitHeavy: (isBillboardOrTower: boolean) => void,
        ) => {
          // 1) Perimeter instanced trees ("pohon batasan")
          if (borderTrunks.visible) {
            for (let i = 0; i < borderTrees.length; i++) {
              const bt = borderTrees[i];
              if (bt.hitAt !== null) continue;
              const hit = computeCirclePush(pos, actorRadius, bt, bt.radius);
              if (!hit.colliding) continue;
              if (isRoblox || impactSpd > 1.2) {
                triggerBorderTreeTopple(bt, hit.nx, hit.nz, isRoblox ? 18 : impactSpd);
                if (!isRoblox) {
                  onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
                  onHitHeavy(false);
                }
              } else {
                onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
                onHitHeavy(false);
              }
            }
          }
          // 2) Neon billboards: floworkos.com & PLEASE LIKE, COMMENT & SUBSCRIBE
          for (const key of ['domain', 'cta'] as const) {
            if (worldBillboardSmash.has(key)) continue;
            const plank = key === 'domain' ? neonPlanks.domainPlank : neonPlanks.ctaPlank;
            if (!plank.visible) continue;
            if (pos.y > plank.position.y + NEON_PLANK_COLLIDER.boardMaxY + 0.2) continue;
            const hit = testObbCirclePush(
              pos,
              actorRadius,
              plank.position,
              plank.rotation.y,
              NEON_PLANK_COLLIDER.halfW,
              NEON_PLANK_COLLIDER.halfD,
            );
            if (!hit.colliding) continue;
            if (isRoblox || impactSpd > 2.0) {
              triggerWorldBillboardSmash(key, hit.nx, hit.nz, isRoblox ? 20 : impactSpd);
              if (!isRoblox) {
                onPush(-hit.nx * (hit.overlap + 0.1), -hit.nz * (hit.overlap + 0.1));
                onHitHeavy(true);
              }
            } else {
              onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
              onHitHeavy(false);
            }
          }
          // 2b) Custom Business Ad Billboards (break & fall flat when rammed!)
          adBillboardEntries.forEach((entry) => {
            if (entry.smash) return;
            if (!entry.rig.group.visible) return;
            if (entry.placement.placementKind === 'road_decal') return;
            if (pos.y > entry.placement.y + entry.rig.collider.maxY + 0.3) return;
            // Let vehicles drive cleanly underneath overhead edu arches to hit the target block inside
            if (entry.placement.overhead) {
              const dx = pos.x - entry.rig.group.position.x;
              const dz = pos.z - entry.rig.group.position.z;
              const cosR = Math.cos(entry.placement.rotationY);
              const sinR = Math.sin(entry.placement.rotationY);
              const localX = cosR * dx - sinR * dz;
              const clearHalfGap = (entry.placement.poleHalfSpan ?? 4.0) - actorRadius * 0.7 - 0.55;
              if (Math.abs(localX) < clearHalfGap) return;
            }
            const hit = testObbCirclePush(
              pos,
              actorRadius,
              entry.rig.group.position,
              entry.placement.rotationY,
              entry.rig.collider.halfW,
              entry.rig.collider.halfD,
            );
            if (!hit.colliding) return;
            if (isRoblox || impactSpd > 1.2) {
              triggerAdBillboardSmash(entry, hit.nx, hit.nz, isRoblox ? 20 : Math.max(8, impactSpd));
              if (!isRoblox) {
                onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
                onHitHeavy(true);
              }
            } else {
              onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
              onHitHeavy(false);
            }
          });
          // 3) Hardcoded Studio Props (Counting Tower, Birthday Cake, Rescue Trucks)
          if (countingTowerGroup.visible && !studioPropSmash.has('counting_tower')) {
            const hit = computeCirclePush(pos, actorRadius, countingTowerGroup.position, 2.5);
            if (hit.colliding) {
              if (isRoblox || impactSpd > 2.0) {
                triggerStudioPropSmash('counting_tower', hit.nx, hit.nz, isRoblox ? 18 : impactSpd);
                if (!isRoblox) {
                  onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
                  onHitHeavy(true);
                }
              } else {
                onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
              }
            }
          }
          if (birthdayGroup.visible && !studioPropSmash.has('birthday_cake')) {
            const hit = computeCirclePush(pos, actorRadius, birthdayGroup.position, 3.8);
            if (hit.colliding) {
              if (isRoblox || impactSpd > 2.0) {
                triggerStudioPropSmash('birthday_cake', hit.nx, hit.nz, isRoblox ? 18 : impactSpd);
                if (!isRoblox) {
                  onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
                  onHitHeavy(true);
                }
              } else {
                onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
              }
            }
          }
          if (rescueGroup.visible) {
            for (const rr of [strandedRig, rescuerRig]) {
              const hit = computeCirclePush(pos, actorRadius, rr.root.position, 2.1);
              if (hit.colliding) {
                onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
                onHitHeavy(false);
              }
            }
          }
        };

        // Helper: apply blast destruction to ALL non-rigMap world props (boundary trees, billboards, studio props)
        const blastWorldProps = (origin: { x: number; y: number; z: number }, radius: number, impactSpd: number) => {
          if (borderTrunks.visible) {
            for (let i = 0; i < borderTrees.length; i++) {
              const bt = borderTrees[i];
              if (bt.hitAt !== null) continue;
              const d = Math.hypot(bt.x - origin.x, bt.z - origin.z);
              if (d <= radius + bt.radius) {
                triggerBorderTreeTopple(bt, bt.x - origin.x, bt.z - origin.z, impactSpd);
              }
            }
          }
          for (const key of ['domain', 'cta'] as const) {
            if (worldBillboardSmash.has(key)) continue;
            const plank = key === 'domain' ? neonPlanks.domainPlank : neonPlanks.ctaPlank;
            if (!plank.visible) continue;
            const hit = testObbCirclePush(
              origin,
              radius,
              plank.position,
              plank.rotation.y,
              NEON_PLANK_COLLIDER.halfW,
              NEON_PLANK_COLLIDER.halfD,
            );
            if (hit.colliding) {
              triggerWorldBillboardSmash(key, -hit.nx, -hit.nz, impactSpd);
            }
          }
          adBillboardEntries.forEach((entry) => {
            if (entry.smash || !entry.rig.group.visible) return;
            if (entry.placement.placementKind === 'road_decal') return;
            const hit = testObbCirclePush(
              origin,
              radius,
              entry.rig.group.position,
              entry.placement.rotationY,
              entry.rig.collider.halfW,
              entry.rig.collider.halfD,
            );
            if (hit.colliding) {
              triggerAdBillboardSmash(entry, -hit.nx, -hit.nz, impactSpd);
            }
          });
          if (countingTowerGroup.visible && !studioPropSmash.has('counting_tower')) {
            const d = Math.hypot(countingTowerGroup.position.x - origin.x, countingTowerGroup.position.z - origin.z);
            if (d <= radius + 2.5) {
              triggerStudioPropSmash('counting_tower', countingTowerGroup.position.x - origin.x, countingTowerGroup.position.z - origin.z, impactSpd);
            }
          }
          if (birthdayGroup.visible && !studioPropSmash.has('birthday_cake')) {
            const d = Math.hypot(birthdayGroup.position.x - origin.x, birthdayGroup.position.z - origin.z);
            if (d <= radius + 3.8) {
              triggerStudioPropSmash('birthday_cake', birthdayGroup.position.x - origin.x, birthdayGroup.position.z - origin.z, impactSpd);
            }
          }
        };

        // Helper: launch ANY hit destructible or solid obstacle flying & tumbling outward before respawning
        const triggerSmashLaunch = (
          oid: string,
          nx: number,
          nz: number,
          impactSpd: number,
          isHeavy: boolean,
          triggerEdu = false,
        ) => {
          if (smashFlyMap.has(oid) || brokenSet.has(oid)) return;
          const entry = rigMap.get(oid);
          if (!entry) return;
          const len = Math.hypot(nx, nz) || 1;
          const ux = nx / len;
          const uz = nz / len;
          const launchSpd = isHeavy
            ? Math.max(7.5, Math.min(18, impactSpd * 0.9))
            : Math.max(10, Math.min(26, impactSpd * 1.45));
          const homeY = sampleWorldGround(cur.terrain, objs, entry.meta.position.x, entry.meta.position.z);
          smashFlyMap.set(oid, {
            vx: ux * launchSpd + (Math.random() - 0.5) * 3.5,
            vy: isHeavy ? 8.5 + Math.min(5, impactSpd * 0.25) : 10.5 + Math.min(6, impactSpd * 0.35),
            vz: uz * launchSpd + (Math.random() - 0.5) * 3.5,
            yOff: 0.1,
            spinX: (Math.random() > 0.5 ? 1 : -1) * (isHeavy ? 3.8 : 8.5),
            spinZ: (Math.random() - 0.5) * (isHeavy ? 3.2 : 7.5),
            bounces: 0,
            settleAt: clockElapsed + (isHeavy ? 2.4 : 2.1),
            homeX: entry.meta.position.x,
            homeY: Math.max(entry.meta.position.y, homeY),
            homeZ: entry.meta.position.z,
            homeRotY: entry.meta.rotationY,
            homeScale: entry.meta.scale,
            isHeavy,
          });
          spawnBurst(
            new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 1.2, entry.rig.root.position.z),
            entry.meta.color,
            isHeavy ? 20 : 14,
          );
          const isQuizTargetHit = Boolean(triggerEdu && cur.quizTargetId && oid === cur.quizTargetId);
          if (isQuizTargetHit) {
            cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
            triggerPartyEffects(entry.rig.root.position, true);
            cur.onQuizHit?.(oid);
          } else if (triggerEdu && cur.quizTargetId) {
            cur.audioEngine.playPop();
          } else if (triggerEdu && entry.meta.assetId === 'letter_block') {
            const letter = normalizeAlphabetLetter(entry.meta.decalText ?? entry.meta.name);
            const activeVoiceLang = cur.spelling?.voiceLang ?? 'en';
            if (cur.phonicsMode) {
              cur.audioEngine.playPhonicsVoice(letter, cur.globalLang ?? activeVoiceLang);
            } else {
              cur.audioEngine.playLetterVoice(letter, activeVoiceLang);
            }
            cur.onLetterHit?.(letter, entry.meta.color);
            if (letter === 'Z' && cur.runSettings.active && !cur.spelling?.active) {
              triggerPartyEffects(entry.rig.root.position, true);
              window.setTimeout(() => {
                propsRef.current.audioEngine.playQuizSuccessFanfare();
              }, 1000);
            }
          } else if (triggerEdu && entry.meta.assetId === 'number_block') {
            const num = normalizeNumberValue(entry.meta.decalText ?? entry.meta.name);
            const activeLang: GlobalLangCode = cur.globalLang ?? (cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
            cur.audioEngine.playCountPopChime(num);
            cur.audioEngine.playNumberVoice(num, activeLang, { skipChime: true });
            cur.onNumberHit?.(num, entry.meta.color);
          } else if (triggerEdu && entry.meta.assetId === 'shape_block') {
            const shapeLabel = getShapeLabel(entry.meta.decalText ?? entry.meta.name);
            const shapeLang = cur.globalLang === 'id' || cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
            cur.audioEngine.playShapeVoice(shapeLabel, shapeLang);
            cur.onShapeHit?.(shapeLabel, entry.meta.color);
          } else if (triggerEdu && entry.meta.assetId === 'crate') {
            const shapeLang = cur.globalLang === 'id' || cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
            cur.audioEngine.playShapeVoice('cube', shapeLang);
            cur.onShapeHit?.('Cube', entry.meta.color);
          } else if (isHeavy) {
            realisticVfx.emitSparks(entry.rig.root.position, 14, 1.15);
            realisticVfx.emitSmoke(entry.rig.root.position, '#52525b', 4, 1.35, 0.55);
            cur.audioEngine.playCrash(Math.min(1, Math.max(0.5, impactSpd / 16)));
            if (impactSpd >= 12) {
              cur.audioEngine.playVocalReaction(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: 0.72 });
            }
          } else if (triggerEdu) {
            cur.audioEngine.playPop();
          }
        };

        // Helper: pass-through Color Tunnel / Car Wash repaint
        const handleColorTunnelPass = (
          actorEntry: { rig: ModelRig; meta: SceneObject },
          tunnelEntry: { rig: ModelRig; meta: SceneObject },
        ) => {
          // Dedicated PAINT: tunnels are handled by the continuous 3-stage spray/repaint/exit-TTS loop
          if (parsePaintTunnelSpec(tunnelEntry.meta.decalText)) return;
          const cdKey = `${actorEntry.meta.id}:${tunnelEntry.meta.id}`;
          const lastWash = tunnelCooldownMap.get(cdKey) ?? -99;
          if (clockElapsed - lastWash < 3.6) return;
          const dist = actorEntry.rig.root.position.distanceTo(tunnelEntry.rig.root.position);
          if (dist > 4.4 * tunnelEntry.meta.scale) return;
          tunnelCooldownMap.set(cdKey, clockElapsed);
          squashMap.set(actorEntry.meta.id, 0.52);
          const nextCol = pickRandomTunnelColor(actorEntry.meta.color);
          actorEntry.meta.color = nextCol.hex;
          updateRigColor(actorEntry.rig, nextCol.hex);
          const activeLang: GlobalLangCode = cur.globalLang ?? (cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
          const phrase = formatColoredVehicleName(
            actorEntry.meta.assetId,
            actorEntry.meta.name,
            nextCol.hex,
            activeLang === 'id' ? 'id' : 'en',
          );
          if (actorEntry.meta.isMainVehicle) {
            cur.audioEngine.playTunnelWashChime();
            cur.audioEngine.playColoredVehicleVoice(actorEntry.meta.assetId, nextCol.hex, phrase, activeLang);
            cur.onColorWash?.(actorEntry.meta.id, nextCol.hex, phrase);
          }
          triggerPartyEffects(tunnelEntry.rig.root.position, false);
        };

        // Helper: #23 Color Sorting Garage pass-through check
        const handleColorGaragePass = (
          actorEntry: { rig: ModelRig; meta: SceneObject },
          garageEntry: { rig: ModelRig; meta: SceneObject },
        ) => {
          const cdKey = `${actorEntry.meta.id}:${garageEntry.meta.id}`;
          const lastSort = garageCooldownMap.get(cdKey) ?? -99;
          if (clockElapsed - lastSort < 3.8) return;
          const dist = actorEntry.rig.root.position.distanceTo(garageEntry.rig.root.position);
          if (dist > 4.8 * garageEntry.meta.scale) return;
          garageCooldownMap.set(cdKey, clockElapsed);
          squashMap.set(actorEntry.meta.id, 0.6);
          const { matched, colorKey } = checkColorSortMatch(garageEntry.meta.color, actorEntry.meta.color);
          const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
          const langDef = GLOBAL_LANGUAGES[activeLang];
          const colorLabel = langDef.colorNames[colorKey] ?? colorKey;
          const phrase = matched
            ? langDef.garageSortTemplate(colorLabel)
            : `${colorLabel}!`;
          if (actorEntry.meta.isMainVehicle) {
            if (matched) {
              cur.audioEngine.playGarageSuccessChime();
              triggerPartyEffects(garageEntry.rig.root.position, true);
            } else {
              cur.audioEngine.playPop();
            }
            cur.audioEngine.playGarageSortVoice(colorKey, matched, phrase, activeLang);
            cur.onGarageSort?.(colorKey, matched, phrase);
          }
        };

        // Helper: Physics Playground interactions (Wobble Bridge, Swing Gate, Trampoline, Foam Car Wash, Domino Chain)
        const triggerDominoHit = (
          domEntry: { rig: ModelRig; meta: SceneObject },
          dir: 1 | -1,
          chainStep: number,
        ) => {
          if (dominoFallMap.has(domEntry.meta.id)) return;
          dominoFallMap.set(domEntry.meta.id, {
            hitAt: clockElapsed,
            dir,
            chainStep,
            nextTriggered: false,
          });
          cur.audioEngine.playDominoClack(chainStep);
          spawnBurst(domEntry.rig.root.position, domEntry.meta.color, 6);
          if (chainStep === 0) {
            cur.onPlaygroundEvent?.('DOMINO', `DOMINO ${domEntry.meta.decalText || '!'}`, domEntry.meta.color);
          }
        };

        const handlePlaygroundInteraction = (
          actorEntry: { rig: ModelRig; meta: SceneObject },
          otherEntry: { rig: ModelRig; meta: SceneObject },
          actorSpeed: number,
        ): boolean => {
          const aid = actorEntry.meta.id;
          const oid = otherEntry.meta.id;
          const assetId = otherEntry.meta.assetId;
          const dist = actorEntry.rig.root.position.distanceTo(otherEntry.rig.root.position);

          if (assetId === 'wobble_bridge') {
            if (dist < 6.2 * otherEntry.meta.scale) {
              const prev = wobbleBridgeMap.get(oid);
              if (!prev || clockElapsed - prev.hitAt > 0.45) {
                wobbleBridgeMap.set(oid, {
                  hitAt: clockElapsed,
                  intensity: Math.max(0.65, Math.min(1.6, Math.abs(actorSpeed) / 11)),
                });
              }
            }
            return true;
          }
          if (assetId === 'swing_gate') {
            if (dist < 3.8 * otherEntry.meta.scale) {
              const prev = swingGateMap.get(oid);
              if (!prev || clockElapsed >= prev.cooldownUntil) {
                // Determine push direction relative to gate local forward (-Z)
                const fwdX = -Math.sin(actorEntry.rig.root.rotation.y);
                const fwdZ = -Math.cos(actorEntry.rig.root.rotation.y);
                const gateFwdX = -Math.sin(otherEntry.rig.root.rotation.y);
                const gateFwdZ = -Math.cos(otherEntry.rig.root.rotation.y);
                const sign = fwdX * gateFwdX + fwdZ * gateFwdZ >= 0 ? 1 : -1;
                swingGateMap.set(oid, {
                  angle: prev?.angle ?? 0,
                  vel: sign * Math.max(7.5, Math.min(14, Math.abs(actorSpeed) * 0.9)),
                  cooldownUntil: clockElapsed + 1.1,
                });
                cur.audioEngine.playSwingGateWhoosh();
                spawnBurst(otherEntry.rig.root.position, '#ec4899', 8);
                cur.onPlaygroundEvent?.('GATE', 'SWING GATE!', '#ec4899');
              }
            }
            return true;
          }
          if (assetId === 'trampoline') {
            const cdKey = `${aid}:${oid}`;
            const lastJump = trampolineCooldownMap.get(cdKey) ?? -99;
            if (dist < 3.0 * otherEntry.meta.scale && clockElapsed - lastJump > 1.25) {
              trampolineCooldownMap.set(cdKey, clockElapsed);
              trampolineBounceMap.set(oid, clockElapsed);
              actorAirHopMap.set(aid, { vy: 15.5, yOff: Math.max(0.15, actorAirHopMap.get(aid)?.yOff ?? 0) });
              squashMap.set(aid, 0.72);
              cur.audioEngine.playTrampolineBoing();
              spawnBurst(otherEntry.rig.root.position, '#facc15', 14);
              cur.onPlaygroundEvent?.('BOING', 'BOING! JUMP!', '#22c55e');
            }
            return true;
          }
          if (assetId === 'foam_car_wash') {
            // Handled continuously by the automatic 3-stage soap -> spray rinse -> clean & extinguish loop
            return true;
          }
          if (assetId === 'domino_block') {
            if (!dominoFallMap.has(oid) && dist < 2.5 * otherEntry.meta.scale) {
              const fwdX = -Math.sin(actorEntry.rig.root.rotation.y);
              const fwdZ = -Math.cos(actorEntry.rig.root.rotation.y);
              const domFwdX = -Math.sin(otherEntry.rig.root.rotation.y);
              const domFwdZ = -Math.cos(otherEntry.rig.root.rotation.y);
              const dir: 1 | -1 = fwdX * domFwdX + fwdZ * domFwdZ >= 0 ? 1 : -1;
              triggerDominoHit(otherEntry, dir, 0);
            }
            return true;
          }
          return false;
        };

        // Auto-Reset smashed objects after configured interval (active by default so live streams stay endless)
        const live = cur.liveSettings;
        const shouldAutoReset = live ? live.autoResetDestructibles : true;
        if (shouldAutoReset && brokenSet.size > 0) {
          const resetAfter = Math.max(6, live?.resetIntervalSec ?? 12);
          brokenAtMap.forEach((brokenAt, oid) => {
            if (clockElapsed - brokenAt >= resetAfter) {
              brokenSet.delete(oid);
              brokenAtMap.delete(oid);
              const e = rigMap.get(oid);
              const home = brokenHomeMap.get(oid);
              brokenHomeMap.delete(oid);
              if (e) {
                if (home) {
                  e.rig.root.position.set(home.x, home.y, home.z);
                  e.rig.root.rotation.set(0, home.rotY, 0);
                  e.rig.root.scale.setScalar(home.scale);
                  e.rig.bodyGroup.rotation.set(0, 0, 0);
                  e.shadowDisc.position.set(home.x, home.y + 0.04, home.z);
                }
                e.rig.root.visible = e.meta.visible;
                e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
                spawnBurst(e.rig.root.position, e.meta.color, 6);
                cur.audioEngine.playPop();
              }
            }
          });
        }

        // Shared authentic Roblox R6 walk/punch/recoil/celebrate animator with smooth accumulated phase (zero jitter!)
        const animateRobloxWalkPose = (
          rig: ModelRig,
          id: string,
          speedAbs: number,
          celebrating = false,
          isNinjaPose = false,
        ) => {
          // Multi-joint articulated natural animation override for Penjaga Lampion, Penjelajah Aurora & Kitsune Cahaya
          const nat = getNaturalAnimEntry(rig, id);
          if (nat) {
            const metaAssetId = rigMap.get(id)?.meta.assetId;
            const style = getNaturalGaitStyle(isNaturalCharacterId(metaAssetId) ? metaAssetId : undefined);
            const headingNow = rig.root.rotation.y;
            const pose = stepNaturalCharacterPose(nat.state, style, speedAbs, dt, headingNow, celebrating);
            nat.lastTick = naturalFrameTick;
            const b = nat.bones;
            if (b.pelvis) {
              b.pelvis.position.y = b.pelvisBaseY + pose.pelvisY;
              b.pelvis.position.x = pose.pelvisX;
              b.pelvis.rotation.set(pose.pelvisPitch, pose.pelvisYaw, pose.pelvisRoll);
            }
            if (b.spine) {
              b.spine.rotation.set(pose.spinePitch, pose.spineYaw, pose.spineRoll);
              b.spine.scale.y = pose.spineScaleY;
            }
            if (b.head) b.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
            if (b.thighL) b.thighL.rotation.x = pose.thighLX;
            if (b.thighR) b.thighR.rotation.x = pose.thighRX;
            if (b.shinL) b.shinL.rotation.x = pose.shinLX;
            if (b.shinR) b.shinR.rotation.x = pose.shinRX;
            if (b.footL) b.footL.rotation.x = pose.footLX;
            if (b.footR) b.footR.rotation.x = pose.footRX;
            if (b.upperArmL) {
              b.upperArmL.rotation.x = pose.upperArmLX;
              b.upperArmL.rotation.z = pose.upperArmLZ;
            }
            if (b.upperArmR) {
              const recoilUntil = robloxRecoilUntilMap.get(id) ?? -99;
              const recoilBoost = clockElapsed < recoilUntil ? 0.35 : 0;
              b.upperArmR.rotation.x = pose.upperArmRX + recoilBoost;
              b.upperArmR.rotation.z = pose.upperArmRZ;
            }
            if (b.forearmL) b.forearmL.rotation.x = pose.forearmLX;
            if (b.forearmR) b.forearmR.rotation.x = pose.forearmRX;
            if (b.propSwing) {
              const recoilUntil = robloxRecoilUntilMap.get(id) ?? -99;
              const recoilBoost = clockElapsed < recoilUntil ? 0.35 : 0;
              b.propSwing.rotation.x = -(pose.upperArmRX + recoilBoost + pose.forearmRX) + pose.propSwingX;
              b.propSwing.rotation.z = pose.propSwingZ;
            }
            if (b.tail1) {
              b.tail1.rotation.x = pose.tail1X;
              b.tail1.rotation.z = pose.tail1Z;
            }
            if (b.tail2) {
              b.tail2.rotation.x = pose.tail2X;
              b.tail2.rotation.z = pose.tail2Z;
            }
            if (b.foxTail1) {
              b.foxTail1.rotation.x = pose.foxTail1X;
              b.foxTail1.rotation.y = pose.foxTail1Y;
            }
            if (b.foxTail2) {
              b.foxTail2.rotation.x = pose.foxTail2X;
              b.foxTail2.rotation.y = pose.foxTail2Y;
            }
            if (b.earL) {
              b.earL.rotation.x = pose.earLX;
              b.earL.rotation.z = pose.earLZ;
            }
            if (b.earR) {
              b.earR.rotation.x = pose.earRX;
              b.earR.rotation.z = pose.earRZ;
            }
            return;
          }

          const moving = speedAbs > 0.25;
          const freq = Math.max(6.0, Math.min(12.5, speedAbs * 0.72));
          const prevPhase = robloxWalkPhaseMap.get(id) ?? 0;
          const phase = prevPhase + (moving ? dt * freq : 0);
          robloxWalkPhaseMap.set(id, phase > Math.PI * 200 ? phase % (Math.PI * 2) : phase);
          const swingAmp = moving ? Math.min(0.78, speedAbs * 0.065) : 0;
          const targetSwing = moving ? Math.sin(phase) * swingAmp : 0;
          const blend = 1 - Math.exp(-16 * dt);
          const [legL, legR, armL, armR] = rig.limbs;
          if (celebrating) {
            if (legL) legL.rotation.x += (Math.sin(phase * 1.1) * 0.28 - legL.rotation.x) * blend;
            if (legR) legR.rotation.x += (-Math.sin(phase * 1.1) * 0.28 - legR.rotation.x) * blend;
            if (armL) armL.rotation.x += (2.6 + Math.sin(phase * 1.2) * 0.35 - armL.rotation.x) * blend;
            if (armR) armR.rotation.x += (1.46 - armR.rotation.x) * blend;
            const celY = Math.abs(Math.sin(phase)) * 0.42;
            rig.bodyGroup.position.y += (celY - rig.bodyGroup.position.y) * blend;
            rig.bodyGroup.rotation.set(0, 0, Math.sin(phase * 0.6) * 0.06);
            return;
          }
          if (legL) legL.rotation.x += (targetSwing - legL.rotation.x) * blend;
          if (legR) legR.rotation.x += (-targetSwing - legR.rotation.x) * blend;
          if (armL) armL.rotation.x += (-targetSwing - armL.rotation.x) * blend;
          const slashState = ninjaSlashMap.get(id);
          const slashActive = slashState && clockElapsed - slashState.startedAt < slashState.duration;
          const leapState = ninjaLeapMap.get(id);
          const leapActive = isNinjaPose && Boolean(leapState && clockElapsed - leapState.startedAt < leapState.duration);
          const leapProgress =
            leapActive && leapState
              ? Math.max(0, Math.min(1, (clockElapsed - leapState.startedAt) / leapState.duration))
              : 0;
          const leapFrame =
            leapActive && leapState
              ? computeNinjaJumpSlashFrame(leapProgress, leapState.peak, leapState.comboStep)
              : null;

          // Dynamic crimson headband scarf flutter for Ninja & cape flutter for Superhero Petir
          if (isNinjaPose) {
            const tailL = rig.bodyGroup.getObjectByName('ninja_tail_l');
            const tailR = rig.bodyGroup.getObjectByName('ninja_tail_r');
            const flutterAmp = leapActive ? 0.34 : moving ? 0.2 : 0.05;
            const flutterFreq = leapActive ? 24 : moving ? 14 : 3.2;
            const baseTailX = leapActive ? 1.15 : moving ? 0.92 : 0.62;
            if (tailL) tailL.rotation.x = baseTailX + Math.sin(clockElapsed * flutterFreq) * flutterAmp;
            if (tailR) tailR.rotation.x = baseTailX + 0.14 + Math.cos(clockElapsed * flutterFreq + 0.8) * flutterAmp;
          }
          const cape = rig.bodyGroup.getObjectByName('hero_cape');
          if (cape) {
            cape.rotation.x = (moving ? 0.52 : 0.22) + Math.sin(clockElapsed * (moving ? 12 : 3.2)) * (moving ? 0.14 : 0.04);
          }

          // Full cinematic Ninja jump-slash aerial choreography!
          if (isNinjaPose && leapActive && leapFrame && leapState) {
            const isFinisher = leapState.comboStep === 2;
            if (leapFrame.phase === 'coil') {
              // Deep coiled anticipation crouch before explosive launch
              if (legL) legL.rotation.x += (-0.65 - legL.rotation.x) * 0.45;
              if (legR) legR.rotation.x += (0.48 - legR.rotation.x) * 0.45;
              if (armL) armL.rotation.x += (0.85 - armL.rotation.x) * 0.45;
              if (armR) {
                armR.rotation.x += (-1.95 - armR.rotation.x) * 0.5;
                armR.rotation.z += (0.35 - armR.rotation.z) * 0.5;
              }
              rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.55;
              rig.bodyGroup.rotation.x += (0.28 - rig.bodyGroup.rotation.x) * 0.45;
              rig.bodyGroup.rotation.y += (-0.35 - rig.bodyGroup.rotation.y) * 0.4;
              rig.bodyGroup.rotation.z += (0 - rig.bodyGroup.rotation.z) * 0.45;
            } else if (leapFrame.phase === 'ascend' || leapFrame.phase === 'apex') {
              // Heroic airborne knee-tuck vault with Katana blazing high overhead!
              const kneeTuck = leapFrame.phase === 'apex' ? -1.18 : -0.96;
              if (legL) legL.rotation.x += (kneeTuck - legL.rotation.x) * 0.42;
              if (legR) legR.rotation.x += (0.72 - legR.rotation.x) * 0.42;
              if (armL) armL.rotation.x += (-1.05 - armL.rotation.x) * 0.38;
              if (armR) {
                armR.rotation.x += ((isFinisher ? -2.55 : -2.28) - armR.rotation.x) * 0.48;
                armR.rotation.z += ((leapState.comboStep === 1 ? -0.58 : 0.42) - armR.rotation.z) * 0.4;
              }
              rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.45;
              rig.bodyGroup.rotation.x += ((leapFrame.phase === 'ascend' ? -0.22 : 0.14) - rig.bodyGroup.rotation.x) * 0.38;
              rig.bodyGroup.rotation.y = leapState.comboStep === 1 ? leapFrame.spinYaw : 0.25;
              rig.bodyGroup.rotation.z += ((leapState.comboStep === 1 ? 0.18 : 0) - rig.bodyGroup.rotation.z) * 0.38;
            } else if (leapFrame.phase === 'plunge') {
              // Explosive downward diving cleave straight into the enemy!
              const pU = Math.min(1, (leapProgress - 0.58) / 0.26);
              const sweepArm = isFinisher ? -2.4 + pU * 4.3 : -2.1 + pU * 3.95;
              if (legL) legL.rotation.x += (0.62 - legL.rotation.x) * 0.5;
              if (legR) legR.rotation.x += (-0.75 - legR.rotation.x) * 0.5;
              if (armL) armL.rotation.x += (-1.35 - armL.rotation.x) * 0.45;
              if (armR) {
                armR.rotation.x += (sweepArm - armR.rotation.x) * 0.72;
                armR.rotation.z = (leapState.comboStep === 1 ? -0.82 : 0.82) * Math.sin(pU * Math.PI);
              }
              rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.5;
              rig.bodyGroup.rotation.x += (0.42 - rig.bodyGroup.rotation.x) * 0.55;
              rig.bodyGroup.rotation.y = leapState.comboStep === 1 ? leapFrame.spinYaw : -0.78 * Math.sin(pU * Math.PI);
              rig.bodyGroup.rotation.z += (0 - rig.bodyGroup.rotation.z) * 0.5;
            } else {
              // Superhero landing crouch & sword follow-through recovery
              if (legL) legL.rotation.x += (-0.62 - legL.rotation.x) * 0.42;
              if (legR) legR.rotation.x += (0.58 - legR.rotation.x) * 0.42;
              if (armL) armL.rotation.x += (0.95 - armL.rotation.x) * 0.4;
              if (armR) {
                armR.rotation.x += (1.18 - armR.rotation.x) * 0.45;
                armR.rotation.z *= 0.78;
              }
              rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.55;
              rig.bodyGroup.rotation.x += (0.22 - rig.bodyGroup.rotation.x) * 0.45;
              rig.bodyGroup.rotation.y *= 0.75;
              rig.bodyGroup.rotation.z *= 0.75;
            }
            return;
          }

          if (armR) {
            const punchUntil = robloxPunchUntilMap.get(id) ?? -99;
            const recoilUntil = robloxRecoilUntilMap.get(id) ?? -99;
            let targetArmR = isNinjaPose
              ? moving
                ? -0.35 + Math.sin(phase) * 0.14
                : 0.52
              : 1.46 + (moving ? Math.sin(phase) * 0.05 : 0);
            if (slashActive && slashState) {
              const sT = Math.min(1, (clockElapsed - slashState.startedAt) / slashState.duration);
              const sweep = Math.sin(sT * Math.PI);
              targetArmR = slashState.flip ? -1.8 + sT * 3.8 : 2.1 - sT * 3.8;
              armR.rotation.z = (slashState.flip ? -0.9 : 0.9) * sweep;
            } else {
              armR.rotation.z *= 0.8;
              if (clockElapsed < punchUntil) {
                const pT = 1 - (punchUntil - clockElapsed) / 0.32;
                targetArmR = 1.46 + Math.sin(Math.min(1, pT) * Math.PI) * 0.46;
              } else if (clockElapsed < recoilUntil) {
                targetArmR = 1.84;
              }
            }
            armR.rotation.x += (targetArmR - armR.rotation.x) * (slashActive ? 0.65 : blend);
          }
          if (isNinjaPose && armL && moving && !slashActive) {
            armL.rotation.x += (-0.42 + Math.cos(phase) * 0.25 - armL.rotation.x) * blend;
          }
          const targetBob = moving ? Math.abs(Math.sin(phase)) * (isNinjaPose ? 0.11 : 0.14) : 0;
          rig.bodyGroup.position.y += (targetBob - rig.bodyGroup.position.y) * blend;
          // Strictly upright posture while walking/running (zero miring-miring!)
          const targetLeanX = moving ? (isNinjaPose ? 0.02 : 0.055) : 0;
          const targetLeanZ = moving ? (isNinjaPose ? 0 : Math.cos(phase) * 0.03) : 0;
          rig.bodyGroup.rotation.x += (targetLeanX - rig.bodyGroup.rotation.x) * blend;
          if (slashActive && slashState) {
            const sT = Math.min(1, (clockElapsed - slashState.startedAt) / slashState.duration);
            rig.bodyGroup.rotation.y = (slashState.flip ? -1 : 1) * Math.sin(sT * Math.PI) * 0.72;
          } else {
            rig.bodyGroup.rotation.y *= 0.78;
          }
          rig.bodyGroup.rotation.z += (targetLeanZ - rig.bodyGroup.rotation.z) * blend;
        };

        // Dedicated clean Word Spelling Track ("ARKA,CAVA,SHANON,BUDI" — exact 5s/letter, ZERO clutter/wrong hits!)
        const spellCfg = cur.spelling;
        let spellingZoomFactor = 0;
        let spellingActiveNow = false;
        let spellingFocusEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let spellingEngineCandidate: EngineAudioCandidate | null = null;
        const autoRunEngineMovers: EngineAudioCandidate[] = [];
        let manualEngineCandidate: EngineAudioCandidate | null = null;
        if (spellCfg?.active && activeModeProfile.id === 'edu_spelling') {
          const wantKey = `${spellCfg.rawInput}|${spellCfg.secondsPerLetter}|${spellCfg.celebrateSec}|${spellCfg.wordIndex}|${spellCfg.rerollSeed ?? 0}|${cur.terrain.size}`;
          if (wantKey !== spellingBuildKey) {
            rebuildSpellingLane(spellCfg, cur.terrain, objs);
          }
          if (spellingLayout) {
            spellingActiveNow = true;
            if (!cur.runSettings.paused) spellingElapsed += dt;
            const tl = computeSpellingTimeline(spellingLayout, spellingElapsed);
            spellingZoomFactor = tl.zoomFactor;

            // Animate floating guide arrows & orbs bobbing gently over the terrain
            for (const g of spellingGuideArrows) {
              g.mesh.position.y = g.baseY + Math.sin(clockElapsed * 3.4 + g.phase) * 0.24;
            }

            // Choose selected tourActorId (or ★ Utama / fallback vehicle/tractor/aircraft/boat/character) as spelling runner
            const chosenSpellMeta = resolveTourMainActor(
              Array.from(rigMap.values()).map((v) => v.meta),
              spellCfg.tourActorId,
            );
            const runner =
              (chosenSpellMeta ? rigMap.get(chosenSpellMeta.id) : null)
              ?? (activeControlId ? rigMap.get(activeControlId) : null)
              ?? Array.from(rigMap.values()).find((v) => canBeBattleHero(v.meta))
              ?? null;
            if (runner) {
              spellingFocusEntry = runner;
              runner.rig.root.visible = true;
              runner.shadowDisc.visible = true;
              const sp = sampleSpellingPath(spellingLayout, tl.driveDist);
              const gy = sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
              const elev = resolveActorSurfaceY({
                assetId: runner.meta.assetId,
                interaction: runner.meta.interaction,
                baseGroundY: gy,
                basePosY: runner.meta.position.y,
                waterVisible: waterMesh.visible,
                waterBaseY: activeBiomeWaterBaseY,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(runner.meta.id),
                mode: 'spelling',
              });
              // Silky-smooth shortest-angle yaw interpolation -> ZERO snapping or stuttering!
              if (!spellingYawInit) {
                spellingSmoothYaw = sp.rotationY;
                spellingYawInit = true;
              } else {
                const yawAlpha = 1 - Math.exp(-10 * dt);
                spellingSmoothYaw += shortestAngleDelta(spellingSmoothYaw, sp.rotationY) * yawAlpha;
              }
              const fX = -Math.sin(spellingSmoothYaw);
              const fZ = -Math.cos(spellingSmoothYaw);
              const rX = Math.cos(spellingSmoothYaw);
              const rZ = -Math.sin(spellingSmoothYaw);
              const liveSpellSpeed = tl.phase !== 'celebrating' && !cur.runSettings.paused ? spellingLayout.speedMs : 0;

              runner.rig.root.position.set(sp.x, elev.y, sp.z);
              runner.rig.root.rotation.y = spellingSmoothYaw;

              if (isHeroCharacter(runner.meta)) {
                // Realistic upright classic Roblox R6, Ninja, RoboCop, Superhero, Satria, or natural night hero walk synced to spelling track!
                animateRobloxWalkPose(
                  runner.rig,
                  runner.meta.id,
                  liveSpellSpeed,
                  tl.phase === 'celebrating',
                  isNinjaAsset(runner.meta),
                );
              } else if (isMonsterAsset(runner.meta)) {
                const mp = computeMonsterStompPose(clockElapsed, liveSpellSpeed, hashPhaseSeed(runner.meta.id), null);
                if (runner.rig.limbs.length >= 4) {
                  runner.rig.limbs[0].rotation.x = mp.legLX;
                  runner.rig.limbs[1].rotation.x = mp.legRX;
                  runner.rig.limbs[2].rotation.x = mp.armLX;
                  runner.rig.limbs[3].rotation.x = mp.armRX;
                }
                runner.rig.bodyGroup.position.y = mp.bodyY;
                runner.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
              } else if (runner.meta.interaction === 'character') {
                const amp = liveSpellSpeed > 0.25 ? 0.62 : 0.04;
                runner.rig.limbs.forEach((l, i) => {
                  l.rotation.x = Math.sin(clockElapsed * 10 + i * Math.PI) * amp;
                });
                runner.rig.bodyGroup.position.y = liveSpellSpeed > 0.25 ? Math.abs(Math.sin(clockElapsed * 10)) * 0.12 : 0;
                runner.rig.bodyGroup.rotation.set(0, 0, 0);
              } else if (elev.isAirborne) {
                const yawRate = shortestAngleDelta(spellingSmoothYaw, sp.rotationY);
                const am = computeAircraftMotion({
                  assetId: runner.meta.assetId,
                  speed: liveSpellSpeed,
                  basePitch: 0,
                  baseRoll: -Math.max(-0.42, Math.min(0.42, yawRate * 0.85)),
                  isFlown: true,
                  altitudeAboveGround: elev.y - gy,
                  clockSec: clockElapsed,
                  phaseSeed: hashPhaseSeed(runner.meta.id),
                });
                runner.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
                runner.rig.bodyGroup.position.y = am.hoverOffsetY;
              } else if (runner.meta.assetId === 'kapal_laut') {
                const bm = computeBoatMotion({
                  speed: liveSpellSpeed,
                  basePitch: 0,
                  baseRoll: 0,
                  clockSec: clockElapsed,
                  phaseSeed: hashPhaseSeed(runner.meta.id),
                });
                runner.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
                runner.rig.bodyGroup.position.y = bm.heaveY;
              } else {
                // Sample real terrain slope to gently pitch/roll vehicle over hills!
                const gAhead = sampleWorldGround(cur.terrain, objs, sp.x + fX * 1.8, sp.z + fZ * 1.8);
                const gBack = sampleWorldGround(cur.terrain, objs, sp.x - fX * 1.8, sp.z - fZ * 1.8);
                const gRight = sampleWorldGround(cur.terrain, objs, sp.x + rX * 1.2, sp.z + rZ * 1.2);
                const gLeft = sampleWorldGround(cur.terrain, objs, sp.x - rX * 1.2, sp.z - rZ * 1.2);
                const targetPitch = Math.atan2(gAhead - gBack, 3.6);
                const yawRate = shortestAngleDelta(spellingSmoothYaw, sp.rotationY);
                const targetRoll = Math.atan2(gLeft - gRight, 2.4) * 0.65 - Math.max(-0.18, Math.min(0.18, yawRate * 0.32));
                runner.rig.bodyGroup.rotation.x += (targetPitch - runner.rig.bodyGroup.rotation.x) * (1 - Math.exp(-8 * dt));
                runner.rig.bodyGroup.rotation.z += (targetRoll - runner.rig.bodyGroup.rotation.z) * (1 - Math.exp(-8 * dt));
              }

              runner.shadowDisc.position.set(sp.x, gy + 0.05, sp.z);
              const runnerDyn = dynMap.get(runner.meta.id);
              if (runnerDyn) {
                runnerDyn.position = { x: sp.x, y: elev.y, z: sp.z };
                runnerDyn.rotationY = spellingSmoothYaw;
                runnerDyn.speed = liveSpellSpeed;
              }
              spellingEngineCandidate = {
                assetId: runner.meta.assetId,
                soundClass: runner.meta.soundClass ?? 'truck',
                speedAbs: liveSpellSpeed,
                maxSpeed: Math.max(5, runner.meta.maxSpeed || 18),
                isCharacter: runner.meta.interaction === 'character' || runner.meta.interaction === 'animal',
              };
              if (
                (runner.meta.interaction === 'character' || runner.meta.interaction === 'animal') &&
                !cur.runSettings.paused &&
                tl.phase !== 'celebrating'
              ) {
                cur.audioEngine.tickMovementStep(
                  runner.meta.assetId,
                  liveSpellSpeed,
                  Math.max(5, runner.meta.maxSpeed || 10),
                  clockElapsed,
                );
              }
              if (tl.phase !== 'celebrating' && !cur.runSettings.paused) {
                const spellWheelR = resolveVehicleProfile(runner.meta.assetId).wheelRadius;
                runner.rig.wheels.forEach((w) => { w.rotation.x -= (spellingLayout!.speedMs * dt) / spellWheelR; });
                if (clockElapsed - spellingLastTrailDust > 0.14) {
                  spellingLastTrailDust = clockElapsed;
                  const nextCol = spellingLayout.letters[tl.nextLetterIndex]?.color ?? '#facc15';
                  spawnBurst(new THREE.Vector3(sp.x - fX * (runner.meta.interaction === 'character' ? 0.6 : 2.4), gy + (runner.meta.interaction === 'character' ? 0.14 : 0.35), sp.z - fZ * (runner.meta.interaction === 'character' ? 0.6 : 2.4)), nextCol, 2);
                }
              }
            }

            // Animate target highlight ring under the next upcoming letter
            if (spellingTargetRing) {
              const tgt = spellingLayout.letters[tl.nextLetterIndex];
              if (tgt) {
                spellingTargetRing.visible = true;
                const pulse = 1 + Math.sin(clockElapsed * 6) * 0.14;
                spellingTargetRing.scale.set(pulse, pulse, 1);
                spellingTargetRing.position.set(tgt.x, spellingLetterRigs[tl.nextLetterIndex]?.y + 0.22, tgt.z);
              } else {
                spellingTargetRing.visible = false;
              }
            }

            // Trigger letter smash flying launch + voice + confetti EXACTLY as each letter is hit!
            // When Karakter Roblox is the runner, launch a Bazoka Blok rocket from range so it NEVER rams the block!
            if (runner?.meta.assetId === 'roblox_avatar' && tl.phase !== 'celebrating' && !cur.runSettings.paused) {
              const nextIdx = tl.nextLetterIndex;
              const lrNext = spellingLetterRigs[nextIdx];
              if (lrNext && !lrNext.fly) {
                const origin = runner.rig.root.position;
                // Friendly educational hit pop & voice (no war rocket/explosion SFX!)
                if (!spellingBlastedSet.has(nextIdx) && tl.secToNextLetter <= 0.36) {
                  spellingBlastedSet.add(nextIdx);
                  const blastPt = new THREE.Vector3(lrNext.x, lrNext.y + 1.85, lrNext.z);
                  const awayDir = blastPt.clone().sub(origin).setY(0).normalize();
                  lrNext.fly = {
                    vx: awayDir.x * 13.5 + (Math.random() - 0.5) * 3.2,
                    vy: 15.5,
                    vz: awayDir.z * 13.5 + (Math.random() - 0.5) * 3.2,
                    yOff: 0.12,
                    spinX: 8.5,
                    spinZ: 7.2,
                    active: true,
                    hideAt: clockElapsed + 2.4,
                  };
                  spawnBurst(blastPt, lrNext.color, 30);
                  cur.audioEngine.playLetterVoice(lrNext.letter, spellCfg.voiceLang);
                  cameraShake = Math.max(cameraShake, 0.14);
                }
              }
            }

            while (spellingLastHitCount < tl.hitCount) {
              const idx = spellingLastHitCount;
              spellingLastHitCount += 1;
              if (spellingBlastedSet.has(idx)) {
                continue; // Already destroyed cleanly by Roblox's Bazoka Blok rocket!
              }
              const lr = spellingLetterRigs[idx];
              if (lr && !lr.fly) {
                lr.fly = {
                  vx: 11 + (Math.random() - 0.5) * 3,
                  vy: 13.5,
                  vz: (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 4),
                  yOff: 0.1,
                  spinX: 7.5,
                  spinZ: 6.2,
                  active: true,
                  hideAt: clockElapsed + 2.4,
                };
                spawnBurst(new THREE.Vector3(lr.x, lr.y + 2.0, lr.z), lr.color, 26);
                cur.audioEngine.playLetterVoice(lr.letter, spellCfg.voiceLang);
              }
            }

            // Animate flying spelling letter blocks
            spellingLetterRigs.forEach((lr) => {
              if (!lr.fly || !lr.fly.active) return;
              lr.fly.vy -= 21 * dt;
              lr.fly.yOff += lr.fly.vy * dt;
              lr.rig.root.position.x += lr.fly.vx * dt;
              lr.rig.root.position.z += lr.fly.vz * dt;
              lr.rig.root.position.y = lr.y + Math.max(0, lr.fly.yOff);
              lr.rig.bodyGroup.rotation.x += lr.fly.spinX * dt;
              lr.rig.bodyGroup.rotation.z += lr.fly.spinZ * dt;
              if (clockElapsed >= lr.fly.hideAt) {
                lr.rig.root.visible = false;
                lr.fly.active = false;
              }
            });

            // Word completion celebration: fanfare + full word speech + rainbow sky + bubbles + confetti + fireworks + CTA!
            if (tl.phase === 'celebrating' && !spellingCelebrated) {
              spellingCelebrated = true;
              riderCelebrateTimer = 4.6;
              const activeLang: GlobalLangCode = cur.globalLang ?? (spellCfg.voiceLang === 'id' ? 'id' : 'en');
              const isBday = Boolean(cur.birthdaySettings?.active);
              if (spellingFocusEntry) {
                triggerPartyEffects(spellingFocusEntry.rig.root.position, true);
              }
              if (isBday) {
                const fwCenter = birthdayGroup.visible
                  ? birthdayGroup.position.clone()
                  : spellingFocusEntry?.rig.root.position.clone() ?? new THREE.Vector3();
                triggerGrandFireworks(fwCenter);
                cur.audioEngine.playBirthdaySongChime();
                cur.onBirthdayFinale?.(spellingLayout.word);
                const ctaLine = GLOBAL_LANGUAGES[activeLang].ctaNameRequest;
                window.setTimeout(() => {
                  propsRef.current.onDriverCta?.(ctaLine);
                  propsRef.current.audioEngine.playCtaVoice(ctaLine, activeLang);
                }, 1600);
              } else {
                cur.audioEngine.playWordVoice(spellingLayout.word, spellCfg.voiceLang);
                const ctaLine = GLOBAL_LANGUAGES[activeLang].ctaNameRequest;
                window.setTimeout(() => {
                  propsRef.current.onDriverCta?.(ctaLine);
                }, 900);
              }
            }

            // Emit throttled Word Builder HUD state (~10Hz)
            if (clockElapsed - spellingLastHudEmit > 0.09) {
              spellingLastHudEmit = clockElapsed;
              cur.onSpellingHud?.({
                word: spellingLayout.word,
                wordIndex: spellingWordIdx,
                totalWords: spellingWordsCount,
                hitCount: tl.hitCount,
                nextLetterIndex: tl.nextLetterIndex,
                secToNextLetter: tl.secToNextLetter,
                phase: tl.phase,
                colors: spellingLayout.letters.map((l) => l.color),
                archetypeLabel: spellingLayout.archetypeLabel,
              });
            }

            // Automatically loop to next comma-separated word (ARKA -> CAVA -> SHANON -> BUDI -> ARKA!)
            if (tl.finishedWord) {
              const nextIdx = (spellingWordIdx + 1) % Math.max(1, spellingWordsCount);
              cur.onSpellingWordIndex?.(nextIdx);
              rebuildSpellingLane({ ...spellCfg, wordIndex: nextIdx }, cur.terrain, objs);
            }
          }
        } else if (spellingBuildKey !== '') {
          clearSpellingScene();
          cur.onSpellingHud?.(null);
        }

        // Reset RUN path distance whenever RUN transitions from stopped -> active so it ALWAYS starts at Waypoint #1!
        if (cur.runSettings.active && !prevRunActive) {
          runDistMap.clear();
          const tourObj = resolveTourMainActor(cur.objects, cur.spelling?.tourActorId);
          if (tourObj && rigMap.has(tourObj.id) && cur.spelling?.tourActorId) {
            activeControlId = tourObj.id;
          }
        }
        prevRunActive = cur.runSettings.active;

        // Automatic "Find It!" quiz seeker: drives/walks/flies the active runner straight to the highlighted target
        const quizTargetObjId = cur.quizTargetId ?? null;
        const quizAutoActiveNow = Boolean(
          activeModeProfile.id === 'edu_quiz' &&
          cur.mode === 'play' &&
          quizTargetObjId &&
          !spellingActiveNow &&
          !cur.battleSettings?.active &&
          !cur.runSettings.paused,
        );
        if (!quizTargetObjId) {
          quizHitSentForId = null;
        }
        if (quizAutoActiveNow && quizTargetObjId) {
          const tourObj = resolveTourMainActor(cur.objects, cur.spelling?.tourActorId);
          const runnerId =
            (tourObj && rigMap.has(tourObj.id) ? tourObj.id : null) ??
            (activeControlId && rigMap.has(activeControlId) ? activeControlId : null);
          const runner = runnerId ? rigMap.get(runnerId) : undefined;
          const targetEntry = rigMap.get(quizTargetObjId);
          if (runner && targetEntry) {
            activeControlId = runner.meta.id;
            const waitingForNext = quizHitSentForId === quizTargetObjId;
            const rRad = Math.max(runner.meta.halfExtents.x, runner.meta.halfExtents.z, 1.0) * runner.meta.scale;
            const tRad = Math.max(targetEntry.meta.halfExtents.x, targetEntry.meta.halfExtents.z, 1.0) * targetEntry.meta.scale;
            const hitRadius = rRad + tRad + 1.1;
            const cruiseSpeed = Math.max(10, Math.min(20, cur.runSettings.speed || 13));
            const step = stepQuizAutoSeek({
              runnerX: runner.rig.root.position.x,
              runnerZ: runner.rig.root.position.z,
              runnerYaw: runner.rig.root.rotation.y,
              targetX: targetEntry.rig.root.position.x,
              targetZ: targetEntry.rig.root.position.z,
              hitRadius,
              cruiseSpeed: waitingForNext ? 0 : cruiseSpeed,
              dt,
              clockSec: clockElapsed,
            });
            const nextX = waitingForNext
              ? runner.rig.root.position.x
              : Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, step.x));
            const nextZ = waitingForNext
              ? runner.rig.root.position.z
              : Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, step.z));
            const baseGy = sampleWorldGround(cur.terrain, objs, nextX, nextZ);
            const runElev = resolveActorSurfaceY({
              assetId: runner.meta.assetId,
              interaction: runner.meta.interaction,
              baseGroundY: baseGy,
              basePosY: runner.meta.position.y,
              waterVisible: waterMesh.visible,
              waterBaseY: activeBiomeWaterBaseY,
              clockSec: clockElapsed,
              phaseSeed: hashPhaseSeed(runner.meta.id),
              mode: 'play',
            });
            const gy = runElev.y;
            const activeSpd = waitingForNext ? 0 : step.speed;
            runner.rig.root.position.set(nextX, gy, nextZ);
            runner.rig.root.rotation.y = waitingForNext ? runner.rig.root.rotation.y : step.yaw;
            runner.shadowDisc.position.set(nextX, baseGy + 0.04, nextZ);
            const prevDyn = dynMap.get(runner.meta.id);
            dynMap.set(runner.meta.id, {
              position: { x: nextX, y: gy, z: nextZ },
              rotationY: runner.rig.root.rotation.y,
              speed: activeSpd,
              steerAngle: 0,
              wheelSpin: (prevDyn?.wheelSpin ?? 0) + activeSpd * dt,
              pitch: 0,
              roll: 0,
              verticalVel: 0,
            });
            if (activeSpd > 0.1) {
              autoRunEngineMovers.push({
                assetId: runner.meta.assetId,
                soundClass: runner.meta.soundClass ?? 'sedan',
                speedAbs: activeSpd,
                maxSpeed: Math.max(5, runner.meta.maxSpeed || cruiseSpeed),
                isCharacter: runner.meta.interaction === 'character' || runner.meta.interaction === 'animal',
              });
              if (runner.meta.interaction === 'character' && cur.mode === 'play' && !cur.runSettings.paused) {
                cur.audioEngine.tickMovementStep(
                  runner.meta.assetId,
                  activeSpd,
                  Math.max(5, runner.meta.maxSpeed || 12),
                  clockElapsed,
                );
              }
            }
            if (runElev.isAirborne) {
              const am = computeAircraftMotion({
                assetId: runner.meta.assetId,
                speed: activeSpd,
                basePitch: 0,
                baseRoll: 0,
                isFlown: true,
                altitudeAboveGround: gy - baseGy,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(runner.meta.id),
              });
              runner.rig.propellers.forEach((pr, idx) => {
                const rate = idx === 0 ? am.mainPropRate : am.tailPropRate || am.mainPropRate;
                if (runner.meta.assetId === 'helicopter' && idx === 0) {
                  pr.rotation.y += dt * rate;
                } else {
                  pr.rotation.z += dt * rate;
                }
              });
              runner.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
              runner.rig.bodyGroup.position.y = am.hoverOffsetY;
            } else if (runner.meta.assetId === 'kapal_laut') {
              const bm = computeBoatMotion({
                speed: activeSpd,
                basePitch: 0,
                baseRoll: 0,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(runner.meta.id),
              });
              runner.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
              runner.rig.bodyGroup.position.y = bm.heaveY;
            } else if (runner.meta.interaction === 'vehicle') {
              const rNorm = sampleTerrainNormal(cur.terrain, nextX, nextZ);
              const ch = stepVehicleChassis(getChassisState(runner.meta.id), {
                assetId: runner.meta.assetId,
                speed: activeSpd,
                yaw: runner.rig.root.rotation.y,
                groundY: gy,
                normal: rNorm,
                targetSteer: 0,
                clockSec: clockElapsed,
                dt,
                phaseSeed: hashPhaseSeed(runner.meta.id),
              });
              runner.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
              runner.rig.bodyGroup.position.y = ch.bodyOffsetY;
              runner.rig.wheels.forEach((w) => {
                w.rotation.x -= ch.wheelDelta;
              });
            }
            if (isHeroCharacter(runner.meta)) {
              animateRobloxWalkPose(runner.rig, runner.meta.id, activeSpd, false, isNinjaAsset(runner.meta));
            }
            if (step.arrived && quizHitSentForId !== quizTargetObjId) {
              quizHitSentForId = quizTargetObjId;
              if (targetEntry.meta.interaction === 'destructible') {
                triggerSmashLaunch(quizTargetObjId, step.dirX, step.dirZ, Math.max(16, cruiseSpeed), false, true);
              } else if (targetEntry.meta.interaction === 'animal') {
                knockbackMap.set(quizTargetObjId, {
                  vx: step.dirX * 10,
                  vy: 9.5,
                  vz: step.dirZ * 10,
                  yOff: 0,
                  spinX: 6.5,
                  spinZ: 4.5,
                  recoverAt: clockElapsed + 2.2,
                  cooldownUntil: clockElapsed + 3.0,
                });
                spawnBurst(targetEntry.rig.root.position, '#fef08a', 14);
                cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
                triggerPartyEffects(targetEntry.rig.root.position, true);
                cur.onQuizHit?.(quizTargetObjId);
              } else {
                cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
                triggerPartyEffects(targetEntry.rig.root.position, true);
                cur.onQuizHit?.(quizTargetObjId);
              }
            }
          }
        }

        // Autonomous RUN waypoint driving (paused cleanly while dedicated Word Spelling Track or Quiz Auto-Seek runs)
        const otherVehiclesMovePref = cur.runSettings.autoTraffic ?? true;
        if (!spellingActiveNow && !quizAutoActiveNow && cur.runSettings.active && !cur.runSettings.paused) {
          rigMap.forEach((entry, id) => {
            if (entry.meta.waypoints.length < 2) return;
            const isChosenTourActor = Boolean(cur.spelling?.tourActorId && id === cur.spelling.tourActorId);
            if (!otherVehiclesMovePref && !entry.meta.isMainVehicle && !isChosenTourActor) {
              const ds = dynMap.get(id);
              if (ds) ds.speed = 0;
              return;
            }
            // Smooth target speed & wash wiggle envelope (no brick-wall stop/jump!)
            let boothSpeedMult = 1;
            let isWashingNow = false;
            let washWiggleEnv = 0;
            paintTunnelStateMap.forEach((bst, bkey) => {
              if (!bkey.startsWith(`${id}:`)) return;
              if (bst.phase === 'washing') {
                boothSpeedMult = 0;
                isWashingNow = true;
                const wDur = Math.max(1.2, cur.colorTunnelSettings?.washDurationSec ?? 2.3);
                const wT = Math.max(0, Math.min(1, (clockElapsed - bst.phaseStartedAt) / wDur));
                washWiggleEnv = Math.sin(wT * Math.PI);
              } else if (bst.phase === 'showcase') {
                boothSpeedMult = Math.min(boothSpeedMult, 0.22);
              }
            });
            const targetSpeed = cur.runSettings.speed * boothSpeedMult;
            const prevSmoothSpd = runSmoothSpeedMap.get(id) ?? targetSpeed;
            const accelRate = targetSpeed < prevSmoothSpd ? 6.0 : 3.6;
            const effectiveSpeed = prevSmoothSpd + (targetSpeed - prevSmoothSpd) * (1 - Math.exp(-accelRate * dt));
            runSmoothSpeedMap.set(id, Math.abs(effectiveSpeed) < 0.04 && targetSpeed === 0 ? 0 : effectiveSpeed);

            const prevDist = runDistMap.get(id) ?? 0;
            const nextDist = prevDist + effectiveSpeed * dt;
            const sample = sampleWaypointPath(entry.meta.waypoints, nextDist, cur.runSettings.loop);
            runDistMap.set(id, sample.finished && !cur.runSettings.loop ? prevDist : nextDist);

            // Shortest-angle damped steering yaw so car glides seamlessly around every curve
            const prevYaw = runSmoothYawMap.get(id);
            let smoothYaw = sample.rotationY;
            if (prevYaw !== undefined) {
              const yawDiff = Math.atan2(Math.sin(sample.rotationY - prevYaw), Math.cos(sample.rotationY - prevYaw));
              const yawDamp = 1 - Math.exp(-9.5 * dt);
              smoothYaw = prevYaw + yawDiff * yawDamp;
            }
            runSmoothYawMap.set(id, smoothYaw);

            const baseGy = sampleWorldGround(cur.terrain, objs, sample.x, sample.z);
            const runElev = resolveActorSurfaceY({
              assetId: entry.meta.assetId,
              interaction: entry.meta.interaction,
              baseGroundY: baseGy,
              basePosY: entry.meta.position.y,
              waterVisible: waterMesh.visible,
              waterBaseY: activeBiomeWaterBaseY,
              clockSec: clockElapsed,
              phaseSeed: hashPhaseSeed(id),
              mode: 'run',
            });
            const gy = runElev.y;
            entry.rig.root.position.set(sample.x, gy, sample.z);
            entry.rig.root.rotation.y = smoothYaw;
            entry.shadowDisc.position.set(sample.x, baseGy + 0.04, sample.z);
            const activeSpd = sample.finished && !cur.runSettings.loop ? 0 : effectiveSpeed;
            if (runElev.isAirborne) {
              const am = computeAircraftMotion({
                assetId: entry.meta.assetId,
                speed: activeSpd,
                basePitch: 0,
                baseRoll: 0,
                isFlown: true,
                altitudeAboveGround: gy - baseGy,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
              entry.rig.bodyGroup.position.y = am.hoverOffsetY;
            } else if (entry.meta.assetId === 'kapal_laut') {
              const bm = computeBoatMotion({
                speed: activeSpd,
                basePitch: 0,
                baseRoll: 0,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
              entry.rig.bodyGroup.position.y = bm.heaveY;
            } else if (entry.meta.interaction === 'vehicle') {
              const rNorm = sampleTerrainNormal(cur.terrain, sample.x, sample.z);
              const ch = stepVehicleChassis(getChassisState(id), {
                assetId: entry.meta.assetId,
                speed: activeSpd,
                yaw: sample.rotationY,
                groundY: gy,
                normal: rNorm,
                targetSteer: 0,
                clockSec: clockElapsed,
                dt,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
              entry.rig.bodyGroup.position.y = ch.bodyOffsetY;
              entry.rig.wheels.forEach((w) => {
                w.rotation.x -= ch.wheelDelta;
              });
            } else {
              const wr = resolveVehicleProfile(entry.meta.assetId).wheelRadius;
              entry.rig.wheels.forEach((w) => {
                w.rotation.x -= (activeSpd * dt) / wr;
              });
            }
            if (isWashingNow && washWiggleEnv > 0.01) {
              // Gentle eased scrub bounce & wiggle while the booth rollers wash & repaint the car
              entry.rig.bodyGroup.rotation.z += Math.sin(clockElapsed * 14) * 0.042 * washWiggleEnv;
              entry.rig.bodyGroup.position.y += Math.abs(Math.sin(clockElapsed * 9)) * 0.13 * washWiggleEnv;
            }
            if (isHeroCharacter(entry.meta)) {
              animateRobloxWalkPose(entry.rig, id, activeSpd, false, isNinjaAsset(entry.meta));
              const isEduModeRun =
                Boolean(cur.quizBanner) ||
                Boolean(cur.colorTunnelSettings?.active) ||
                cur.activeStudioSubMode === 'spell' ||
                cur.activeStudioSubMode === 'az' ||
                cur.activeStudioSubMode === 'shapes' ||
                cur.activeStudioSubMode === 'colors' ||
                cur.activeStudioSubMode === 'quiz';
              // Auto-fire weapon only outside Education modes so learning stays calm & distraction-free!
              const lastBaz = weaponCooldownMap.get(id) ?? -99;
              if (!isEduModeRun && activeSpd > 0.5 && clockElapsed - lastBaz >= 0.65) {
                const fX = -Math.sin(sample.rotationY);
                const fZ = -Math.cos(sample.rotationY);
                let bestTgt: { oid: string; pos: THREE.Vector3; dist: number } | null = null;
                rigMap.forEach((cand, cid) => {
                  if (cid === id || brokenSet.has(cid) || smashFlyMap.has(cid) || !cand.rig.root.visible) return;
                  if (cand.meta.interaction !== 'destructible') return;
                  const lastHit = robloxRunTargetCooldownMap.get(cid) ?? -99;
                  if (clockElapsed - lastHit < 2.2) return;
                  const dx = cand.rig.root.position.x - sample.x;
                  const dz = cand.rig.root.position.z - sample.z;
                  const dist = Math.hypot(dx, dz);
                  if (dist < 2.5 || dist > 22) return;
                  const dot = (dx * fX + dz * fZ) / dist;
                  if (dot < 0.62) return;
                  if (!bestTgt || dist < bestTgt.dist) {
                    bestTgt = { oid: cid, pos: cand.rig.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), dist };
                  }
                });
                if (bestTgt) {
                  const chosen = bestTgt as { oid: string; pos: THREE.Vector3; dist: number };
                  weaponCooldownMap.set(id, clockElapsed);
                  robloxRunTargetCooldownMap.set(chosen.oid, clockElapsed);
                  const bazSpec = getWeaponForObject(entry.meta);
                  if (bazSpec.mode === 'melee_slash') {
                    ninjaSlashMap.set(id, { startedAt: clockElapsed, duration: 0.34, flip: Math.random() < 0.5 });
                    weaponFx.spawnCrossSlash(chosen.pos, sample.rotationY, 4.4, '#ff4d00', 0.38, false);
                    const isEntryEduActor = Boolean(
                      entry.meta.isMainVehicle || (cur.spelling?.tourActorId && entry.meta.id === cur.spelling.tourActorId),
                    );
                    triggerSmashLaunch(chosen.oid, fX, fZ, Math.max(18, activeSpd * 1.4), false, isEntryEduActor);
                    cur.audioEngine.playWeaponFire(bazSpec.weaponId);
                  } else {
                    robloxRecoilUntilMap.set(id, clockElapsed + 0.3);
                    const rX = Math.cos(sample.rotationY);
                    const rZ = -Math.sin(sample.rotationY);
                    const muzzlePos = new THREE.Vector3(sample.x + rX * 0.78 + fX * 2.15, gy + 2.12, sample.z + rZ * 0.78 + fZ * 2.15);
                    const backPos = new THREE.Vector3(sample.x + rX * 0.78 - fX * 1.45, gy + 2.08, sample.z + rZ * 0.78 - fZ * 1.45);
                    const dir = chosen.pos.clone().sub(muzzlePos).normalize();
                    weaponFx.spawnProjectile(muzzlePos, dir.multiplyScalar(Math.max(40, bazSpec.speed)), bazSpec, id, null);
                    cur.audioEngine.playWeaponFire(bazSpec.weaponId);
                    realisticVfx.emitFlame(muzzlePos, 1.15, 0.7);
                    realisticVfx.emitSmoke(muzzlePos, '#e2e8f0', 4, 1.1, 0.5);
                    realisticVfx.emitFlame(backPos, 1.0, 0.55);
                    realisticVfx.emitSmoke(backPos, '#94a3b8', 5, 1.3, 0.6);
                  }
                }
              }
            } else if (isMonsterAsset(entry.meta)) {
              const mp = computeMonsterStompPose(clockElapsed, activeSpd, hashPhaseSeed(id), null);
              if (entry.rig.limbs.length >= 4) {
                entry.rig.limbs[0].rotation.x = mp.legLX;
                entry.rig.limbs[1].rotation.x = mp.legRX;
                entry.rig.limbs[2].rotation.x = mp.armLX;
                entry.rig.limbs[3].rotation.x = mp.armRX;
              }
              entry.rig.bodyGroup.position.y = mp.bodyY;
              entry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
            } else if (entry.meta.interaction === 'character') {
              const amp = activeSpd > 0.25 ? 0.6 : 0.04;
              entry.rig.limbs.forEach((l, i) => {
                l.rotation.x = Math.sin(clockElapsed * 10 + i * Math.PI) * amp;
              });
            }
            const ds = dynMap.get(id);
            if (ds) {
              ds.position = { x: sample.x, y: gy, z: sample.z };
              ds.rotationY = sample.rotationY;
              ds.speed = activeSpd;
            }
            if (activeSpd > 0.1) {
              autoRunEngineMovers.push({
                assetId: entry.meta.assetId,
                soundClass: entry.meta.soundClass ?? 'sedan',
                speedAbs: activeSpd,
                maxSpeed: Math.max(5, entry.meta.maxSpeed || 20),
                isCharacter: entry.meta.interaction === 'character' || entry.meta.interaction === 'animal',
              });
              if (entry.meta.interaction === 'character' && cur.mode === 'play' && !cur.runSettings.paused) {
                cur.audioEngine.tickMovementStep(
                  entry.meta.assetId,
                  activeSpd,
                  Math.max(5, entry.meta.maxSpeed || 12),
                  clockElapsed,
                );
              }
            }
          });

          // Collisions for autonomous RUN vehicles (EVERYTHING hit flies/breaks, trees topple & regrow!)
          rigMap.forEach((actor, aid) => {
            if (actor.meta.waypoints.length < 2) return;
            const aRad = Math.max(actor.meta.halfExtents.x, actor.meta.halfExtents.z) * 0.72 * actor.meta.scale;
            rigMap.forEach((other, oid) => {
              if (oid === aid || brokenSet.has(oid) || smashFlyMap.has(oid) || !other.rig.root.visible) return;
              if (other.meta.assetId === 'ring_gate') {
                const cdKey = `${aid}:${oid}`;
                const lastPass = gateCooldownMap.get(cdKey) ?? -99;
                if (clockElapsed - lastPass > 4.0) {
                  const dist = actor.rig.root.position.distanceTo(other.rig.root.position);
                  if (dist < 4.5 * other.meta.scale) {
                    gateCooldownMap.set(cdKey, clockElapsed);
                    gateCount += 1;
                    triggerPartyEffects(other.rig.root.position, true);
                    cur.audioEngine.playGateDing();
                  }
                }
              } else if (other.meta.assetId === 'color_tunnel') {
                handleColorTunnelPass(actor, other);
              } else if (other.meta.assetId === 'color_garage') {
                handleColorGaragePass(actor, other);
              } else if (handlePlaygroundInteraction(actor, other, cur.runSettings.speed)) {
                return;
              } else if (isTreeAsset(other.meta.assetId)) {
                if (treeToppleMap.has(oid)) return;
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  1.05 * other.meta.scale,
                );
                if (hit.colliding) {
                  triggerTreeTopple(oid, hit.nx, hit.nz, cur.runSettings.speed);
                }
              } else if (other.meta.interaction === 'destructible') {
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding) {
                  const isEduModeHit =
                    Boolean(cur.quizBanner) ||
                    Boolean(cur.colorTunnelSettings?.active) ||
                    cur.activeStudioSubMode === 'spell' ||
                    cur.activeStudioSubMode === 'az' ||
                    cur.activeStudioSubMode === 'shapes' ||
                    cur.activeStudioSubMode === 'colors' ||
                    cur.activeStudioSubMode === 'quiz';
                  if (actor.meta.assetId === 'roblox_avatar' && !isEduModeHit) {
                    const bPt = other.rig.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
                    realisticVfx.emitExplosionPlume(bPt);
                    weaponFx.spawnWave(bPt, 8.2, 0.5, '#ef4444');
                    cur.audioEngine.playExplosion(0.58);
                  }
                  const isActorEdu = Boolean(
                    actor.meta.isMainVehicle || (cur.spelling?.tourActorId && actor.meta.id === cur.spelling.tourActorId),
                  );
                  triggerSmashLaunch(oid, hit.nx, hit.nz, Math.max(18, cur.runSettings.speed), false, isActorEdu);
                }
              } else if (other.meta.interaction === 'dynamic') {
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  other.meta.halfExtents.x * other.meta.scale,
                );
                if (hit.colliding) {
                  const impulse = Math.max(9.5, cur.runSettings.speed * 1.65);
                  const prev = ballVelMap.get(oid);
                  ballVelMap.set(oid, {
                    vx: hit.nx * impulse,
                    vy: Math.max(prev?.vy ?? 0, 7.2),
                    vz: hit.nz * impulse,
                    yOff: prev?.yOff ?? 0,
                  });
                  other.rig.root.position.x += hit.nx * hit.overlap;
                  other.rig.root.position.z += hit.nz * hit.overlap;
                  spawnBurst(other.rig.root.position, other.meta.color, 8);
                  if (
                    actor.meta.isMainVehicle ||
                    (cur.spelling?.tourActorId && actor.meta.id === cur.spelling.tourActorId)
                  ) {
                    const lastVoice = ballVoiceCooldownMap.get(oid) ?? -99;
                    if (clockElapsed - lastVoice > 1.1) {
                      ballVoiceCooldownMap.set(oid, clockElapsed);
                      const shapeLang = cur.globalLang === 'id' || cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
                      cur.audioEngine.playShapeVoice('sphere', shapeLang);
                      cur.onShapeHit?.('Sphere', other.meta.color);
                    } else {
                      cur.audioEngine.playBoing();
                    }
                  }
                }
              } else if (other.meta.interaction === 'character' || other.meta.interaction === 'animal') {
                const kbPrev = knockbackMap.get(oid);
                if (kbPrev && clockElapsed < kbPrev.cooldownUntil) return;
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding) {
                  const kick = Math.max(10, cur.runSettings.speed * 1.5);
                  knockbackMap.set(oid, {
                    vx: hit.nx * kick,
                    vy: 10.2,
                    vz: hit.nz * kick,
                    yOff: 0,
                    spinX: (Math.random() > 0.5 ? 1 : -1) * 7.8,
                    spinZ: (Math.random() - 0.5) * 6.5,
                    recoverAt: clockElapsed + 2.4,
                    cooldownUntil: clockElapsed + 3.2,
                  });
                  spawnBurst(other.rig.root.position, '#fef08a', 10);
                  if (
                    actor.meta.isMainVehicle ||
                    (cur.spelling?.tourActorId && actor.meta.id === cur.spelling.tourActorId)
                  ) {
                    if (other.meta.interaction === 'animal') {
                      if (cur.quizTargetId && oid === cur.quizTargetId) {
                        cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
                        triggerPartyEffects(other.rig.root.position, true);
                        cur.onQuizHit?.(oid);
                      } else {
                        const aniInfo = getAnimalEduInfo(other.meta.assetId);
                        if (aniInfo) {
                          cur.audioEngine.playAnimalVoice(other.meta.assetId, cur.spelling?.voiceLang ?? 'en');
                          cur.onAnimalHit?.(other.meta.assetId);
                        } else {
                          cur.audioEngine.playCartoonScream('animal');
                        }
                      }
                    } else {
                      cur.audioEngine.playCartoonScream('human');
                    }
                  }
                }
              } else if (isSolidObstacle(other.meta)) {
                const hit = computeCirclePush(
                  actor.rig.root.position,
                  aRad,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.72 * other.meta.scale,
                );
                if (hit.colliding) {
                  const isHeavy = isHeavyStructure(other.meta.assetId);
                  const isActorEdu = Boolean(
                    actor.meta.isMainVehicle || (cur.spelling?.tourActorId && actor.meta.id === cur.spelling.tourActorId),
                  );
                  triggerSmashLaunch(oid, hit.nx, hit.nz, cur.runSettings.speed, isHeavy, isActorEdu);
                }
              }
            });
            collideActorWithWorldProps(
              actor.rig.root.position,
              aRad,
              cur.runSettings.speed,
              isHeroCharacter(actor.meta),
              (dx, dz) => {
                actor.rig.root.position.x += dx;
                actor.rig.root.position.z += dz;
              },
              () => {},
            );
          });
        }

        // Main vehicle ID used to restrict camera shake strictly to main vehicle crashes
        const primaryVehicleId =
          cur.objects.find((o) => o.isMainVehicle)?.id ?? null;

        // Autonomous traffic & fire damage helper
        const applyVehicleFireDamage = (vid: string, deltaDmg: number) => {
          const entry = rigMap.get(vid);
          if (!entry || (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'aircraft')) return;
          const { next, justCaughtFire, justExploded } = applyDamageTick(
            fireStateMap.get(vid),
            deltaDmg,
            clockElapsed,
          );
          fireStateMap.set(vid, next);
          damageMap.set(vid, next.damage);

          if (justCaughtFire) {
            realisticVfx.emitFlame(entry.rig.root.position, 1.35, 1.1);
            realisticVfx.emitSmoke(entry.rig.root.position, '#272b33', 4, 1.2, 0.65);
            realisticVfx.emitSparks(entry.rig.root.position, 12, 1.0);
            const sc = scorchPool[scorchIdx++ % scorchPool.length];
            const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
            sc.mesh.position.set(entry.rig.root.position.x, gy + 0.06, entry.rig.root.position.z);
            sc.mesh.scale.setScalar(0.95);
            sc.mesh.visible = true;
            sc.mat.opacity = 0.72;
            sc.life = 16;
            lastCrashSpot = { x: entry.rig.root.position.x, z: entry.rig.root.position.z, at: clockElapsed };
            cur.audioEngine.playFireCrackle();
            if (!cur.battleSettings?.active) {
              cur.onPlaygroundEvent?.('fire', `${entry.meta.name} TERBAKAR!`, '#f97316');
            }
          }
          if (justExploded) {
            // Cinematic volumetric fireball + billowing dark soot + hot spark shower + debris + shockwave + slow-mo!
            realisticVfx.emitExplosionPlume(entry.rig.root.position);
            spawnCrashDebris(entry.rig.root.position, 10, entry.meta.color);
            const sc = scorchPool[scorchIdx++ % scorchPool.length];
            const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
            sc.mesh.position.set(entry.rig.root.position.x, gy + 0.06, entry.rig.root.position.z);
            sc.mesh.scale.setScalar(1.45);
            sc.mesh.visible = true;
            sc.mat.opacity = 0.72;
            sc.life = 18;
            lastCrashSpot = { x: entry.rig.root.position.x, z: entry.rig.root.position.z, at: clockElapsed };
            shockwaveMesh.position.set(
              entry.rig.root.position.x,
              entry.rig.root.position.y + 0.45,
              entry.rig.root.position.z,
            );
            shockwaveMesh.scale.setScalar(0.8);
            shockwaveMesh.visible = true;
            shockwaveTimer = 0.72;
            updateRigColor(entry.rig, '#2b2d30');
            actorAirHopMap.set(vid, { vy: 8.6, yOff: 0.2 });
            if (shouldTriggerCameraShake([vid], primaryVehicleId)) {
              cameraShake = Math.max(cameraShake, 0.85);
              if (cur.runSettings.crashSlowMo ?? true) {
                slowMoState = triggerSlowMo(entry.rig.root.position, 1.35);
              }
            }
            const expDist = camera.position.distanceTo(entry.rig.root.position);
            if (expDist < 85) {
              cur.audioEngine.playExplosion(0.8, {
                priority: expDist < 28,
                distanceScale: Math.max(0.12, 1 - expDist / 90),
              });
            }
            if (!cur.battleSettings?.active) {
              cur.onPlaygroundEvent?.('boom', `BOOM! ${entry.meta.name}!`, '#ef4444');
            }
            const ds = dynMap.get(vid);
            if (ds) ds.speed *= 0.15;
          }
        };

        const spawnCrashDebris = (pos: THREE.Vector3, count: number, colorHex: string) => {
          for (let i = 0; i < count; i++) {
            const d = debrisPool[debrisIdx++ % debrisPool.length];
            d.mesh.position.set(
              pos.x + (Math.random() - 0.5) * 1.4,
              pos.y + 0.9 + Math.random() * 0.8,
              pos.z + (Math.random() - 0.5) * 1.4,
            );
            d.vel.set(
              (Math.random() - 0.5) * 14,
              6 + Math.random() * 9,
              (Math.random() - 0.5) * 14,
            );
            d.spin.set(
              (Math.random() - 0.5) * 12,
              (Math.random() - 0.5) * 12,
              (Math.random() - 0.5) * 12,
            );
            d.mat.color.set(i % 2 === 0 ? colorHex : '#1f2937');
            d.life = 2.6 + Math.random() * 1.4;
            d.mesh.visible = true;
          }
        };

        // Animate ocean waves, drifting cloud deck, and Primary/Secondary role halo rings
        if (waterMesh.visible) {
          waterMesh.position.y = activeBiomeWaterBaseY + Math.sin(clockElapsed * 1.45) * activeBiomeWaveAmp;
        }
        if (cloudDeckGroup.visible) {
          for (const cluster of cloudDeckGroup.children) {
            const bx = Number(cluster.userData.baseX ?? 0);
            const spd = Number(cluster.userData.speed ?? 1);
            cluster.position.x = bx + Math.sin(clockElapsed * 0.08 * spd) * 14;
          }
        }
        if (nightSkyGroup.visible) {
          starPoints.rotation.y = clockElapsed * 0.008;
        }
        if (auroraGroup.visible) {
          auroraGroup.children.forEach((band, idx) => {
            const baseY = Number(band.userData.baseY ?? 0);
            band.position.y = baseY + Math.sin(clockElapsed * 0.45 + idx * 1.4) * 3.8;
            band.position.x = Math.sin(clockElapsed * 0.22 + idx * 0.9) * 10;
            const m = auroraMats[idx];
            if (m) m.opacity = 0.2 + Math.sin(clockElapsed * 0.7 + idx * 1.8) * 0.08;
          });
        }
        if (fireflyPoints.visible) {
          const posAttr = fireflyGeo.getAttribute('position') as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          for (let i = 0; i < fireflyCount; i++) {
            const bx = fireflyBase[i * 3];
            const by = fireflyBase[i * 3 + 1];
            const fz = fireflyBase[i * 3 + 2];
            arr[i * 3] = bx + Math.sin(clockElapsed * 0.42 + i * 0.7) * 1.8;
            arr[i * 3 + 1] = by + Math.sin(clockElapsed * 0.85 + i * 1.3) * 0.75;
            arr[i * 3 + 2] = fz + Math.cos(clockElapsed * 0.38 + i * 0.9) * 1.8;
          }
          posAttr.needsUpdate = true;
        }
        if (cur.mode === 'editor') {
          const primaryObj = cur.objects.find((o) => o.isMainVehicle);
          const secondaryObj = cur.objects.find((o) => o.isSecondaryVehicle);
          if (primaryObj && rigMap.has(primaryObj.id)) {
            const pe = rigMap.get(primaryObj.id)!;
            const pr = Math.max(pe.meta.halfExtents.x, pe.meta.halfExtents.z) * pe.meta.scale * 1.28;
            primaryRoleRing.visible = pe.rig.root.visible;
            primaryRoleRing.scale.set(pr, pr, 1);
            primaryRoleRing.position.set(pe.rig.root.position.x, pe.rig.root.position.y + 0.18, pe.rig.root.position.z);
          } else {
            primaryRoleRing.visible = false;
          }
          if (secondaryObj && rigMap.has(secondaryObj.id)) {
            const se = rigMap.get(secondaryObj.id)!;
            const sr = Math.max(se.meta.halfExtents.x, se.meta.halfExtents.z) * se.meta.scale * 1.28;
            secondaryRoleRing.visible = se.rig.root.visible;
            secondaryRoleRing.scale.set(sr, sr, 1);
            secondaryRoleRing.position.set(se.rig.root.position.x, se.rig.root.position.y + 0.18, se.rig.root.position.z);
          } else {
            secondaryRoleRing.visible = false;
          }
        } else {
          primaryRoleRing.visible = false;
          secondaryRoleRing.visible = false;
        }

        // Autonomous All-Vehicle Traffic Loop — STRICTLY gated by active JSON ModeProfile!
        const autoTrafficEnabled =
          activeModeProfile.world.autoTraffic &&
          (cur.runSettings.autoTraffic ?? true) &&
          !cur.runSettings.paused &&
          (cur.mode === 'play' || cur.runSettings.active || spellingActiveNow);

        if (!otherVehiclesMovePref || !activeModeProfile.world.autoTraffic) {
          if (trafficAgentMap.size > 0) trafficAgentMap.clear();
          rigMap.forEach((entry, id) => {
            if (!isAutonomousTrafficEligible(entry.meta)) return;
            if (activeModeProfile.world.autoTraffic && cur.mode === 'play' && id === activeControlId) return;
            if (activeModeProfile.world.autoTraffic && entry.meta.isMainVehicle) return;
            const ds = dynMap.get(id);
            if (ds && Math.abs(ds.speed) > 0.01) ds.speed = 0;
          });
        }

        if (autoTrafficEnabled) {
          const wideBattleActive = !spellingActiveNow && Boolean(cur.battleSettings?.active);
          const arenaLimit = Math.max(wideBattleActive ? 98 : 84, boundsHalf - 14);
          const spellingRunnerId = spellingActiveNow ? spellingFocusEntry?.meta.id ?? null : null;
          const autoTrafficCtx = {
            battleActive: wideBattleActive,
            runActive: spellingActiveNow ? false : cur.runSettings.active,
            isPlayMode: spellingActiveNow ? false : cur.mode === 'play',
            activeControlId: spellingActiveNow ? spellingRunnerId : activeControlId,
          };
          const eligibleEntries = Array.from(rigMap.entries()).filter(
            ([eid, e]) =>
              eid !== spellingRunnerId &&
              !spellingHiddenIds.has(eid) &&
              shouldAutoTrafficMoveActor(e.meta, {
                ...autoTrafficCtx,
                isMainVehicle: e.meta.isMainVehicle,
              }),
          );
          const totalEligible = eligibleEntries.length;
          const trafficNeighbors: TrafficNeighbor[] = eligibleEntries.map(([nid, ne]) => ({
            id: nid,
            x: ne.rig.root.position.x,
            z: ne.rig.root.position.z,
          }));
          const slotById = new Map<string, number>();
          eligibleEntries.forEach(([eid], idx) => slotById.set(eid, idx));

          rigMap.forEach((entry, id) => {
            if (id === spellingRunnerId || spellingHiddenIds.has(id)) return;
            if (
              !shouldAutoTrafficMoveActor(entry.meta, {
                ...autoTrafficCtx,
                isMainVehicle: entry.meta.isMainVehicle,
              })
            ) {
              return;
            }
            // Skip exploded wrecks while waiting to auto-respawn
            const fs = fireStateMap.get(id);
            if (fs?.stage === 'exploded') return;

            const role = getVehicleRole(entry.meta);
            let agent = trafficAgentMap.get(id);
            if (!agent || clockElapsed >= agent.retargetAt) {
              // Spread away from both current vehicle positions and already-claimed traffic targets
              const occupied: TrafficNeighbor[] = [];
              for (const n of trafficNeighbors) {
                if (n.id === id) continue;
                occupied.push(n);
                const claimed = trafficAgentMap.get(n.id);
                if (claimed) {
                  occupied.push({ id: `${n.id}_tgt`, x: claimed.targetX, z: claimed.targetZ });
                }
              }
              agent = pickTrafficTarget(
                id,
                entry.rig.root.position,
                arenaLimit * 0.88,
                clockElapsed,
                role,
                occupied,
                agent?.angleSeed,
                slotById.get(id) ?? 0,
                totalEligible,
              );
              if (
                spellingActiveNow &&
                spellingLayout &&
                entry.meta.interaction !== 'aircraft' &&
                isPointInSpellingCorridor(agent.targetX, agent.targetZ, spellingLayout, 14.5)
              ) {
                const safeTgt = nudgeOutsideSpellingCorridor(
                  agent.targetX,
                  agent.targetZ,
                  spellingLayout,
                  15.5,
                  arenaLimit,
                  Math.round(hashPhaseSeed(id) * 100),
                );
                agent.targetX = safeTgt.x;
                agent.targetZ = safeTgt.z;
              }
              trafficAgentMap.set(id, agent);
            }

            const prevDyn = dynMap.get(id) ?? {
              position: {
                x: entry.rig.root.position.x,
                y: entry.rig.root.position.y,
                z: entry.rig.root.position.z,
              },
              rotationY: entry.rig.root.rotation.y,
              speed: agent.cruiseSpeed * 0.6,
              steerAngle: 0,
              wheelSpin: 0,
              pitch: 0,
              roll: 0,
              verticalVel: 0,
            };

            const isAir = entry.meta.interaction === 'aircraft';
            const emergencyRole = getEmergencyRole(entry.meta.assetId);
            const emergencyCandidates: EmergencyCandidate[] = eligibleEntries.map(([eid, ee]) => ({
              id: eid,
              position: ee.rig.root.position,
              damage: damageMap.get(eid) ?? 0,
              stage: fireStateMap.get(eid)?.stage ?? 'intact',
            }));

            let aimX = agent.targetX;
            let aimZ = agent.targetZ;
            let speedTarget = isAir ? Math.max(15, agent.cruiseSpeed * 1.25) : agent.cruiseSpeed;

            if (emergencyRole === 'fire_truck') {
              const fireTarget = findNearestBurningTarget(entry.rig.root.position, emergencyCandidates, id);
              if (fireTarget) {
                const distFire = Math.hypot(
                  fireTarget.position.x - entry.rig.root.position.x,
                  fireTarget.position.z - entry.rig.root.position.z,
                );
                aimX = fireTarget.position.x;
                aimZ = fireTarget.position.z;
                speedTarget = distFire < 12 ? 0 : 16.5;
              }
            } else if (emergencyRole === 'ambulance') {
              const injured = findNearestDamagedTarget(entry.rig.root.position, emergencyCandidates, id);
              if (injured) {
                const distInj = Math.hypot(
                  injured.position.x - entry.rig.root.position.x,
                  injured.position.z - entry.rig.root.position.z,
                );
                aimX = injured.position.x;
                aimZ = injured.position.z;
                speedTarget = distInj < 9.5 ? 0 : 17;
              }
            } else if (emergencyRole === 'police_car' && lastCrashSpot && clockElapsed - lastCrashSpot.at < 12) {
              const distCrash = Math.hypot(
                lastCrashSpot.x - entry.rig.root.position.x,
                lastCrashSpot.z - entry.rig.root.position.z,
              );
              aimX = lastCrashSpot.x;
              aimZ = lastCrashSpot.z;
              speedTarget = distCrash < 11 ? 0 : 20;
            }

            const sep = computeTrafficSeparation(
              id,
              entry.rig.root.position,
              trafficNeighbors,
              isAir ? 16 : 13.5,
            );
            const step = stepAutonomousTrafficPose(
              entry.rig.root.position,
              entry.rig.root.rotation.y,
              prevDyn.speed,
              aimX,
              aimZ,
              speedTarget,
              dt,
              arenaLimit,
              isAir ? 1.5 : 2.35,
              sep,
            );
            if (step.arrived && !emergencyRole) {
              agent.retargetAt = 0;
            }
            // Keep ground traffic outside the active spelling corridor so it drives beside the track instead of crossing it
            if (
              spellingActiveNow &&
              spellingLayout &&
              !isAir &&
              isPointInSpellingCorridor(step.x, step.z, spellingLayout, 14.5)
            ) {
              const outside = nudgeOutsideSpellingCorridor(
                step.x,
                step.z,
                spellingLayout,
                15.5,
                arenaLimit,
                Math.round(hashPhaseSeed(id) * 100),
              );
              step.x = outside.x;
              step.z = outside.z;
              trafficAgentMap.delete(id);
            }

            const groundY = sampleWorldGround(cur.terrain, objs, step.x, step.z);
            const isBoatOnWater =
              entry.meta.assetId === 'kapal_laut' &&
              waterMesh.visible &&
              groundY < activeBiomeWaterBaseY;
            const ny = isAir
              ? Math.max(groundY + 11, entry.meta.position.y + Math.sin(clockElapsed * 0.7 + id.length) * 1.6)
              : isBoatOnWater
                ? activeBiomeWaterBaseY - 0.12 + Math.sin(clockElapsed * 2.3 + id.length) * 0.14
                : groundY;

            entry.rig.root.position.set(step.x, ny, step.z);
            entry.rig.root.rotation.y = step.rotationY;
            entry.shadowDisc.position.set(step.x, groundY + 0.04, step.z);
            if (isHeroCharacter(entry.meta)) {
              animateRobloxWalkPose(entry.rig, id, step.speed, false, isNinjaAsset(entry.meta));
            } else if (isMonsterAsset(entry.meta)) {
              const mp = computeMonsterStompPose(clockElapsed, step.speed, hashPhaseSeed(id), null);
              if (entry.rig.limbs.length >= 4) {
                entry.rig.limbs[0].rotation.x = mp.legLX;
                entry.rig.limbs[1].rotation.x = mp.legRX;
                entry.rig.limbs[2].rotation.x = mp.armLX;
                entry.rig.limbs[3].rotation.x = mp.armRX;
              }
              entry.rig.bodyGroup.position.y = mp.bodyY;
              entry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
            } else if (!isAir && !isBoatOnWater && entry.meta.interaction === 'vehicle') {
              const tNorm = sampleTerrainNormal(cur.terrain, step.x, step.z);
              const ch = stepVehicleChassis(getChassisState(id), {
                assetId: entry.meta.assetId,
                speed: step.speed,
                yaw: step.rotationY,
                groundY,
                normal: tNorm,
                targetSteer: 0,
                clockSec: clockElapsed,
                dt,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
              entry.rig.bodyGroup.position.y = ch.bodyOffsetY;
              entry.rig.wheels.forEach((w) => {
                w.rotation.x -= ch.wheelDelta;
              });
            } else if (entry.meta.assetId === 'kapal_laut') {
              const bm = computeBoatMotion({
                speed: step.speed,
                basePitch: 0,
                baseRoll: 0,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
              entry.rig.bodyGroup.position.y = bm.heaveY;
            } else {
              const wr = resolveVehicleProfile(entry.meta.assetId).wheelRadius;
              entry.rig.wheels.forEach((w) => {
                w.rotation.x -= (step.speed * dt) / wr;
              });
            }
            prevDyn.position = { x: step.x, y: ny, z: step.z };
            prevDyn.rotationY = step.rotationY;
            prevDyn.speed = step.speed;
            dynMap.set(id, prevDyn);

            // Dynamic traffic also hits playground objects, balls, destructibles, trees & ALL solid obstacles
            // (Skip destructive crashes during Spelling Mode so letter track & audio stay clean!)
            if (!spellingActiveNow) {
              const tRad = Math.max(entry.meta.halfExtents.x, entry.meta.halfExtents.z) * 0.74 * entry.meta.scale;
              rigMap.forEach((other, oid) => {
                if (oid === id || brokenSet.has(oid) || smashFlyMap.has(oid) || !other.rig.root.visible) return;
                if (other.meta.assetId === 'trampoline' || other.meta.assetId === 'domino_block' || other.meta.assetId === 'swing_gate' || other.meta.assetId === 'foam_car_wash' || other.meta.assetId === 'wobble_bridge') {
                  handlePlaygroundInteraction(entry, other, step.speed);
                  return;
                }
                if (isTreeAsset(other.meta.assetId)) {
                  if (treeToppleMap.has(oid)) return;
                  const hit = computeCirclePush(entry.rig.root.position, tRad, other.rig.root.position, 1.05 * other.meta.scale);
                  if (hit.colliding) {
                    triggerTreeTopple(oid, hit.nx, hit.nz, Math.max(10, Math.abs(step.speed)));
                    prevDyn.speed *= 0.65;
                    entry.rig.root.position.x -= hit.nx * (hit.overlap + 0.08);
                    entry.rig.root.position.z -= hit.nz * (hit.overlap + 0.08);
                    prevDyn.position.x = entry.rig.root.position.x;
                    prevDyn.position.z = entry.rig.root.position.z;
                  }
                } else if (other.meta.interaction === 'destructible') {
                  const hit = computeCirclePush(entry.rig.root.position, tRad, other.rig.root.position, Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale);
                  if (hit.colliding) {
                    triggerSmashLaunch(oid, hit.nx, hit.nz, Math.max(9, Math.abs(step.speed)), false, false);
                  }
                } else if (other.meta.interaction === 'dynamic') {
                  const hit = computeCirclePush(entry.rig.root.position, tRad, other.rig.root.position, other.meta.halfExtents.x * other.meta.scale);
                  if (hit.colliding) {
                    const imp = Math.max(9, Math.abs(step.speed) * 1.6);
                    ballVelMap.set(oid, { vx: hit.nx * imp, vy: 6.8, vz: hit.nz * imp, yOff: ballVelMap.get(oid)?.yOff ?? 0 });
                    other.rig.root.position.x += hit.nx * (hit.overlap + 0.12);
                    other.rig.root.position.z += hit.nz * (hit.overlap + 0.12);
                  }
                } else if (isSolidObstacle(other.meta) || (other.meta.interaction === 'trailer' && other.meta.hitchedToId !== id)) {
                  const obsRad =
                    other.meta.assetId === 'street_lamp'
                      ? 0.65 * other.meta.scale
                      : Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.78 * other.meta.scale;
                  const hit = computeCirclePush(entry.rig.root.position, tRad, other.rig.root.position, obsRad);
                  if (hit.colliding) {
                    const isHeavy = isHeavyStructure(other.meta.assetId);
                    entry.rig.root.position.x -= hit.nx * (hit.overlap + 0.1);
                    entry.rig.root.position.z -= hit.nz * (hit.overlap + 0.1);
                    prevDyn.position.x = entry.rig.root.position.x;
                    prevDyn.position.z = entry.rig.root.position.z;
                    if (Math.abs(step.speed) > 2.2) {
                      triggerSmashLaunch(oid, hit.nx, hit.nz, Math.max(10, Math.abs(step.speed)), isHeavy, false);
                      prevDyn.speed *= isHeavy ? -0.35 : 0.72;
                    } else {
                      prevDyn.speed *= -0.4;
                    }
                    trafficAgentMap.delete(id);
                  }
                }
              });
              collideActorWithWorldProps(
                entry.rig.root.position,
                tRad,
                Math.abs(prevDyn.speed),
                false,
                (dx, dz) => {
                  entry.rig.root.position.x += dx;
                  entry.rig.root.position.z += dz;
                  prevDyn.position.x = entry.rig.root.position.x;
                  prevDyn.position.z = entry.rig.root.position.z;
                },
                (isHeavy) => {
                  prevDyn.speed *= isHeavy ? -0.35 : 0.68;
                  trafficAgentMap.delete(id);
                },
              );
            }
          });

          // All-Pairs Vehicle-to-Vehicle Collisions -> bounce, sparks, crunch, fire, explosions!
          if (!spellingActiveNow) {
            const movers = Array.from(rigMap.entries()).filter(
              ([, e]) => isAutonomousTrafficEligible(e.meta),
            );
            for (let i = 0; i < movers.length; i++) {
              const [aid, a] = movers[i];
              const aRad = Math.max(a.meta.halfExtents.x, a.meta.halfExtents.z) * 0.74 * a.meta.scale;
              for (let j = i + 1; j < movers.length; j++) {
                const [bid, b] = movers[j];
                if (Math.abs(a.rig.root.position.y - b.rig.root.position.y) > 4.5) continue;
                const bRad = Math.max(b.meta.halfExtents.x, b.meta.halfExtents.z) * 0.74 * b.meta.scale;
                const hit = computeCirclePush(a.rig.root.position, aRad, b.rig.root.position, bRad);
                if (!hit.colliding) continue;

                const pairKey = aid < bid ? `${aid}|${bid}` : `${bid}|${aid}`;
                const lastHit = vehiclePairCrashCooldown.get(pairKey) ?? -99;

                // Separate overlapping vehicles cleanly
                const push = hit.overlap * 0.52 + 0.12;
                a.rig.root.position.x -= hit.nx * push;
                a.rig.root.position.z -= hit.nz * push;
                b.rig.root.position.x += hit.nx * push;
                b.rig.root.position.z += hit.nz * push;

                const aDyn = dynMap.get(aid);
                const bDyn = dynMap.get(bid);
                if (aDyn) {
                  aDyn.position.x = a.rig.root.position.x;
                  aDyn.position.z = a.rig.root.position.z;
                }
                if (bDyn) {
                  bDyn.position.x = b.rig.root.position.x;
                  bDyn.position.z = b.rig.root.position.z;
                }

                if (clockElapsed - lastHit > 0.65) {
                  vehiclePairCrashCooldown.set(pairKey, clockElapsed);
                  const impact = Math.max(
                    6,
                    Math.abs(aDyn?.speed ?? 8) + Math.abs(bDyn?.speed ?? 8),
                  );
                  // Re-target both vehicles slightly after crash so they peel apart then cross again
                  trafficAgentMap.delete(aid);
                  trafficAgentMap.delete(bid);
                  if (aDyn) aDyn.speed *= -0.4;
                  if (bDyn) bDyn.speed *= -0.4;

                  const midPos = new THREE.Vector3(
                    (a.rig.root.position.x + b.rig.root.position.x) * 0.5,
                    (a.rig.root.position.y + b.rig.root.position.y) * 0.5 + 1.0,
                    (a.rig.root.position.z + b.rig.root.position.z) * 0.5,
                  );
                  realisticVfx.emitSparks(midPos, 16, 1.2);
                  realisticVfx.emitSmoke(midPos, '#475569', 2, 0.85, 0.45);
                  if (impact > 12) spawnCrashDebris(midPos, 5, a.meta.color);
                  lastCrashSpot = { x: midPos.x, z: midPos.z, at: clockElapsed };
                  cur.audioEngine.playCrash(Math.min(1, impact / 22));
                  if (shouldTriggerCameraShake([aid, bid], primaryVehicleId)) {
                    cameraShake = Math.max(cameraShake, Math.min(0.45, impact / 45));
                    if (impact > 15 && (cur.runSettings.crashSlowMo ?? true)) {
                      slowMoState = triggerSlowMo(midPos, 1.15);
                    }
                  }

                  const dmgAmount = Math.min(0.38, 0.16 + impact / 110);
                  applyVehicleFireDamage(aid, dmgAmount);
                  applyVehicleFireDamage(bid, dmgAmount);
                }
              }
            }
          }
        }

        // Autonomous Living Creature Roam Loop (ALL 4 animals + ALL 9 characters actively walk across EVERY mode including Mode Eja Kata!)
        if (!cur.runSettings.paused) {
          const battleActiveForLiving = Boolean(cur.battleSettings?.active) && !spellingActiveNow;
          const livingArenaLimit = Math.max(78, boundsHalf - 14);
          const livingCorridorOpts =
            spellingActiveNow && spellingLayout
              ? { corridorLayout: spellingLayout, corridorMargin: 13.5 }
              : undefined;
          const livingCtx = {
            paused: cur.runSettings.paused,
            spellingActive: spellingActiveNow,
            spellingRunnerId: spellingFocusEntry?.meta.id ?? null,
            battleActive: battleActiveForLiving,
            runActive: cur.runSettings.active,
            isPlayMode: cur.mode === 'play',
            activeControlId,
            selectedId: cur.selectedId,
            hiddenIds: spellingHiddenIds,
            brokenIds: brokenSet,
          };

          rigMap.forEach((entry, id) => {
            if (knockbackMap.has(id) || smashFlyMap.has(id)) return;
            if (!shouldLivingCreatureRoam(entry.meta, livingCtx)) return;

            let agent = livingAgentMap.get(id);
            if (!agent) {
              agent = createLivingWanderState(
                id,
                entry.rig.root.position.x,
                entry.rig.root.position.z,
                entry.meta.assetId,
                entry.meta.interaction,
                livingArenaLimit,
                clockElapsed,
                livingCorridorOpts,
              );
              livingAgentMap.set(id, agent);
            }

            const prevX = entry.rig.root.position.x;
            const prevZ = entry.rig.root.position.z;
            const step = stepLivingCreatureWander(
              agent,
              prevX,
              prevZ,
              entry.rig.root.rotation.y,
              entry.meta.assetId,
              entry.meta.interaction,
              livingArenaLimit,
              dt,
              clockElapsed,
              livingCorridorOpts,
            );

            let finalX = step.x;
            let finalZ = step.z;
            let finalY = sampleWorldGround(cur.terrain, objs, finalX, finalZ);
            // Prevent land creatures from strolling deep underwater
            if (waterMesh.visible && finalY < activeBiomeWaterBaseY - 0.15) {
              const prevY = sampleWorldGround(cur.terrain, objs, prevX, prevZ);
              if (prevY >= activeBiomeWaterBaseY - 0.15) {
                finalX = prevX;
                finalZ = prevZ;
                finalY = prevY;
                livingAgentMap.delete(id);
              }
            }

            entry.rig.root.position.set(finalX, finalY, finalZ);
            entry.rig.root.rotation.y = step.rotationY;
            entry.shadowDisc.position.set(finalX, finalY + 0.04, finalZ);

            // Natural night heroes (penjaga_lampion, penjelajah_aurora, siluman_rubah) & animals
            // are driven directly by dynMap.speed in the ambient loop (zero double-stepping!).
            if (isHeroCharacter(entry.meta) && !isNaturalNightHeroAsset(entry.meta)) {
              animateRobloxWalkPose(entry.rig, id, step.speed, false, isNinjaAsset(entry.meta));
            } else if (isMonsterAsset(entry.meta)) {
              const mp = computeMonsterStompPose(clockElapsed, step.speed, hashPhaseSeed(id), null);
              if (entry.rig.limbs.length >= 4) {
                entry.rig.limbs[0].rotation.x = mp.legLX;
                entry.rig.limbs[1].rotation.x = mp.legRX;
                entry.rig.limbs[2].rotation.x = mp.armLX;
                entry.rig.limbs[3].rotation.x = mp.armRX;
              }
              entry.rig.bodyGroup.position.y = mp.bodyY;
              entry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
            } else if (entry.meta.interaction === 'character' && !isNaturalNightHeroAsset(entry.meta)) {
              const amp = step.speed > 0.25 ? 0.56 : 0.04;
              entry.rig.limbs.forEach((l, i) => {
                l.rotation.x = Math.sin(clockElapsed * 9 + i * Math.PI) * amp;
              });
              entry.rig.bodyGroup.position.y =
                step.speed > 0.25 ? Math.abs(Math.sin(clockElapsed * 9)) * 0.1 : 0;
              entry.rig.bodyGroup.rotation.set(0, 0, 0);
            }

            const prevDyn = dynMap.get(id) ?? {
              position: { x: finalX, y: finalY, z: finalZ },
              rotationY: step.rotationY,
              speed: step.speed,
              steerAngle: 0,
              wheelSpin: 0,
              pitch: 0,
              roll: 0,
              verticalVel: 0,
            };
            prevDyn.position = { x: finalX, y: finalY, z: finalZ };
            prevDyn.rotationY = step.rotationY;
            prevDyn.speed = step.speed;
            dynMap.set(id, prevDyn);
          });
        }

        // Mode Tempur (Wide-map Roblox, Monster Raksasa, Gank Motor & Cars Autonomous Combat!)
        const battleCfg = cur.battleSettings;
        const eduFocusActiveNow =
          spellingActiveNow ||
          Boolean(cur.quizBanner) ||
          Boolean(cur.colorTunnelSettings?.active) ||
          cur.activeStudioSubMode === 'spell' ||
          cur.activeStudioSubMode === 'az' ||
          cur.activeStudioSubMode === 'shapes' ||
          cur.activeStudioSubMode === 'colors' ||
          cur.activeStudioSubMode === 'quiz';
        const battleActiveNow =
          Boolean(battleCfg?.active) && !eduFocusActiveNow && !cur.runSettings.paused;
        if (battleActiveNow && !battleWasActive) {
          battleStats.heroKos = 0;
          battleStats.monsterKos = 0;
          battleStats.gankKos = 0;
          battleStats.carKos = 0;
          battleStats.deaths = 0;
          battleStats.lastEvent = battleCfg?.activeZoneLabel ? `ZONA: ${battleCfg.activeZoneLabel.toUpperCase()}` : 'MODE TEMPUR DIMULAI!';
          battleAgentMap.clear();
          battleHudEmitAt = -999;
          battleCamInit = false;
          battleLastCamPreset = '';
          battleLastZoneKey = '';
          battleZoneCamAngle = (Math.random() - 0.5) * 2.2;
          battleDirectorStartAt = clockElapsed;
          battleDirectorState = null;
          battleLastKoAt = -999;
          battleWaveStartAt = clockElapsed;
          battleWaveClearedPending = false;
          battleLastWaveNumber = battleCfg?.waveNumber ?? 1;
          battleActiveDirectorAngle =
            battleCfg?.cameraPreset === 'top' ? 'wide' : (battleCfg?.cameraPreset ?? 'wide');
          battleEffectiveCamPreset = battleCfg?.cameraPreset ?? 'wide';
          detonatedBarrelIds.clear();
          battleRagdollMap.clear();
          monsterSlamUntilMap.clear();
          bossSummonedIds.clear();
          battleHookDone = false;
          battleStartElapsed = clockElapsed;
          battleNextAirDropAt = clockElapsed + 3.8;
          battleNextAirstrikeAt = clockElapsed + 2.8;
          battleChaseIdx = 0;
          battleKillFeed = [];
          battleKillSeq = 0;
          battleStreak = { count: 0, label: null, lastKoAt: -999 };
          battleGhostHpPct = 100;
          battleHeroWeaponId = 'bazoka_blok';
          battleHeroCooldownSec = 1.0;
          battleHeroLastShotAt = -99;
          battleChasePts = computeChaseWaypoints(
            computeBattleArenaLimit(cur.terrain.size, battleCfg?.wideSpread ?? true),
            clockElapsed + Math.random() * 10,
          );
          activeAirDrop = null;
          airDropGroup.visible = false;
          airstrikes.forEach((s) => {
            s.active = false;
            s.ring.visible = false;
            s.meteor.visible = false;
          });
          // Battle v4 resets on new session
          heroEvo = createHeroEvolutionState();
          coverStateMap.clear();
          activeBossTelegraph = null;
          battleLastTelegraphAt = clockElapsed;
          teleRingMesh.visible = false;
          teleFillMesh.visible = false;
          teleLaneMesh.visible = false;
          derbyRingRadiusLive = 64;
          derbyAnchor = { x: 0, z: 0 };
          kothNeedsAnchor = true;
          derbyRingMesh.visible = false;
          derbyWallMesh.visible = false;
          kothGroup.visible = false;
        }
        if (!battleActiveNow && battleWasActive) {
          battleCamInit = false;
          battleLastCamPreset = '';
          battleLastZoneKey = '';
          restoreSniperHiddenHero();
          if (Math.abs(camera.fov - 52) > 0.1) {
            camera.fov = 52;
            camera.updateProjectionMatrix();
          }
          battleAgentMap.forEach((_st, bid) => {
            const be = rigMap.get(bid);
            if (be) {
              be.rig.root.visible = be.meta.visible;
              be.shadowDisc.visible = be.meta.visible;
              be.rig.root.rotation.x = 0;
              be.rig.root.rotation.z = 0;
              be.rig.bodyGroup.rotation.set(0, 0, 0);
              be.rig.bodyGroup.position.y = 0;
            }
          });
          battleAgentMap.clear();
          battleRepelVelMap.clear();
          battleSmoothYMap.clear();
          battleRagdollMap.clear();
          monsterSlamUntilMap.clear();
          bossSummonedIds.clear();
          activeAirDrop = null;
          airDropGroup.visible = false;
          heroAuraRing.visible = false;
          airstrikes.forEach((s) => {
            s.active = false;
            s.ring.visible = false;
            s.meteor.visible = false;
          });
          battleLockedTargetId = null;
          battlePrevSniperTargetId = null;
          sniperSightLine.visible = false;
          teleRingMesh.visible = false;
          teleFillMesh.visible = false;
          teleLaneMesh.visible = false;
          derbyRingMesh.visible = false;
          derbyWallMesh.visible = false;
          kothGroup.visible = false;
          activeBossTelegraph = null;
          coverStateMap.clear();
          heroEvo = createHeroEvolutionState();
          cur.onBattleHud?.(null);
        }
        battleWasActive = battleActiveNow;

        let battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let battleHeroTargetEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let battleHeroId: string | null = null;
        if (battleActiveNow && battleCfg) {
          const arenaLimit = computeBattleArenaLimit(cur.terrain.size, battleCfg.wideSpread ?? true);
          const combatantEntries = Array.from(rigMap.entries()).filter(
            ([id, e]) =>
              (isBattleCombatant(e.meta) ||
                (e.meta.isMainVehicle && canBeBattleHero(e.meta)) ||
                (boardedVehicleId !== null && id === boardedVehicleId)) &&
              e.meta.visible,
          );
          const boardedPair =
            boardedVehicleId !== null
              ? combatantEntries.find(([id]) => id === boardedVehicleId)
              : undefined;
          const heroPair =
            boardedPair ??
            combatantEntries.find(([, e]) => e.meta.isMainVehicle && e.meta.interaction === 'character') ??
            combatantEntries.find(([, e]) => e.meta.interaction === 'character') ??
            combatantEntries.find(([, e]) => e.meta.isMainVehicle) ??
            (activeControlId ? combatantEntries.find(([id]) => id === activeControlId) : undefined) ??
            combatantEntries[0];
          const heroId = heroPair?.[0] ?? null;
          battleHeroId = heroId;
          if (heroPair) {
            battleHeroEntry = heroPair[1];
            activeControlId = heroPair[0];
          }
          // Auto-eject character if their boarded vehicle is knocked out during battle
          if (boardedVehicleId && driverCharacterId) {
            const bBag = battleAgentMap.get(boardedVehicleId);
            if (bBag && bBag.respawnAt !== null) {
              const drv = rigMap.get(driverCharacterId);
              const veh = rigMap.get(boardedVehicleId);
              if (drv && veh) {
                const ex = veh.rig.root.position.x + 3.0;
                const ez = veh.rig.root.position.z + 3.0;
                const ey = sampleWorldGround(cur.terrain, objs, ex, ez);
                drv.rig.root.position.set(ex, ey, ez);
                drv.rig.root.visible = true;
                drv.shadowDisc.visible = true;
                const dDs = dynMap.get(driverCharacterId);
                if (dDs) dDs.position = { x: ex, y: ey, z: ez };
                activeControlId = driverCharacterId;
                cur.onFocusedObjectChange?.(drv.meta);
              }
              boardedVehicleId = null;
              driverCharacterId = null;
            }
          }
          const heroDefaultSpec = heroPair ? getWeaponForObject(heroPair[1].meta) : null;
          if ((battleCfg.waveNumber ?? 1) !== battleLastWaveNumber) {
            battleLastWaveNumber = battleCfg.waveNumber ?? 1;
            battleWaveStartAt = clockElapsed;
            battleWaveClearedPending = false;
          }
          // Randomized Auto-Director: Focus (5–12s random: sniper / follow / KO closeup) <-> Auto Discover (2–4s random: sweeping wide)
          const manualTopOverride = cur.cameraMode === 'top' || battleCfg.cameraPreset === 'top';
          if (battleCfg.autoDirector && !manualTopOverride) {
            const hasPrevTarget = Boolean(battleLockedTargetId || battleAgentMap.get(heroId ?? '')?.targetId);
            battleDirectorState = stepAutoDirectorState(
              battleDirectorState,
              clockElapsed - battleDirectorStartAt,
              clockElapsed - battleLastKoAt,
              hasPrevTarget,
              clockElapsed * 1.37 + Math.random() * 100,
            );
            battleActiveDirectorAngle = battleDirectorState.angle;
            battleEffectiveCamPreset = battleActiveDirectorAngle === 'closeup' ? 'follow' : battleActiveDirectorAngle;
            if (battleDirectorState.phase === 'discover') {
              battleZoneCamAngle += dt * 0.62 * battleDirectorState.orbitDir;
            }
          } else {
            battleDirectorState = null;
            const baseCam: BattleCameraPreset = cur.cameraMode === 'top' ? 'top' : (battleCfg.cameraPreset ?? 'wide');
            battleEffectiveCamPreset = baseCam;
            battleActiveDirectorAngle = baseCam === 'top' ? 'wide' : baseCam;
          }
          const heroSniperActive = Boolean(
            battleCfg.sniperMode ||
              battleEffectiveCamPreset === 'sniper' ||
              heroDefaultSpec?.weaponId === 'sniper_rail',
          );

          // If user started battle in a new zone OR clicked "Acak Zona", teleport every combatant to the new zone!
          const curZoneKey = `${battleCfg.activeZoneId ?? 'center'}:${battleCfg.zoneVersion ?? 0}`;
          if (curZoneKey !== battleLastZoneKey) {
            const isRelocate = battleLastZoneKey !== '';
            battleLastZoneKey = curZoneKey;
            battleZoneCamAngle = ((battleCfg.zoneVersion ?? 1) * 1.9 + (heroPair?.[1].meta.position.x ?? 0) * 0.04) % (Math.PI * 2);
            battleCamInit = false;
            battleWaveStartAt = clockElapsed;
            battleWaveClearedPending = false;
            detonatedBarrelIds.clear();
            if (heroPair) {
              derbyAnchor = {
                x: heroPair[1].meta.position.x,
                z: heroPair[1].meta.position.z,
              };
            }
            kothNeedsAnchor = true;
            if (isRelocate && battleCfg.activeZoneLabel) {
              battleStats.lastEvent = `ZONA: ${battleCfg.activeZoneLabel.toUpperCase()}`;
            }
            for (const [cid, centry] of combatantEntries) {
              const targetX = centry.meta.position.x;
              const targetZ = centry.meta.position.z;
              const gy = sampleWorldGround(cur.terrain, objs, targetX, targetZ);
              centry.rig.root.position.set(targetX, gy, targetZ);
              centry.shadowDisc.position.set(targetX, gy + 0.04, targetZ);
              const ds = dynMap.get(cid);
              if (ds) {
                ds.position = { x: targetX, y: gy, z: targetZ };
                ds.speed = 0;
              }
              const bag = battleAgentMap.get(cid);
              if (bag) {
                bag.targetId = null;
                bag.patrolX = targetX;
                bag.patrolZ = targetZ;
                bag.retargetAt = clockElapsed;
                bag.respawnAt = null;
              }
            }
          }

          const emitHitMarker = (kind: 'hit' | 'kill') => {
            if (kind === 'kill' || clockElapsed - battleLastHitMarkerAt >= 0.09) {
              battleLastHitMarkerAt = clockElapsed;
              cur.onHeroHitMarker?.(kind);
            }
          };

          const recordBattleKo = (
            targetMeta: SceneObject,
            targetId: string,
            shooterId: string,
            shooterName: string,
            koPos?: THREE.Vector3,
            wasSniperShot = false,
          ) => {
            const heroCallsign = formatCallsign(sanitizeHeroUsername(battleCfg.heroUsername) || DEFAULT_HERO_USERNAME, 10);
            const isMeteor = shooterName === 'METEOR';
            if (targetId === heroId) {
              battleStats.deaths += 1;
              battleStats.lastEvent = `${shooterName} KO KAMU!`;
              cur.audioEngine.playVocalReaction('groan', { priority: true, distanceScale: 1 });
              battleKillSeq += 1;
              battleKillFeed = pushKillFeedEntry(
                battleKillFeed,
                {
                  id: `kf_${battleKillSeq}`,
                  killer: isMeteor ? 'METEOR' : formatCallsign(shooterName, 9),
                  victim: heroCallsign,
                  weaponTag: isMeteor ? 'STRIKE' : 'KO',
                  heroInvolved: 'victim',
                  createdAt: clockElapsed,
                },
                clockElapsed,
              );
              return;
            }
            const heroScored = shooterId === heroId;
            if (targetMeta.isBoss || isMonsterAsset(targetMeta)) {
              cur.audioEngine.playVocalReaction('rage', { priority: true, distanceScale: 0.96 });
            } else {
              cur.audioEngine.playVocalReaction(Math.random() < 0.72 ? 'scream' : 'groan', {
                priority: heroScored,
                distanceScale: heroScored ? 0.95 : 0.72,
              });
            }
            if (heroScored && Math.random() < 0.45) {
              cur.audioEngine.playVocalReaction('cheer', { priority: false, distanceScale: 0.72 });
            }
            // Launch dramatic tumbling KO ragdoll instead of disappearing immediately!
            if (battleCfg.ragdollKo !== false) {
              const koEntry = rigMap.get(targetId);
              if (koEntry) {
                const src = shooterId ? rigMap.get(shooterId)?.rig.root.position : undefined;
                const dx = src ? koEntry.rig.root.position.x - src.x : (Math.random() - 0.5) * 2;
                const dz = src ? koEntry.rig.root.position.z - src.z : (Math.random() - 0.5) * 2;
                const len = Math.hypot(dx, dz) || 1;
                const kick = targetMeta.isBoss ? 14 : 21;
                battleRagdollMap.set(targetId, {
                  vel: {
                    x: (dx / len) * kick + (Math.random() - 0.5) * 6,
                    y: targetMeta.isBoss ? 13 : 16 + Math.random() * 5,
                    z: (dz / len) * kick + (Math.random() - 0.5) * 6,
                  },
                  rot: { x: 0, y: koEntry.rig.root.rotation.y, z: 0 },
                  angVel: {
                    x: (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 5),
                    y: (Math.random() - 0.5) * 9,
                    z: (Math.random() > 0.5 ? 1 : -1) * (7 + Math.random() * 5),
                  },
                  until: clockElapsed + (targetMeta.isBoss ? 1.55 : 1.15),
                });
              }
            }
            if (heroScored) {
              battleLastKoAt = clockElapsed;
              battleStreak = updateBattleStreak(battleStreak, clockElapsed, 6.2);
              emitHitMarker('kill');
              const dramaticKill =
                wasSniperShot ||
                Boolean(targetMeta.isBoss) ||
                isMonsterAsset(targetMeta) ||
                isGankMotorAsset(targetMeta);
              if (dramaticKill && battleCfg.killCamSlowMo !== false && koPos) {
                slowMoState = triggerSlowMo(koPos, targetMeta.isBoss ? 0.72 : 0.52);
                cameraShake = Math.max(cameraShake, targetMeta.isBoss ? 0.55 : 0.34);
              }
            }
            cur.onHighlightEvent?.(
              shooterName === 'TONG PELEDAK' || isMeteor ? 'explosion' : 'ko',
              `${shooterName} KO ${targetMeta.name}`,
              targetMeta.isBoss
                ? 'Boss berhasil ditumbangkan!'
                : shooterName === 'TONG PELEDAK'
                  ? 'Ledakan tong berantai spektakuler!'
                  : `Eliminasi dramatis di menit aksi!`,
              Math.max(0, clockElapsed - battleStartElapsed),
            );
            const heroWTag = isMeteor
              ? 'METEOR'
              : wasSniperShot
                ? 'RAIL'
                : heroScored
                  ? getEnglishWeaponHudInfo(battleHeroWeaponId).name.split(' ')[0]
                  : 'KO';
            battleKillSeq += 1;
            battleKillFeed = pushKillFeedEntry(
              battleKillFeed,
              {
                id: `kf_${battleKillSeq}`,
                killer: isMeteor ? 'METEOR' : heroScored ? heroCallsign : formatCallsign(shooterName, 9),
                victim: targetMeta.isBoss ? 'BOSS' : formatCallsign(targetMeta.name, 9),
                weaponTag: heroWTag,
                heroInvolved: heroScored ? 'killer' : 'none',
                isBoss: Boolean(targetMeta.isBoss),
                createdAt: clockElapsed,
              },
              clockElapsed,
            );
            if (heroScored && battleCfg.comboEvolution !== false) {
              const koKind = targetMeta.isBoss
                ? 'boss'
                : isMonsterAsset(targetMeta)
                  ? 'monster'
                  : isGankMotorAsset(targetMeta)
                    ? 'gank'
                    : 'rival';
              const evoRes = registerHeroKillEvolution(heroEvo, koKind);
              heroEvo = evoRes.next;
              if (evoRes.justEvolved && battleHeroEntry) {
                const ep = battleHeroEntry.rig.root.position;
                weaponFx.spawnWave(ep, 16, 0.85, evoRes.newTier.auraColor);
                realisticVfx.emitSparks(ep, 32, 1.85);
                cur.audioEngine.playFireworkBurst();
                battleStats.lastEvent = `EVOLVE LV.${evoRes.newTier.level} ${evoRes.newTier.label}!`;
              }
            }
            if (isMonsterAsset(targetMeta)) {
              battleStats.monsterKos += 1;
              battleStats.lastEvent = `KO ${targetMeta.name}!`;
            } else if (isGankMotorAsset(targetMeta)) {
              battleStats.gankKos += 1;
              battleStats.lastEvent = `KO ${targetMeta.name}!`;
            } else if (heroScored || !isRobloxCharacter(targetMeta)) {
              battleStats.heroKos += 1;
              battleStats.lastEvent = `KO ${targetMeta.name}!`;
            } else {
              battleStats.heroKos += 1;
              battleStats.lastEvent = `${shooterName} KO ${targetMeta.name}!`;
            }
          };

          const damageArenaCover = (coverId: string, amount: number, shooterId: string) => {
            if (battleCfg.destructibleCover === false) return;
            const cEntry = rigMap.get(coverId);
            if (!cEntry || !cEntry.meta.isArenaCover || brokenSet.has(coverId)) return;
            const prev = coverStateMap.get(coverId) ?? createCoverState(100);
            const res = applyCoverDamage(prev, amount);
            coverStateMap.set(coverId, res.next);
            const pos = cEntry.rig.root.position;
            if (res.stageChanged) {
              updateRigColor(cEntry.rig, getCoverColorForStage(res.next.stage));
            }
            realisticVfx.emitSparks(pos, res.justDestroyed ? 24 : 7, res.justDestroyed ? 1.5 : 0.85);
            if (res.justDestroyed) {
              brokenSet.add(coverId);
              cEntry.rig.root.visible = false;
              cEntry.shadowDisc.visible = false;
              realisticVfx.emitExplosionPlume(pos);
              realisticVfx.emitSmoke(pos, '#94a3b8', 8, 1.9, 0.75);
              weaponFx.spawnWave(pos, 7.5, 0.45, '#f59e0b');
              cur.audioEngine.playExplosion(0.55, { priority: false, distanceScale: 0.65 });
              if (shooterId === heroId && battleCfg.comboEvolution !== false) {
                heroEvo = registerHeroKillEvolution(heroEvo, 'cover').next;
              }
            }
          };

          const getHpScale = (targetMeta: SceneObject, targetId: string): number | undefined => {
            if (targetId === heroId) return undefined;
            return targetMeta.isBoss
              ? BATTLE_BOSS_MAX_HP_SCALE
              : isMonsterAsset(targetMeta)
                ? BATTLE_MONSTER_MAX_HP_SCALE
                : isGankMotorAsset(targetMeta)
                  ? BATTLE_GANK_MAX_HP_SCALE
                  : 1;
          };

          const detonateExplosiveBarrel = (barrelId: string, shooterId: string, depth = 0) => {
            if (depth > 4 || detonatedBarrelIds.has(barrelId)) return;
            const bEntry = rigMap.get(barrelId);
            if (!bEntry || !bEntry.meta.isExplosiveBarrel) return;
            detonatedBarrelIds.add(barrelId);
            brokenSet.add(barrelId);
            bEntry.rig.root.visible = false;
            bEntry.shadowDisc.visible = false;

            const originPt = bEntry.rig.root.position.clone();
            realisticVfx.emitExplosionPlume(originPt);
            realisticVfx.emitFlame(originPt, 2.1, 1.3);
            realisticVfx.emitSparks(originPt, 26, 1.8);
            realisticVfx.emitSmoke(originPt, '#3f3f46', 10, 2.2, 0.9);
            weaponFx.spawnWave(originPt, BATTLE_BARREL_BLAST_RADIUS * 1.15, 0.65, '#f97316');
            const camD = camera.position.distanceTo(originPt);
            cameraShake = Math.max(cameraShake, Math.max(0.18, 0.72 * Math.max(0.2, 1 - camD / 85)));
            if (camD < 95) {
              cur.audioEngine.playExplosion(0.85, {
                priority: shooterId === heroId,
                distanceScale: Math.max(0.18, 1 - camD / 100),
              });
            }

            const nearList: Array<{ id: string; x: number; y: number; z: number }> = [];
            rigMap.forEach((o, oid) => {
              if (oid === barrelId || !o.rig.root.visible) return;
              nearList.push({ id: oid, x: o.rig.root.position.x, y: o.rig.root.position.y, z: o.rig.root.position.z });
            });
            const hits = findChainExplosionTargets(originPt, nearList, BATTLE_BARREL_BLAST_RADIUS, barrelId);
            for (const h of hits) {
              const target = rigMap.get(h.id);
              if (!target) continue;
              if (target.meta.isExplosiveBarrel && !detonatedBarrelIds.has(h.id)) {
                detonateExplosiveBarrel(h.id, shooterId, depth + 1);
              } else if (isBattleCombatant(target.meta)) {
                const bag = battleAgentMap.get(h.id);
                if (bag && bag.respawnAt === null) {
                  const dmgRes = applyBattleDamage(
                    bag.hp,
                    false,
                    shooterId === heroId ? 1.4 * BATTLE_HERO_DAMAGE_MULT : 1.1,
                    clockElapsed,
                    h.id === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                    h.id === heroId,
                    getHpScale(target.meta, h.id),
                  );
                  bag.hp = dmgRes.nextHp;
                  bag.respawnAt = dmgRes.respawnAt;
                  if (dmgRes.justKo) {
                    realisticVfx.emitExplosionPlume(target.rig.root.position);
                    recordBattleKo(target.meta, h.id, shooterId, 'TONG PELEDAK', target.rig.root.position, false);
                  } else if (shooterId === heroId && h.id !== heroId) {
                    emitHitMarker('hit');
                  }
                }
              } else if (target.meta.isArenaCover) {
                damageArenaCover(h.id, 75, shooterId);
              } else if (target.meta.interaction === 'vehicle' || target.meta.interaction === 'aircraft') {
                applyVehicleFireDamage(h.id, shooterId === heroId ? 2.5 : 0.75);
              }
            }
          };

          const fireBattleWeapon = (
            shooterId: string,
            shooter: { rig: ModelRig; meta: SceneObject },
            spec: WeaponSpec,
            targetEntry: { rig: ModelRig; meta: SceneObject },
            targetId: string,
          ) => {
            const origin = {
              x: shooter.rig.root.position.x,
              y: shooter.rig.root.position.y,
              z: shooter.rig.root.position.z,
            };
            let yaw = shooter.rig.root.rotation.y;
            const aimYOffset = isMonsterAsset(targetEntry.meta) ? 2.5 : 1.35;
            const aimTarget = {
              x: targetEntry.rig.root.position.x,
              y: targetEntry.rig.root.position.y + aimYOffset,
              z: targetEntry.rig.root.position.z,
            };
            if (spec.weaponId === 'lava_breath' || spec.weaponId === 'citizen_blaster') {
              yaw = Math.atan2(-(aimTarget.x - origin.x), -(aimTarget.z - origin.z));
              shooter.rig.root.rotation.y = yaw;
            }
            const pitch = computeAimPitch(
              { x: origin.x, y: origin.y + spec.muzzleOffsetY, z: origin.z },
              aimTarget,
              spec.gravity,
              Math.max(20, spec.speed),
            );
            const shooterIsHeroRig = isHeroCharacter(shooter.meta) && !isNinjaAsset(shooter.meta);
            if (shooterIsHeroRig) robloxRecoilUntilMap.set(shooterId, clockElapsed + 0.28);
            const fX = -Math.sin(yaw);
            const fZ = -Math.cos(yaw);
            const rX = Math.cos(yaw);
            const rZ = -Math.sin(yaw);
            const sideHandOffset = shooterIsHeroRig ? 0.72 : 0;
            const muzzlePos = new THREE.Vector3(
              origin.x + rX * sideHandOffset + fX * spec.muzzleOffsetForward,
              origin.y + spec.muzzleOffsetY,
              origin.z + rZ * sideHandOffset + fZ * spec.muzzleOffsetForward,
            );

            const battleFireProf = getWeaponFireProfile(spec.weaponId);
            if (spec.mode === 'melee_slash') {
              // Blazing fire katana launch burst + hot embers
              realisticVfx.emitFlame(muzzlePos, shooterId === heroId ? 1.15 : 0.78, 0.85, battleFireProf.flameColor);
              realisticVfx.emitSparks(muzzlePos, shooterId === heroId ? 18 : 12, 1.15, battleFireProf.emberColor);
            } else if (spec.weaponId === 'bazoka_blok' || spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket' || spec.weaponId === 'raptor_baja_rocket') {
              const backPos = new THREE.Vector3(
                origin.x + rX * sideHandOffset - fX * 1.4,
                origin.y + spec.muzzleOffsetY - 0.1,
                origin.z + rZ * sideHandOffset - fZ * 1.4,
              );
              realisticVfx.emitFlame(muzzlePos, shooterId === heroId ? 1.48 : 0.98, 0.65, battleFireProf.flameColor);
              realisticVfx.emitSparks(muzzlePos, shooterId === heroId ? 16 : 10, 1.1, battleFireProf.emberColor);
              realisticVfx.emitSmoke(backPos, '#94a3b8', 3, 1.0, 0.45);
            } else if (spec.weaponId === 'lava_breath') {
              monsterSlamUntilMap.set(shooterId, clockElapsed + 0.62);
              realisticVfx.emitFlame(muzzlePos, 2.35, 1.35, battleFireProf.flameColor);
              realisticVfx.emitSparks(muzzlePos, 24, 1.55, battleFireProf.emberColor);
              weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 10.5, 0.48, '#ff4500');
              if (shooterId === heroId) cameraShake = Math.max(cameraShake, 0.26);
            } else if (spec.weaponId === 'citizen_blaster') {
              realisticVfx.emitFlame(muzzlePos, 1.25, 0.78, battleFireProf.flameColor);
              realisticVfx.emitSparks(muzzlePos, 18, 1.3, battleFireProf.emberColor);
              weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 6.2, 0.34, '#ff7700');
            } else if (shooterId === heroId) {
              realisticVfx.emitFlame(muzzlePos, battleFireProf.muzzleFlameIntensity, battleFireProf.muzzleFlameSpread, battleFireProf.flameColor);
              realisticVfx.emitSparks(muzzlePos, battleFireProf.muzzleSparkCount, 0.95, battleFireProf.emberColor);
            } else {
              realisticVfx.emitFlame(muzzlePos, battleFireProf.muzzleFlameIntensity * 0.68, battleFireProf.muzzleFlameSpread * 0.85, battleFireProf.flameColor);
              realisticVfx.emitSparks(muzzlePos, Math.max(6, Math.round(battleFireProf.muzzleSparkCount * 0.55)), 0.78, battleFireProf.emberColor);
            }
            const sfxDist = camera.position.distanceTo(muzzlePos);
            const sfxOpts =
              shooterId === heroId
                ? { priority: true, distanceScale: 1 }
                : sfxDist < 62
                  ? { priority: false, distanceScale: Math.max(0.1, 1 - sfxDist / 66) }
                  : null;
            if (sfxOpts) cur.audioEngine.playWeaponFire(spec.weaponId, sfxOpts);

            const evoDmgMult = shooterId === heroId && battleCfg.comboEvolution !== false ? heroEvo.damageMult : 1;
            const dmgMult = (shooterId === heroId ? BATTLE_HERO_DAMAGE_MULT : 1) * evoDmgMult;
            const isSniperShot = spec.weaponId === 'sniper_rail';
            if (shooterId === heroId) {
              cameraShake = Math.max(cameraShake, isSniperShot ? 0.24 : spec.damage > 0.4 ? 0.12 : 0.06);
            }

            if (spec.mode === 'beam') {
              const aimPt = computeSniperAimPoint(targetEntry.rig.root.position, isMonsterAsset(targetEntry.meta));
              const endPt = new THREE.Vector3(aimPt.x, aimPt.y, aimPt.z);
              if (shooterId === heroId && isSniperShot) {
                const dx = aimPt.x - origin.x;
                const dz = aimPt.z - origin.z;
                shooter.rig.root.rotation.y = Math.atan2(-dx, -dz);
              }
              const aimVec = endPt.clone().sub(camera.position);
              const aimLen = aimVec.length();
              const aimUnit = aimLen > 0.01 ? aimVec.multiplyScalar(1 / aimLen) : new THREE.Vector3(0, 0, -1);
              const isScopeShot = shooterId === heroId && isSniperShot && battleEffectiveCamPreset === 'sniper';
              const beamOrigin = isScopeShot
                ? camera.position
                    .clone()
                    .addScaledVector(aimUnit, Math.min(4.2, aimLen * 0.2))
                    .add(new THREE.Vector3(0, -0.06, 0))
                : muzzlePos;
              weaponFx.showLaser(beamOrigin, endPt, battleFireProf.flameColor, isSniperShot ? 0.28 : 0.3, isScopeShot);
              weaponFx.spawnWave(endPt, isSniperShot ? 7.8 : 6.2, 0.36, battleFireProf.waveColor);
              realisticVfx.emitFireExplosion(endPt, battleFireProf.impactFlameScale * 0.85, isSniperShot ? 22 : 16, battleFireProf.flameColor);
              // Trigger nearby explosive barrel if beam clips close to one
              if (shooterId === heroId || Math.random() < 0.35) {
                rigMap.forEach((be, bid) => {
                  if (be.meta.isExplosiveBarrel && !detonatedBarrelIds.has(bid) && be.rig.root.position.distanceTo(endPt) < 7.5) {
                    detonateExplosiveBarrel(bid, shooterId, 0);
                  }
                });
              }
              if (isBattleCombatant(targetEntry.meta)) {
                const tBag = battleAgentMap.get(targetId);
                if (tBag && tBag.respawnAt === null) {
                  const res = applyBattleDamage(
                    tBag.hp,
                    false,
                    spec.damage * 0.65 * dmgMult,
                    clockElapsed,
                    targetId === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                    targetId === heroId,
                    getHpScale(targetEntry.meta, targetId),
                  );
                  tBag.hp = res.nextHp;
                  tBag.respawnAt = res.respawnAt;
                  if (res.justKo) {
                    realisticVfx.emitExplosionPlume(endPt);
                    if (shooterId === heroId) {
                      cur.audioEngine.playExplosion(0.55, { priority: true, distanceScale: 1 });
                    } else if (sfxDist < 72) {
                      cur.audioEngine.playExplosion(0.5, { priority: false, distanceScale: Math.max(0.1, 1 - sfxDist / 76) });
                    }
                    recordBattleKo(targetEntry.meta, targetId, shooterId, shooter.meta.name, endPt, isSniperShot);
                  } else if (shooterId === heroId && targetId !== heroId) {
                    emitHitMarker('hit');
                    if (Math.random() < 0.25) {
                      cur.audioEngine.playVocalReaction('yelp', { distanceScale: 0.65 });
                    }
                  } else if (targetId === heroId) {
                    cur.audioEngine.playVocalReaction(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: 0.8 });
                  }
                }
              } else {
                const prevStage = fireStateMap.get(targetId)?.stage;
                applyVehicleFireDamage(targetId, Math.max(0.12, spec.damage * 0.8 * dmgMult));
                if (shooterId === heroId) emitHitMarker('hit');
                const nextStage = fireStateMap.get(targetId)?.stage;
                if (prevStage !== 'exploded' && nextStage === 'exploded') {
                  battleStats.carKos += 1;
                  battleStats.lastEvent = `HANCURKAN ${targetEntry.meta.name}!`;
                  if (shooterId === heroId) emitHitMarker('kill');
                }
              }
              return;
            }

            if (spec.mode === 'melee_slash') {
              const prevLeap = ninjaLeapMap.get(shooterId);
              // Always launch an unmistakable jump-slash combo (0 -> 1 spin -> 2 heavy X-slam finisher)!
              if (!prevLeap || clockElapsed - prevLeap.startedAt >= prevLeap.duration) {
                const comboStep = nextNinjaComboStep(prevLeap?.comboStep ?? -1);
                const dx = targetEntry.rig.root.position.x - origin.x;
                const dz = targetEntry.rig.root.position.z - origin.z;
                const dist = Math.hypot(dx, dz) || 1;
                const dirX = dx / dist;
                const dirZ = dz / dist;
                const duration = comboStep === 2 ? 0.68 : comboStep === 1 ? 0.6 : 0.56;
                const peak =
                  comboStep === 2
                    ? NINJA_FINISHER_HEIGHT
                    : Math.min(5.2, Math.max(NINJA_CLOSE_JUMP_HEIGHT, dist * 0.28));
                ninjaLeapMap.set(shooterId, {
                  startedAt: clockElapsed,
                  duration,
                  lastLeapAt: clockElapsed,
                  peak,
                  dirX,
                  dirZ,
                  comboStep,
                  impactDone: false,
                  landingDone: false,
                  targetId,
                  dashSpeed: Math.max(12, Math.min(30, dist / 0.36)),
                });
                ninjaSlashMap.set(shooterId, { startedAt: clockElapsed, duration: 0.32, flip: comboStep === 1 });
                const launchCenter = new THREE.Vector3(origin.x, origin.y, origin.z);
                realisticVfx.emitFlame(launchCenter, 1.0, 1.0, battleFireProf.flameColor);
                realisticVfx.emitMist(launchCenter, '#fb923c', 5, 1.0);
                weaponFx.spawnSlashArc(launchCenter, yaw, 3.4, battleFireProf.flameColor, 0.26, comboStep === 1, 0.28);
              }
              return;
            }

            if (spec.mode === 'radial_wave') {
              const center = new THREE.Vector3(origin.x, origin.y, origin.z);
              weaponFx.spawnWave(center, spec.blastRadius, spec.ttlSec, battleFireProf.waveColor);
              realisticVfx.emitFlame(center, battleFireProf.muzzleFlameIntensity, battleFireProf.muzzleFlameSpread, battleFireProf.flameColor);
              realisticVfx.emitSparks(center, battleFireProf.muzzleSparkCount, 1.25, battleFireProf.emberColor);
              realisticVfx.emitMist(center, battleFireProf.emberColor, 6, 1.25);
              if (targetEntry.rig.root.position.distanceTo(center) <= spec.blastRadius + 2) {
                if (isBattleCombatant(targetEntry.meta)) {
                  const tBag = battleAgentMap.get(targetId);
                  if (tBag && tBag.respawnAt === null && spec.damage > 0) {
                    const res = applyBattleDamage(
                      tBag.hp,
                      false,
                      spec.damage * 0.7 * dmgMult,
                      clockElapsed,
                      targetId === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      targetId === heroId,
                      getHpScale(targetEntry.meta, targetId),
                    );
                    tBag.hp = res.nextHp;
                    tBag.respawnAt = res.respawnAt;
                    if (res.justKo) {
                      realisticVfx.emitExplosionPlume(targetEntry.rig.root.position);
                      recordBattleKo(targetEntry.meta, targetId, shooterId, shooter.meta.name, targetEntry.rig.root.position, false);
                    } else if (shooterId === heroId && targetId !== heroId) {
                      emitHitMarker('hit');
                    }
                  }
                } else if (spec.damage > 0) {
                  applyVehicleFireDamage(targetId, spec.damage * 0.85 * dmgMult);
                  if (shooterId === heroId) emitHitMarker('hit');
                }
              }
              return;
            }

            if (spec.mode === 'water_stream') {
              manualWaterJetUntil = clockElapsed + 0.35;
              manualWaterJetOrigin.copy(muzzlePos);
              manualWaterJetTarget.set(aimTarget.x, aimTarget.y, aimTarget.z);
              realisticVfx.emitMist(manualWaterJetTarget, '#e0f2fe', 4, 1.2);
              return;
            }

            const baseOffsets = spec.mode === 'dual_projectile' ? [-0.65, 0.65] : [0];
            const evoBurst = shooterId === heroId && battleCfg.comboEvolution !== false ? heroEvo.burstCount : 1;
            const offsets =
              evoBurst >= 3
                ? [-0.95, 0, 0.95]
                : evoBurst === 2 && baseOffsets.length === 1
                  ? [-0.55, 0.55]
                  : baseOffsets;
            for (const side of offsets) {
              const sp = computeWeaponSpawn(origin, yaw, pitch, spec, side);
              const mPos = new THREE.Vector3(sp.pos.x, sp.pos.y, sp.pos.z);
              const mVel = new THREE.Vector3(sp.vel.x, sp.vel.y, sp.vel.z);
              weaponFx.spawnProjectile(
                mPos,
                mVel,
                spec,
                shooterId,
                spec.mode === 'homing' ? targetId : null,
              );
            }
          };

          const allCandidates: BattleTargetCandidate[] = [];
          rigMap.forEach((e, cid) => {
            if (!e.meta.visible) return;
            const isCombatant = isBattleCombatant(e.meta);
            const isVeh = (e.meta.interaction === 'vehicle' || e.meta.interaction === 'aircraft') && !isGankMotorAsset(e.meta);
            if (!isCombatant && !isVeh) return;
            const bag = isCombatant ? battleAgentMap.get(cid) : undefined;
            const fs = isVeh ? fireStateMap.get(cid) : undefined;
            const alive = isCombatant ? !bag || bag.respawnAt === null : fs?.stage !== 'exploded';
            allCandidates.push({
              id: cid,
              assetId: e.meta.assetId,
              interaction: e.meta.interaction,
              name: e.meta.name,
              x: e.rig.root.position.x,
              y: e.rig.root.position.y,
              z: e.rig.root.position.z,
              alive,
              isMainHero: cid === heroId,
              battleTeam: e.meta.battleTeam,
              isBoss: e.meta.isBoss,
            });
          });

          let heroTargetName: string | null = null;
          let rivalAliveCount = 0;
          let monsterAliveCount = 0;
          let gankAliveCount = 0;

          for (const [id, entry] of combatantEntries) {
            const isHero = id === heroId;
            const isMonster = isMonsterAsset(entry.meta);
            const isGank = isGankMotorAsset(entry.meta);
            let agent = battleAgentMap.get(id);
            if (!agent) {
              const p0 = pickRandomPatrolPoint(clockElapsed * 3.1 + id.length * 13 + entry.rig.root.position.x * 0.1, arenaLimit);
              const modes: BattleMoveMode[] = ['chase', 'roam_fire', 'retreat_fire'];
              agent = {
                targetId: null,
                patrolX: p0.x,
                patrolZ: p0.z,
                strafeDir: id.length % 2 === 0 ? 1 : -1,
                retargetAt: clockElapsed + 0.2,
                lastShotAt: clockElapsed - 2 + Math.random() * 0.6,
                strafeSwitchAt: clockElapsed + 2.2 + Math.random() * 2,
                moveMode: modes[id.length % modes.length],
                roamSwitchAt: clockElapsed + 2.4 + Math.random() * 2.2,
                hp: 1.0,
                respawnAt: null,
              };
              battleAgentMap.set(id, agent);
            }

            if (agent.respawnAt !== null) {
              const rag = battleRagdollMap.get(id);
              if (rag && clockElapsed < rag.until) {
                const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
                const stepped = stepRagdollBody(
                  entry.rig.root.position,
                  rag.vel,
                  rag.rot,
                  rag.angVel,
                  gy + 0.5,
                  dt,
                );
                rag.vel = stepped.vel;
                rag.rot = stepped.rot;
                entry.rig.root.position.set(stepped.pos.x, stepped.pos.y, stepped.pos.z);
                entry.rig.root.rotation.set(stepped.rot.x, stepped.rot.y, stepped.rot.z);
                entry.rig.root.visible = true;
                entry.shadowDisc.position.set(stepped.pos.x, gy + 0.04, stepped.pos.z);
                if (Math.random() < 0.45) {
                  realisticVfx.emitSmoke(entry.rig.root.position, '#64748b', 1, 0.72, 0.42);
                  realisticVfx.emitSparks(entry.rig.root.position, 2, 0.65);
                }
                continue;
              }
              battleRagdollMap.delete(id);
              entry.rig.root.rotation.x = 0;
              entry.rig.root.rotation.z = 0;
              entry.rig.root.visible = false;
              entry.shadowDisc.visible = false;
              const isWaveEnemy = battleCfg.waveMode && !isHero && entry.meta.battleTeam !== 'hero';
              if (!isWaveEnemy && clockElapsed >= agent.respawnAt) {
                const sp = pickRandomPatrolPoint(clockElapsed * 7.7 + id.length, arenaLimit * 0.9);
                const gy = sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
                entry.rig.root.position.set(sp.x, gy, sp.z);
                entry.rig.root.visible = true;
                entry.shadowDisc.visible = true;
                agent.hp = 1.0;
                agent.respawnAt = null;
                agent.retargetAt = clockElapsed;
                realisticVfx.emitMist(entry.rig.root.position, isHero ? '#34d399' : isMonster ? '#f97316' : '#f43f5e', 8, 1.3);
              } else {
                continue;
              }
            } else if (!isHero && entry.meta.battleTeam !== 'hero') {
              if (isMonster) monsterAliveCount += 1;
              else if (isGank) gankAliveCount += 1;
              else rivalAliveCount += 1;
            }

            // In Manual Battle Mode, let the player drive & shoot the hero themselves.
            if (isHero && battleCfg.manualControl) {
              const manualSpec = heroSniperActive
                ? {
                    ...SNIPER_WEAPON,
                    assetId: entry.meta.assetId,
                    vehicleName: entry.meta.name,
                    muzzleOffsetY: getWeaponForAsset(entry.meta.assetId).muzzleOffsetY,
                    muzzleOffsetForward: getWeaponForAsset(entry.meta.assetId).muzzleOffsetForward,
                  }
                : getWeaponForObject(entry.meta);
              battleHeroWeaponId = manualSpec.weaponId;
              battleHeroCooldownSec = manualSpec.cooldownSec;
              continue;
            }

            if (clockElapsed >= agent.strafeSwitchAt) {
              agent.strafeDir = agent.strafeDir === 1 ? -1 : 1;
              agent.strafeSwitchAt = clockElapsed + 1.8 + Math.random() * 2.4;
            }

            // Periodically pick a FAR destination across the map and switch between chase / roam_fire / retreat_fire
            if (clockElapsed >= (agent.roamSwitchAt ?? 0)) {
              const r = Math.random();
              agent.moveMode = r < 0.34 ? 'chase' : r < 0.74 ? 'roam_fire' : 'retreat_fire';
              agent.roamSwitchAt = clockElapsed + 2.8 + Math.random() * 2.6;
              let pp = pickRandomPatrolPoint(clockElapsed * 5.7 + id.length * 17 + Math.random() * 50, arenaLimit);
              for (let tries = 0; tries < 4; tries++) {
                if (Math.hypot(pp.x - entry.rig.root.position.x, pp.z - entry.rig.root.position.z) >= arenaLimit * 0.55) break;
                pp = pickRandomPatrolPoint(clockElapsed * 7.1 + tries * 29 + Math.random() * 100, arenaLimit);
              }
              agent.patrolX = pp.x;
              agent.patrolZ = pp.z;
            }

            const selfCand = allCandidates.find((c) => c.id === id);
            if (!selfCand) continue;

            if (clockElapsed >= agent.retargetAt || !agent.targetId) {
              const isHeroSniper = isHero && heroSniperActive;
              const nextT = pickBattleTarget(
                selfCand,
                allCandidates,
                battleCfg,
                clockElapsed * 1.9 + id.length + Math.random() * 9,
                isHeroSniper ? agent.targetId : null,
                arenaLimit,
                isHeroSniper,
              );
              agent.targetId = nextT?.id ?? null;
              agent.retargetAt = clockElapsed + (isHeroSniper ? 1.2 : isHero ? 3.8 : 2.9) + Math.random() * 1.6;
            }

            let targetEntry = agent.targetId ? rigMap.get(agent.targetId) : undefined;
            if (targetEntry) {
              const tc = allCandidates.find((c) => c.id === agent!.targetId);
              if (!tc || !tc.alive) {
                agent.targetId = null;
                targetEntry = undefined;
              }
            }
            if (isHero && targetEntry) {
              heroTargetName = targetEntry.meta.name;
              battleHeroTargetEntry = targetEntry;
            }

            const isChaseMode = battleCfg.battleMode === 'chase';
            if (isHero && isChaseMode && battleChasePts.length > 0) {
              const cp = battleChasePts[battleChaseIdx % battleChasePts.length];
              if (Math.hypot(cp.x - entry.rig.root.position.x, cp.z - entry.rig.root.position.z) < 18) {
                battleChaseIdx = (battleChaseIdx + 1) % battleChasePts.length;
              }
              const nextCp = battleChasePts[battleChaseIdx % battleChasePts.length];
              agent.patrolX = nextCp.x;
              agent.patrolZ = nextCp.z;
            }
            const isNinjaFighter = isNinjaAsset(entry.meta) && !(isHero && heroSniperActive);
            const isHeroArchetype = isRoboCopAsset(entry.meta) || isSuperheroAsset(entry.meta);
            const heroBracingSniper = isHero && heroSniperActive && Boolean(targetEntry) && battleEffectiveCamPreset === 'sniper';
            const cruiseSpd = isGank
              ? (isChaseMode ? 26 : 25)
              : isMonster
                ? (isChaseMode ? 24 : 22.5)
                : heroBracingSniper
                  ? 1.2
                  : isNinjaFighter
                    ? (isHero ? 31.5 : 27.5)
                    : isHeroArchetype
                      ? 21
                      : isHero
                        ? (isChaseMode ? 23.5 : heroSniperActive ? 10 : 20.5)
                        : 17.5;
            const shootRange = isHero && heroSniperActive
              ? Math.max(190, arenaLimit * 1.65)
              : isNinjaFighter
                ? NINJA_MELEE_REACH
                : isMonster
                  ? 110
                  : isHeroArchetype
                    ? 95
                    : isGank
                      ? 50
                      : 52;
            const effMoveMode: BattleMoveMode = heroBracingSniper
              ? 'chase'
              : isNinjaFighter || isMonster
                ? 'chase'
                : isChaseMode
                  ? (isHero ? 'roam_fire' : 'chase')
                  : (agent.moveMode ?? 'roam_fire');
            const move = computeBattleMovement(
              entry.rig.root.position,
              entry.rig.root.rotation.y,
              targetEntry ? targetEntry.rig.root.position : null,
              { x: agent.patrolX, z: agent.patrolZ },
              agent.strafeDir,
              cruiseSpd,
              dt,
              arenaLimit,
              shootRange,
              effMoveMode,
            );

            // Agile Ninja jump-dash leap & timed aerial plunge X-cross slam!
            let ninjaLeapOffsetY = 0;
            let leapDashX = 0;
            let leapDashZ = 0;
            let activeNinjaLeap = isNinjaFighter ? ninjaLeapMap.get(id) ?? null : null;
            if (isNinjaFighter && targetEntry) {
              const distTgt = move.distToTarget;
              const lastLeapAt = activeNinjaLeap?.lastLeapAt ?? -99;
              if (
                (!activeNinjaLeap || clockElapsed - activeNinjaLeap.startedAt >= activeNinjaLeap.duration) &&
                shouldNinjaLeap(distTgt, clockElapsed, lastLeapAt, NINJA_LEAP_COOLDOWN_SEC)
              ) {
                const dx = targetEntry.rig.root.position.x - entry.rig.root.position.x;
                const dz = targetEntry.rig.root.position.z - entry.rig.root.position.z;
                const len = Math.hypot(dx, dz) || 1;
                const comboStep = nextNinjaComboStep(activeNinjaLeap?.comboStep ?? -1);
                activeNinjaLeap = {
                  startedAt: clockElapsed,
                  duration: NINJA_LEAP_DURATION_SEC + (comboStep === 2 ? 0.08 : 0),
                  lastLeapAt: clockElapsed,
                  peak: comboStep === 2 ? NINJA_FINISHER_HEIGHT : Math.min(5.6, Math.max(NINJA_CLOSE_JUMP_HEIGHT, distTgt * 0.24)),
                  dirX: dx / len,
                  dirZ: dz / len,
                  comboStep,
                  impactDone: false,
                  landingDone: false,
                  targetId: agent.targetId,
                  dashSpeed: Math.max(18, Math.min(42, distTgt / 0.42)),
                };
                ninjaLeapMap.set(id, activeNinjaLeap);
                realisticVfx.emitMist(entry.rig.root.position, '#38bdf8', 5, 1.0);
              }
              if (activeNinjaLeap && clockElapsed - activeNinjaLeap.startedAt < activeNinjaLeap.duration) {
                const p = (clockElapsed - activeNinjaLeap.startedAt) / activeNinjaLeap.duration;
                const jFrame = computeNinjaJumpSlashFrame(p, activeNinjaLeap.peak, activeNinjaLeap.comboStep);
                ninjaLeapOffsetY = jFrame.yOffset;
                // Softly home toward target mid-air so jumps land right on moving enemies!
                const homedEntry = (activeNinjaLeap.targetId ? rigMap.get(activeNinjaLeap.targetId) : null) ?? targetEntry;
                if (homedEntry && homedEntry.rig.root.visible) {
                  const tx = homedEntry.rig.root.position.x - entry.rig.root.position.x;
                  const tz = homedEntry.rig.root.position.z - entry.rig.root.position.z;
                  const tLen = Math.hypot(tx, tz);
                  if (tLen > 2.2) {
                    activeNinjaLeap.dirX = activeNinjaLeap.dirX * 0.8 + (tx / tLen) * 0.2;
                    activeNinjaLeap.dirZ = activeNinjaLeap.dirZ * 0.8 + (tz / tLen) * 0.2;
                    const nLen = Math.hypot(activeNinjaLeap.dirX, activeNinjaLeap.dirZ) || 1;
                    activeNinjaLeap.dirX /= nLen;
                    activeNinjaLeap.dirZ /= nLen;
                  }
                }
                leapDashX = activeNinjaLeap.dirX * activeNinjaLeap.dashSpeed * jFrame.forwardBurst * dt;
                leapDashZ = activeNinjaLeap.dirZ * activeNinjaLeap.dashSpeed * jFrame.forwardBurst * dt;
                if (jFrame.shouldTriggerTrail && Math.random() < 0.55) {
                  realisticVfx.emitMist(
                    new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 1.1, entry.rig.root.position.z),
                    activeNinjaLeap.comboStep === 2 ? '#e0f2fe' : '#38bdf8',
                    2,
                    0.75,
                  );
                }
              } else {
                activeNinjaLeap = null;
              }
            }

            // Damped anti-clump repulsion so fighters glide smoothly apart instead of vibrating
            let pushForceX = 0;
            let pushForceZ = 0;
            for (const [otherId, otherEntry] of combatantEntries) {
              if (otherId === id || !otherEntry.rig.root.visible) continue;
              const rx = move.x - otherEntry.rig.root.position.x;
              const rz = move.z - otherEntry.rig.root.position.z;
              const rDist = Math.hypot(rx, rz);
              const minSep = isNinjaFighter ? 5.5 : 15;
              if (rDist > 0.05 && rDist < minSep) {
                const strength = ((minSep - rDist) / minSep) * (isNinjaFighter ? 4.5 : 9.5);
                pushForceX += (rx / rDist) * strength;
                pushForceZ += (rz / rDist) * strength;
              }
            }
            const repelVel = battleRepelVelMap.get(id) ?? { x: 0, z: 0 };
            const repelSmooth = 1 - Math.exp(-8 * dt);
            repelVel.x += (pushForceX - repelVel.x) * repelSmooth;
            repelVel.z += (pushForceZ - repelVel.z) * repelSmooth;
            battleRepelVelMap.set(id, repelVel);

            const finalX = Math.max(-arenaLimit, Math.min(arenaLimit, move.x + leapDashX + repelVel.x * dt));
            const finalZ = Math.max(-arenaLimit, Math.min(arenaLimit, move.z + leapDashZ + repelVel.z * dt));

            const rawGy = sampleWorldGround(cur.terrain, objs, finalX, finalZ);
            const prevGy = battleSmoothYMap.get(id);
            const gy = prevGy === undefined || Math.abs(rawGy - prevGy) > 3.5
              ? rawGy
              : prevGy + (rawGy - prevGy) * (1 - Math.exp(-18 * dt));
            battleSmoothYMap.set(id, gy);
            const battleElev = resolveActorSurfaceY({
              assetId: entry.meta.assetId,
              interaction: entry.meta.interaction,
              baseGroundY: gy,
              basePosY: entry.meta.position.y,
              waterVisible: waterMesh.visible,
              waterBaseY: activeBiomeWaterBaseY,
              clockSec: clockElapsed,
              phaseSeed: hashPhaseSeed(id),
              mode: 'battle',
              extraOffsetY: ninjaLeapOffsetY,
            });
            entry.rig.root.position.set(finalX, battleElev.y, finalZ);
            entry.rig.root.rotation.y = move.rotationY;
            entry.shadowDisc.position.set(finalX, gy + 0.04, finalZ);
            const airShadowOff = Math.max(0, battleElev.y - gy);
            entry.shadowDisc.scale.setScalar(airShadowOff > 0.2 ? Math.max(0.38, 1 - airShadowOff * 0.065) : 1);

            // Execute explosive Katana plunge X-cross slam & landing dust on leap connect!
            if (isNinjaFighter && activeNinjaLeap) {
              const p = (clockElapsed - activeNinjaLeap.startedAt) / activeNinjaLeap.duration;
              const jFrame = computeNinjaJumpSlashFrame(p, activeNinjaLeap.peak, activeNinjaLeap.comboStep);
              if (jFrame.shouldTriggerImpact && !activeNinjaLeap.impactDone) {
                activeNinjaLeap.impactDone = true;
                const isFinisher = activeNinjaLeap.comboStep === 2;
                const slamSpec = getWeaponForObject(entry.meta);
                const center = new THREE.Vector3(finalX, gy, finalZ);
                const impactCenter = new THREE.Vector3(finalX, gy + 0.65, finalZ);
                weaponFx.spawnCrossSlash(
                  impactCenter,
                  move.rotationY,
                  isFinisher ? 6.4 : 5.1,
                  isFinisher ? '#fef08a' : '#ff4d00',
                  isFinisher ? 0.52 : 0.44,
                  isFinisher,
                );
                weaponFx.spawnWave(center, isFinisher ? 13.5 : 8.5, isFinisher ? 0.52 : 0.4, isFinisher ? '#ff6a00' : '#ff4500');
                realisticVfx.emitFireExplosion(
                  new THREE.Vector3(
                    finalX - Math.sin(move.rotationY) * 1.9,
                    gy + 1.0,
                    finalZ - Math.cos(move.rotationY) * 1.9,
                  ),
                  isFinisher ? 1.55 : 1.15,
                  isFinisher ? 30 : 20,
                  '#ff4d00',
                );
                realisticVfx.emitMist(center, '#fb923c', isFinisher ? 7 : 4, isFinisher ? 1.25 : 0.95);
                cur.audioEngine.playWeaponFire('katana_slash', {
                  priority: isHero,
                  distanceScale: isHero ? 1 : Math.max(0.25, 1 - camera.position.distanceTo(center) / 68),
                });
                if (isHero) cameraShake = Math.max(cameraShake, isFinisher ? 0.36 : 0.24);
                const reach = NINJA_MELEE_REACH + (isFinisher ? 3.5 : 2.0);
                const evoDmgMult = isHero && battleCfg.comboEvolution !== false ? heroEvo.damageMult : 1;
                const dmgMult = (isHero ? BATTLE_HERO_DAMAGE_MULT : 1) * evoDmgMult * (isFinisher ? 1.45 : 1.0);
                for (const [cid, candEntry] of combatantEntries) {
                  if (cid === id || !candEntry.rig.root.visible) continue;
                  const d = Math.hypot(candEntry.rig.root.position.x - finalX, candEntry.rig.root.position.z - finalZ);
                  if (d > reach) continue;
                  const dx = candEntry.rig.root.position.x - finalX;
                  const dz = candEntry.rig.root.position.z - finalZ;
                  const len = Math.hypot(dx, dz) || 1;
                  const kb = isFinisher ? 4.8 : 2.8;
                  candEntry.rig.root.position.x += (dx / len) * kb;
                  candEntry.rig.root.position.z += (dz / len) * kb;
                  realisticVfx.emitSparks(
                    new THREE.Vector3(candEntry.rig.root.position.x, candEntry.rig.root.position.y + 1.5, candEntry.rig.root.position.z),
                    isFinisher ? 18 : 12,
                    1.2,
                  );
                  if (isBattleCombatant(candEntry.meta)) {
                    const tBag = battleAgentMap.get(cid);
                    if (tBag && tBag.respawnAt === null) {
                      const res = applyBattleDamage(
                        tBag.hp,
                        false,
                        slamSpec.damage * 0.9 * dmgMult,
                        clockElapsed,
                        cid === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                        cid === heroId,
                        getHpScale(candEntry.meta, cid),
                      );
                      tBag.hp = res.nextHp;
                      tBag.respawnAt = res.respawnAt;
                      if (res.justKo) {
                        realisticVfx.emitExplosionPlume(candEntry.rig.root.position);
                        recordBattleKo(candEntry.meta, cid, id, entry.meta.name, candEntry.rig.root.position, false);
                      } else if (isHero && cid !== heroId) {
                        emitHitMarker('hit');
                        if (Math.random() < 0.4) cur.audioEngine.playVocalReaction('yelp', { distanceScale: 0.72 });
                      } else if (cid === heroId) {
                        cur.audioEngine.playVocalReaction(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: 0.8 });
                      }
                    }
                  } else {
                    applyVehicleFireDamage(cid, slamSpec.damage * 0.95 * dmgMult);
                    if (isHero) emitHitMarker('hit');
                  }
                }
                rigMap.forEach((be, bid) => {
                  if (be.meta.isExplosiveBarrel && !detonatedBarrelIds.has(bid) && be.rig.root.position.distanceTo(center) < reach) {
                    detonateExplosiveBarrel(bid, id, 0);
                  } else if (be.meta.isArenaCover && be.rig.root.position.distanceTo(center) < reach) {
                    damageArenaCover(bid, isFinisher ? 130 : 85, id);
                  }
                });
              }
              if (jFrame.phase === 'recover' && !activeNinjaLeap.landingDone) {
                activeNinjaLeap.landingDone = true;
                realisticVfx.emitSmoke(new THREE.Vector3(finalX, gy + 0.25, finalZ), '#cbd5e1', 5, 1.1, 0.42);
              }
            }

            if (isHeroCharacter(entry.meta) || (entry.meta.interaction === 'character' && !isMonster)) {
              animateRobloxWalkPose(entry.rig, id, move.speed, false, isNinjaAsset(entry.meta));
            } else if (isMonster) {
              const slamUntil = monsterSlamUntilMap.get(id) ?? -99;
              const slamProg = clockElapsed < slamUntil ? Math.max(0, Math.min(1, 1 - (slamUntil - clockElapsed) / 0.62)) : null;
              const mp = computeMonsterStompPose(clockElapsed, move.speed, hashPhaseSeed(id), slamProg);
              if (entry.rig.limbs.length >= 4) {
                entry.rig.limbs[0].rotation.x = mp.legLX;
                entry.rig.limbs[1].rotation.x = mp.legRX;
                entry.rig.limbs[2].rotation.x = mp.armLX;
                entry.rig.limbs[3].rotation.x = mp.armRX;
              }
              entry.rig.bodyGroup.rotation.x = mp.bodyPitch;
              entry.rig.bodyGroup.rotation.z = mp.bodyRoll;
              entry.rig.bodyGroup.position.y = mp.bodyY;
            } else if (battleElev.isAirborne) {
              const am = computeAircraftMotion({
                assetId: entry.meta.assetId,
                speed: move.speed,
                basePitch: 0,
                baseRoll: move.distToTarget < 34 ? agent.strafeDir * -0.22 : 0,
                isFlown: true,
                altitudeAboveGround: Math.max(0, battleElev.y - gy),
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
              entry.rig.bodyGroup.position.y = am.hoverOffsetY;
            } else if (entry.meta.assetId === 'kapal_laut') {
              const bm = computeBoatMotion({
                speed: move.speed,
                basePitch: 0,
                baseRoll: move.distToTarget < 28 ? agent.strafeDir * -0.06 : 0,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
              entry.rig.bodyGroup.position.y = bm.heaveY;
            } else if (isGank) {
              const bNorm = sampleTerrainNormal(cur.terrain, finalX, finalZ);
              const ch = stepVehicleChassis(getChassisState(id), {
                assetId: entry.meta.assetId,
                speed: move.speed,
                yaw: move.rotationY,
                groundY: gy,
                normal: bNorm,
                targetSteer: move.distToTarget < 28 ? agent.strafeDir * 0.24 : 0,
                clockSec: clockElapsed,
                dt,
                phaseSeed: hashPhaseSeed(id),
              });
              const strafeLean = move.distToTarget < 28 ? agent.strafeDir * -0.14 : 0;
              entry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll + strafeLean);
              entry.rig.bodyGroup.position.y = ch.bodyOffsetY;
              entry.rig.wheels.forEach((w) => {
                w.rotation.x -= ch.wheelDelta;
              });
              entry.rig.frontSteerPivots.forEach((p) => {
                p.rotation.y = ch.steerAngle;
              });
              if (move.speed > 6 && Math.random() < 0.16) {
                const fwdX = -Math.sin(move.rotationY);
                const fwdZ = -Math.cos(move.rotationY);
                realisticVfx.emitSmoke(
                  new THREE.Vector3(finalX - fwdX * 1.4, gy + 0.45, finalZ - fwdZ * 1.4),
                  '#94a3b8',
                  1,
                  0.45,
                  0.22,
                );
              }
            } else if (entry.rig.wheels.length > 0) {
              // Vehicle Battle Mode: terrain-aligned pitch/roll, squat/dive, heave & radius-accurate wheel spin
              const bNorm = sampleTerrainNormal(cur.terrain, finalX, finalZ);
              const ch = stepVehicleChassis(getChassisState(id), {
                assetId: entry.meta.assetId,
                speed: move.speed,
                yaw: move.rotationY,
                groundY: gy,
                normal: bNorm,
                targetSteer: move.distToTarget < 28 ? agent.strafeDir * 0.2 : 0,
                clockSec: clockElapsed,
                dt,
                phaseSeed: hashPhaseSeed(id),
              });
              entry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
              entry.rig.bodyGroup.position.y = ch.bodyOffsetY;
              entry.rig.wheels.forEach((w) => {
                w.rotation.x -= ch.wheelDelta;
              });
              entry.rig.frontSteerPivots.forEach((p) => {
                p.rotation.y = ch.steerAngle;
              });
            }

            const ds = dynMap.get(id);
            if (ds) {
              ds.position = { x: finalX, y: battleElev.y, z: finalZ };
              ds.rotationY = move.rotationY;
              ds.speed = move.speed;
            }

            const baseSpec =
              isHero && heroSniperActive
                ? (() => {
                    const host = getWeaponForAsset(entry.meta.assetId);
                    return {
                      ...SNIPER_WEAPON,
                      assetId: entry.meta.assetId,
                      vehicleName: entry.meta.name,
                      muzzleOffsetY: host.muzzleOffsetY,
                      muzzleOffsetForward: host.muzzleOffsetForward,
                    };
                  })()
                : isHero || isHeroCharacter(entry.meta) || isMonster || isGank || entry.meta.assetId === 'police_car' || (entry.meta.weaponOverride && entry.meta.weaponOverride !== 'default')
                  ? getWeaponForObject(entry.meta)
                  : (() => {
                      const chosenId = pickRivalWeaponId(id);
                      const ws = getWeaponById(chosenId);
                      const host = getWeaponForAsset('roblox_avatar');
                      return ws
                        ? {
                            ...ws,
                            assetId: host.assetId,
                            vehicleName: host.vehicleName,
                            muzzleOffsetY: host.muzzleOffsetY,
                            muzzleOffsetForward: host.muzzleOffsetForward,
                          }
                        : host;
                    })();

            const roleCdMult = isHero
              ? 0.92 * (battleCfg.comboEvolution !== false ? heroEvo.cooldownMult : 1)
              : isMonster
                ? 0.92
                : isHeroArchetype
                  ? 0.95
                  : isGank
                    ? 1.42
                    : 1.58;
            const effCooldown = Math.max(
              0.16,
              (baseSpec.cooldownSec * roleCdMult) / Math.max(0.4, battleCfg.fireRateMult || 1),
            );
            if (isHero) {
              battleHeroWeaponId = baseSpec.weaponId;
              battleHeroCooldownSec = effCooldown;
              battleHeroLastShotAt = agent.lastShotAt;
            }
            const allowMeleeOrShoot =
              isNinjaFighter && targetEntry
                ? canNinjaMeleeSlash(move.distToTarget, NINJA_MELEE_REACH)
                : isMonster && targetEntry
                  ? move.distToTarget <= shootRange
                  : move.shouldShoot;
            if (
              allowMeleeOrShoot &&
              targetEntry &&
              agent.targetId &&
              clockElapsed - agent.lastShotAt >= effCooldown
            ) {
              agent.lastShotAt = clockElapsed;
              if (isHero) battleHeroLastShotAt = clockElapsed;
              fireBattleWeapon(id, entry, baseSpec, targetEntry, agent.targetId);
            }
          }

          // #50 Opening Hook Explosion timed to fire right after auto-record starts so Shorts capture it!
          if (!battleHookDone && battleCfg.openingHook !== false && battleHeroEntry && clockElapsed - battleStartElapsed >= battleHookTriggerAt) {
            battleHookDone = true;
            const hp = battleHeroEntry.rig.root.position;
            const hy = battleHeroEntry.rig.root.rotation.y;
            const hx = hp.x - Math.sin(hy) * 16;
            const hz = hp.z - Math.cos(hy) * 16;
            const hgy = sampleWorldGround(cur.terrain, objs, hx, hz);
            const hookPos = new THREE.Vector3(hx, hgy + 0.6, hz);
            realisticVfx.emitExplosionPlume(hookPos);
            realisticVfx.emitFlame(hookPos, 2.2, 1.3);
            realisticVfx.emitSparks(hookPos, 28, 1.9);
            weaponFx.spawnWave(hookPos, 18, 0.72, '#f97316');
            cameraShake = Math.max(cameraShake, 0.48);
            cur.audioEngine.playExplosion(0.85, { priority: true, distanceScale: 1 });
          }

          // #49 Hero Glowing Skin Aura Ring & Running Particle Trail
          if (battleHeroEntry && battleHeroEntry.rig.root.visible) {
            const skinPreset =
              HERO_SKIN_PRESETS.find((s) => s.id === battleCfg.heroSkin) ?? HERO_SKIN_PRESETS[1];
            const evoColor = battleCfg.comboEvolution !== false && heroEvo.level >= 2 ? heroEvo.auraColor : skinPreset.auraColor;
            const evoScale = battleCfg.comboEvolution !== false ? 1 + (heroEvo.level - 1) * 0.16 : 1;
            heroAuraMat.color.set(evoColor);
            const pulse = (1 + Math.sin(clockElapsed * 6.5) * 0.14) * evoScale;
            heroAuraRing.position.set(
              battleHeroEntry.rig.root.position.x,
              battleHeroEntry.rig.root.position.y + 0.24,
              battleHeroEntry.rig.root.position.z,
            );
            heroAuraRing.scale.setScalar(pulse);
            heroAuraRing.rotation.y += dt * (1.4 + (heroEvo.level - 1) * 0.6);
            heroAuraRing.visible = battleEffectiveCamPreset !== 'sniper';
            if (Math.random() < 0.26 && battleEffectiveCamPreset !== 'sniper') {
              realisticVfx.emitMist(battleHeroEntry.rig.root.position, skinPreset.trailColor, 1, 0.55);
            }
          } else {
            heroAuraRing.visible = false;
          }

          // #45 Parachute Air Drop Supply Crate
          if (battleCfg.airDrops !== false && battleHeroEntry) {
            if (!activeAirDrop && clockElapsed >= battleNextAirDropAt) {
              const sp = computeAirDropSpawn(battleHeroEntry.rig.root.position, arenaLimit, clockElapsed * 3.1);
              const gy = sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
              activeAirDrop = {
                x: sp.x,
                y: sp.startY,
                z: sp.z,
                groundY: gy,
                landed: false,
                color: sp.color,
                spawnedAt: clockElapsed,
              };
              adCrateMat.color.set(sp.color);
              adCrateMat.emissive.set(sp.color);
              adBeaconMat.color.set(sp.color);
              adCanopy.visible = true;
              airDropGroup.visible = true;
            }
            if (activeAirDrop) {
              if (!activeAirDrop.landed) {
                activeAirDrop.y = Math.max(activeAirDrop.groundY, activeAirDrop.y - dt * 7.8);
                if (Math.random() < 0.45) {
                  realisticVfx.emitSmoke(
                    new THREE.Vector3(activeAirDrop.x, activeAirDrop.y + 1.4, activeAirDrop.z),
                    activeAirDrop.color,
                    1,
                    0.95,
                    0.5,
                  );
                }
                if (activeAirDrop.y <= activeAirDrop.groundY + 0.05) {
                  activeAirDrop.landed = true;
                  adCanopy.visible = false;
                  weaponFx.spawnWave(new THREE.Vector3(activeAirDrop.x, activeAirDrop.groundY, activeAirDrop.z), 9, 0.5, activeAirDrop.color);
                }
              }
              airDropGroup.position.set(activeAirDrop.x, activeAirDrop.y, activeAirDrop.z);
              adCrate.rotation.y += dt * 0.9;
              adBeaconRing.scale.setScalar(1 + Math.sin(clockElapsed * 6) * 0.25);

              const distHero = Math.hypot(
                battleHeroEntry.rig.root.position.x - activeAirDrop.x,
                battleHeroEntry.rig.root.position.z - activeAirDrop.z,
              );
              if ((activeAirDrop.landed && distHero < 8.5) || clockElapsed - activeAirDrop.spawnedAt > 24) {
                if (activeAirDrop.landed && distHero < 8.5) {
                  const pt = new THREE.Vector3(activeAirDrop.x, activeAirDrop.groundY + 1, activeAirDrop.z);
                  weaponFx.spawnWave(pt, 16, 0.65, '#facc15');
                  realisticVfx.emitSparks(pt, 26, 1.7);
                  const hBag = heroId ? battleAgentMap.get(heroId) : undefined;
                  if (hBag) hBag.hp = 1.0;
                  cur.audioEngine.playExplosion(0.55, { priority: true, distanceScale: 1 });
                  cur.audioEngine.playVocalReaction('cheer', { priority: true, distanceScale: 0.88 });
                  cur.onAirDropPickup?.();
                  emitHitMarker('kill');
                }
                activeAirDrop = null;
                airDropGroup.visible = false;
                battleNextAirDropAt = clockElapsed + 11;
              }
            }
          } else {
            airDropGroup.visible = false;
            activeAirDrop = null;
          }

          // #46 Meteor / Airstrike Barrage with pulsing red ground warning rings
          if (battleCfg.airstrikeMode !== false && battleHeroEntry) {
            if (clockElapsed >= battleNextAirstrikeAt && airstrikes.every((s) => !s.active)) {
              const enemyPts: Array<{ x: number; y: number; z: number }> = [];
              for (const [cid, ce] of combatantEntries) {
                if (cid !== heroId && ce.rig.root.visible) {
                  enemyPts.push({ x: ce.rig.root.position.x, y: ce.rig.root.position.y, z: ce.rig.root.position.z });
                }
              }
              const targets = computeAirstrikeTargets(enemyPts, battleHeroEntry.rig.root.position, arenaLimit, 3, clockElapsed * 2.3);
              targets.forEach((t, i) => {
                const slot = airstrikes[i];
                if (!slot) return;
                const gy = sampleWorldGround(cur.terrain, objs, t.x, t.z);
                slot.active = true;
                slot.x = t.x;
                slot.z = t.z;
                slot.groundY = gy;
                slot.radius = t.radius;
                slot.startAt = clockElapsed + i * 0.25;
                slot.impactAt = slot.startAt + 1.55;
                slot.ring.position.set(t.x, gy + 0.16, t.z);
                slot.ring.scale.setScalar(t.radius);
                slot.ring.visible = true;
                slot.meteor.visible = false;
              });
              battleNextAirstrikeAt = clockElapsed + 9.5 + Math.random() * 4;
            }
            for (const s of airstrikes) {
              if (!s.active) continue;
              const progress = (clockElapsed - s.startAt) / Math.max(0.1, s.impactAt - s.startAt);
              if (progress < 0) continue;
              s.ring.scale.setScalar(s.radius * Math.max(0.28, 1 - progress * 0.72));
              s.ringMat.opacity = 0.45 + Math.sin(clockElapsed * 22) * 0.35;
              if (progress > 0.35 && progress < 1) {
                const mY = s.groundY + (1 - (progress - 0.35) / 0.65) * 62;
                s.meteor.position.set(s.x, mY, s.z);
                s.meteor.rotation.x += dt * 9;
                s.meteor.rotation.z += dt * 7;
                s.meteor.visible = true;
                if (Math.random() < 0.7) {
                  realisticVfx.emitFlame(s.meteor.position, 1.3, 0.9);
                  realisticVfx.emitSmoke(s.meteor.position, '#475569', 1, 1.1, 0.5);
                }
              }
              if (clockElapsed >= s.impactAt) {
                s.active = false;
                s.ring.visible = false;
                s.meteor.visible = false;
                const imp = new THREE.Vector3(s.x, s.groundY + 0.3, s.z);
                realisticVfx.emitExplosionPlume(imp);
                realisticVfx.emitFlame(imp, 2.4, 1.4);
                realisticVfx.emitSparks(imp, 28, 1.9);
                weaponFx.spawnWave(imp, s.radius * 2.1, 0.68, '#ef4444');
                cameraShake = Math.max(cameraShake, 0.45);
                const dCam = camera.position.distanceTo(imp);
                if (dCam < 95) cur.audioEngine.playExplosion(0.75, { priority: false, distanceScale: Math.max(0.15, 1 - dCam / 100) });
                const mSc = scorchPool[scorchIdx++ % scorchPool.length];
                mSc.mesh.position.set(s.x, s.groundY + 0.06, s.z);
                mSc.mesh.scale.setScalar(1.4);
                mSc.mesh.visible = true;
                mSc.mat.opacity = 0.78;
                mSc.life = 18;
                applyTerrainCraterAt(s.x, s.z, Math.max(5.5, s.radius * 0.9), 0.75);
                blastWorldProps(imp, s.radius + 2.5, 22);
                rigMap.forEach((o, oid) => {
                  if (!o.rig.root.visible) return;
                  const dist = o.rig.root.position.distanceTo(imp);
                  if (dist > s.radius + 2.5) return;
                  if (o.meta.isExplosiveBarrel && !detonatedBarrelIds.has(oid)) {
                    detonateExplosiveBarrel(oid, heroId ?? '', 0);
                  } else if (isBattleCombatant(o.meta) && oid !== heroId) {
                    const bag = battleAgentMap.get(oid);
                    if (bag && bag.respawnAt === null) {
                      const dr = applyBattleDamage(bag.hp, false, 1.6, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, false, getHpScale(o.meta, oid));
                      bag.hp = dr.nextHp;
                      bag.respawnAt = dr.respawnAt;
                      if (dr.justKo) {
                        recordBattleKo(o.meta, oid, heroId ?? '', 'METEOR', o.rig.root.position, false);
                      }
                    }
                  } else if (isTreeAsset(o.meta.assetId)) {
                    triggerTreeTopple(oid, o.rig.root.position.x - s.x, o.rig.root.position.z - s.z, 22);
                  } else if (o.meta.interaction === 'destructible' || isSolidObstacle(o.meta)) {
                    triggerSmashLaunch(oid, o.rig.root.position.x - s.x, o.rig.root.position.z - s.z, 22, isHeavyStructure(o.meta.assetId), false);
                  }
                });
              }
            }
          } else {
            airstrikes.forEach((s) => {
              s.active = false;
              s.ring.visible = false;
              s.meteor.visible = false;
            });
          }

          // Battle v4: Decay combo timer safely without dropping weapon evolution level
          if (battleCfg.comboEvolution !== false) {
            heroEvo = stepHeroEvolution(heroEvo, dt);
          }

          // Battle v4: Boss Telegraph Attack Patterns (ground slam & sweep lane)
          const bossCandidate = combatantEntries.find(
            ([cid, ce]) => cid !== heroId && ce.rig.root.visible && (ce.meta.isBoss || isMonsterAsset(ce.meta)),
          );
          if (battleCfg.bossTelegraphs !== false && bossCandidate && battleHeroEntry) {
            const [bossId, bossEnt] = bossCandidate;
            const bossAgent = battleAgentMap.get(bossId);
            if (
              bossAgent &&
              shouldBossSummonMinions(
                bossAgent.hp,
                bossSummonedIds.has(bossId),
                Boolean(bossEnt.meta.isBoss || isMonsterAsset(bossEnt.meta)),
              )
            ) {
              bossSummonedIds.add(bossId);
              const bp = bossEnt.rig.root.position;
              weaponFx.spawnWave(new THREE.Vector3(bp.x, bp.y + 0.35, bp.z), 22, 0.85, '#dc2626');
              realisticVfx.emitExplosionPlume(new THREE.Vector3(bp.x, bp.y + 1.4, bp.z));
              realisticVfx.emitSparks(new THREE.Vector3(bp.x, bp.y + 2.2, bp.z), 28, 1.8);
              cur.audioEngine.playVocalReaction('rage', { priority: true, distanceScale: 1 });
              cameraShake = Math.max(cameraShake, 0.45);
              cur.onBossSummonMinions?.({ x: bp.x, y: bp.y, z: bp.z });
              cur.onHighlightEvent?.(
                'boss_summon',
                'BOSS SUMMON: Pasukan Mini!',
                `${bossEnt.meta.name} mengamuk di bawah 50% HP dan memanggil bantuan!`,
                Math.max(0, clockElapsed - battleStartElapsed),
              );
            }
            if (!activeBossTelegraph && clockElapsed - battleLastTelegraphAt >= 6.8) {
              activeBossTelegraph = createBossTelegraphAttack(
                bossEnt.rig.root.position,
                battleHeroEntry.rig.root.position,
                clockElapsed,
                clockElapsed * 1.9 + bossId.length,
              );
              battleLastTelegraphAt = clockElapsed;
              cur.audioEngine.playVocalReaction('rage', { priority: true, distanceScale: 0.94 });
            }
            if (activeBossTelegraph) {
              const tRes = stepBossTelegraph(activeBossTelegraph, clockElapsed);
              const atk = activeBossTelegraph;
              const groundYAtk = sampleWorldGround(cur.terrain, objs, atk.x, atk.z) + 0.25;
              const flash = 0.55 + Math.sin(clockElapsed * (12 + tRes.progress * 18)) * 0.35;
              if (atk.kind === 'ground_slam') {
                teleLaneMesh.visible = false;
                teleRingMesh.visible = true;
                teleRingMesh.position.set(atk.x, groundYAtk, atk.z);
                teleRingMesh.scale.setScalar(atk.radius);
                teleRingMat.opacity = flash;
                teleFillMesh.visible = true;
                teleFillMesh.position.set(atk.x, groundYAtk - 0.03, atk.z);
                teleFillMesh.scale.setScalar(Math.max(1, atk.radius * tRes.progress));
                teleFillMat.opacity = 0.18 + tRes.progress * 0.42;
              } else {
                teleRingMesh.visible = false;
                teleFillMesh.visible = false;
                teleLaneMesh.visible = true;
                const cx = atk.x + atk.dirX * atk.length * 0.5;
                const cz = atk.z + atk.dirZ * atk.length * 0.5;
                teleLaneMesh.position.set(cx, groundYAtk, cz);
                teleLaneMesh.rotation.y = Math.atan2(atk.dirX, atk.dirZ);
                teleLaneMesh.scale.set(atk.width, 1, atk.length);
                teleLaneMat.opacity = 0.2 + tRes.progress * flash * 0.6;
              }
              if (tRes.phase === 'detonate') {
                atk.detonated = true;
                teleRingMesh.visible = false;
                teleFillMesh.visible = false;
                teleLaneMesh.visible = false;
                const impPt = new THREE.Vector3(
                  atk.kind === 'ground_slam' ? atk.x : atk.x + atk.dirX * atk.length * 0.45,
                  groundYAtk + 0.5,
                  atk.kind === 'ground_slam' ? atk.z : atk.z + atk.dirZ * atk.length * 0.45,
                );
                realisticVfx.emitExplosionPlume(impPt);
                realisticVfx.emitSparks(impPt, 30, 1.9);
                weaponFx.spawnWave(impPt, atk.kind === 'ground_slam' ? atk.radius * 1.4 : 16, 0.72, '#f43f5e');
                cameraShake = Math.max(cameraShake, 0.52);
                cur.audioEngine.playExplosion(0.8, { priority: true, distanceScale: 0.9 });
                rigMap.forEach((o, oid) => {
                  if (!o.rig.root.visible || oid === bossId) return;
                  if (!isPointInTelegraph(o.rig.root.position, atk)) return;
                  if (o.meta.isArenaCover) {
                    damageArenaCover(oid, 65, bossId);
                  } else if (o.meta.isExplosiveBarrel && !detonatedBarrelIds.has(oid)) {
                    detonateExplosiveBarrel(oid, bossId, 0);
                  } else if (isBattleCombatant(o.meta)) {
                    const bag = battleAgentMap.get(oid);
                    if (bag && bag.respawnAt === null) {
                      const dr = applyBattleDamage(
                        bag.hp,
                        false,
                        atk.damage,
                        clockElapsed,
                        oid === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                        oid === heroId,
                        getHpScale(o.meta, oid),
                      );
                      bag.hp = dr.nextHp;
                      bag.respawnAt = dr.respawnAt;
                      if (dr.justKo) {
                        recordBattleKo(o.meta, oid, bossId, bossEnt.meta.name, o.rig.root.position, false);
                      }
                    }
                  }
                });
                activeBossTelegraph = null;
              }
            }
          } else {
            activeBossTelegraph = null;
            teleRingMesh.visible = false;
            teleFillMesh.visible = false;
            teleLaneMesh.visible = false;
          }

          // Battle v4: Demolition Derby Mode (shrinking electric ring + ramming knockback)
          if (battleCfg.battleMode === 'derby') {
            derbyRingRadiusLive = computeDerbyRingRadius(clockElapsed - battleStartElapsed, Math.min(72, arenaLimit * 0.92), 20, 44);
            const anchorPos = derbyAnchor;
            const gyRing = sampleWorldGround(cur.terrain, objs, anchorPos.x, anchorPos.z) + 0.35;
            derbyRingMesh.visible = true;
            derbyRingMesh.position.set(anchorPos.x, gyRing, anchorPos.z);
            derbyRingMesh.scale.setScalar(derbyRingRadiusLive);
            derbyRingMat.opacity = 0.65 + Math.sin(clockElapsed * 8) * 0.25;
            derbyWallMesh.visible = true;
            derbyWallMesh.position.set(anchorPos.x, gyRing + 2.4, anchorPos.z);
            derbyWallMesh.scale.set(derbyRingRadiusLive, 1, derbyRingRadiusLive);

            for (const [cid, ce] of combatantEntries) {
              if (!ce.rig.root.visible) continue;
              const bag = battleAgentMap.get(cid);
              if (!bag || bag.respawnAt !== null) continue;
              if (isOutsideDerbyRing(ce.rig.root.position, anchorPos, derbyRingRadiusLive)) {
                const dr = applyBattleDamage(
                  bag.hp,
                  false,
                  0.14 * dt,
                  clockElapsed,
                  cid === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                  cid === heroId,
                  getHpScale(ce.meta, cid),
                );
                bag.hp = dr.nextHp;
                bag.respawnAt = dr.respawnAt;
                if (Math.random() < 0.22) realisticVfx.emitSparks(ce.rig.root.position, 2, 0.7);
                if (dr.justKo) recordBattleKo(ce.meta, cid, '', 'DERBY RING', ce.rig.root.position, false);
              }
            }
            for (let i = 0; i < combatantEntries.length; i++) {
              const [idA, entA] = combatantEntries[i];
              if (!entA.rig.root.visible) continue;
              const dsA = dynMap.get(idA);
              const bagA = battleAgentMap.get(idA);
              if (!bagA || bagA.respawnAt !== null) continue;
              for (let j = i + 1; j < combatantEntries.length; j++) {
                const [idB, entB] = combatantEntries[j];
                if (!entB.rig.root.visible) continue;
                const dsB = dynMap.get(idB);
                const bagB = battleAgentMap.get(idB);
                if (!bagB || bagB.respawnAt !== null) continue;
                const ram = computeDerbyRamImpact(
                  entA.rig.root.position,
                  entB.rig.root.position,
                  Math.abs(dsA?.speed ?? 12),
                  Math.abs(dsB?.speed ?? 12),
                );
                if (ram.hit) {
                  const heavyA =
                    entA.meta.assetId === 'monster_truck' ||
                    entA.meta.assetId === 'tank_mini' ||
                    entA.meta.assetId === 'tank_abrams' ||
                    entA.meta.assetId === 'tank_leopard' ||
                    entA.meta.assetId === 'tank_t90' ||
                    entA.meta.assetId === 'tank_merkava' ||
                    entA.meta.assetId === 'dump_truck';
                  const heavyB =
                    entB.meta.assetId === 'monster_truck' ||
                    entB.meta.assetId === 'tank_mini' ||
                    entB.meta.assetId === 'tank_abrams' ||
                    entB.meta.assetId === 'tank_leopard' ||
                    entB.meta.assetId === 'tank_t90' ||
                    entB.meta.assetId === 'tank_merkava' ||
                    entB.meta.assetId === 'dump_truck';
                  const spdA = Math.abs(dsA?.speed ?? 12);
                  const spdB = Math.abs(dsB?.speed ?? 12);
                  const relSpd = Math.hypot(spdA, spdB);
                  const bonusToA = computeRammingDamageBonus(relSpd, heavyB);
                  const bonusToB = computeRammingDamageBonus(relSpd, heavyA);
                  const pushDist = ram.knockback * dt * 0.9;
                  entA.rig.root.position.x -= ram.nx * pushDist;
                  entA.rig.root.position.z -= ram.nz * pushDist;
                  entB.rig.root.position.x += ram.nx * pushDist;
                  entB.rig.root.position.z += ram.nz * pushDist;
                  realisticVfx.emitSparks(entA.rig.root.position, 6, 0.9);
                  const dA = applyBattleDamage(bagA.hp, false, (ram.damageToA + bonusToA) * dt * 3, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, idA === heroId, getHpScale(entA.meta, idA));
                  const dB = applyBattleDamage(bagB.hp, false, (ram.damageToB + bonusToB) * dt * 3, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, idB === heroId, getHpScale(entB.meta, idB));
                  bagA.hp = dA.nextHp;
                  bagA.respawnAt = dA.respawnAt;
                  bagB.hp = dB.nextHp;
                  bagB.respawnAt = dB.respawnAt;
                  if (clockElapsed - lastRamHighlightAt > 4.5 && relSpd > 16) {
                    lastRamHighlightAt = clockElapsed;
                    cur.onHighlightEvent?.(
                      'ramming',
                      `Tabrakan Keras: ${entA.meta.name} vs ${entB.meta.name}`,
                      `Benturan kecepatan tinggi memicu percikan api!`,
                      Math.max(0, clockElapsed - battleStartElapsed),
                    );
                  }
                  if (dA.justKo) recordBattleKo(entA.meta, idA, idB, entB.meta.name, entA.rig.root.position, false);
                  if (dB.justKo) recordBattleKo(entB.meta, idB, idA, entA.meta.name, entB.rig.root.position, false);
                }
              }
            }
          } else {
            derbyRingMesh.visible = false;
            derbyWallMesh.visible = false;
          }

          // Melee Duel: Sword/hammer PARRY clash with golden sparks, thin slow-mo & dash knockback!
          if (clockElapsed - lastMeleeParryAt >= 1.8) {
            outerParry: for (let i = 0; i < combatantEntries.length; i++) {
              const [idA, entA] = combatantEntries[i];
              if (!entA.rig.root.visible) continue;
              const isMeleeA = canTriggerMeleeParry(entA.meta.assetId);
              if (!isMeleeA) continue;
              const swingA = Boolean(ninjaSlashMap.get(idA) || ninjaLeapMap.get(idA));
              if (!swingA) continue;
              for (let j = i + 1; j < combatantEntries.length; j++) {
                const [idB, entB] = combatantEntries[j];
                if (!entB.rig.root.visible) continue;
                const isMeleeB = canTriggerMeleeParry(entB.meta.assetId);
                if (!isMeleeB) continue;
                const swingB =
                  entB.meta.assetId !== 'ninja_unit' ||
                  Boolean(ninjaSlashMap.get(idB) || ninjaLeapMap.get(idB));
                const parry = checkMeleeParryClash({
                  posA: entA.rig.root.position,
                  posB: entB.rig.root.position,
                  isSwingingA: swingA,
                  isSwingingB: swingB,
                  nowSec: clockElapsed,
                  lastParryAtSec: lastMeleeParryAt,
                });
                if (parry.triggered) {
                  lastMeleeParryAt = clockElapsed;
                  const midVec = new THREE.Vector3(
                    parry.midpoint.x,
                    Math.max(entA.rig.root.position.y, entB.rig.root.position.y) + 1.6,
                    parry.midpoint.z,
                  );
                  realisticVfx.emitSparks(midVec, 24, 1.55);
                  weaponFx.spawnWave(new THREE.Vector3(midVec.x, midVec.y - 0.8, midVec.z), 7.5, 0.36, '#fde047');
                  slowMoState = triggerSlowMo(midVec, parry.slowMoDurationSec);
                  cameraShake = Math.max(cameraShake, 0.32);
                  cur.audioEngine.playExplosion(0.28, { priority: true, distanceScale: 0.9 });
                  const dx = entB.rig.root.position.x - entA.rig.root.position.x;
                  const dz = entB.rig.root.position.z - entA.rig.root.position.z;
                  const len = Math.hypot(dx, dz) || 1;
                  entA.rig.root.position.x -= (dx / len) * parry.knockbackDist;
                  entA.rig.root.position.z -= (dz / len) * parry.knockbackDist;
                  entB.rig.root.position.x += (dx / len) * parry.knockbackDist;
                  entB.rig.root.position.z += (dz / len) * parry.knockbackDist;
                  cur.onHighlightEvent?.(
                    'parry',
                    `PARRY CLASH! ${entA.meta.name} vs ${entB.meta.name}`,
                    'Benturan senjata memicu percikan emas & slow-mo!',
                    Math.max(0, clockElapsed - battleStartElapsed),
                  );
                  break outerParry;
                }
              }
            }
          }

          // Battle v4: King of the Hill / Capture Zone Mode
          if (battleCfg.battleMode === 'koth') {
            if (kothNeedsAnchor && battleHeroEntry) {
              const hp = battleHeroEntry.rig.root.position;
              kothZone = createKothZoneState(hp.x + 8, hp.z - 8, 13);
              kothNeedsAnchor = false;
            }
            const gyZone = sampleWorldGround(cur.terrain, objs, kothZone.x, kothZone.z) + 0.28;
            kothGroup.visible = true;
            kothGroup.position.set(kothZone.x, gyZone, kothZone.z);
            kothGroup.scale.set(kothZone.radius, 1, kothZone.radius);
            const enemyPts = combatantEntries
              .filter(([cid, ce]) => cid !== heroId && ce.rig.root.visible)
              .map(([, ce]) => ({ x: ce.rig.root.position.x, z: ce.rig.root.position.z }));
            const kRes = stepKothZone(
              kothZone,
              battleHeroEntry ? { x: battleHeroEntry.rig.root.position.x, z: battleHeroEntry.rig.root.position.z } : null,
              enemyPts,
              dt,
            );
            kothZone = kRes.next;
            const zColor =
              kothZone.status === 'capturing'
                ? '#10b981'
                : kothZone.status === 'contested'
                  ? '#f59e0b'
                  : '#38bdf8';
            kothMat.color.set(zColor);
            kothDiscMat.color.set(zColor);
            kothBeamMat.color.set(zColor);
            kothBeamMat.opacity = 0.08 + (kothZone.progressPct / 100) * 0.22;
            if (kRes.justCaptured) {
              const zp = new THREE.Vector3(kothZone.x, gyZone + 0.8, kothZone.z);
              weaponFx.spawnWave(zp, 20, 0.85, '#10b981');
              realisticVfx.emitSparks(zp, 34, 1.9);
              cur.audioEngine.playFireworkBurst();
              if (heroId) {
                const hb = battleAgentMap.get(heroId);
                if (hb) hb.hp = Math.min(1, hb.hp + 0.35);
              }
              if (battleCfg.comboEvolution !== false) {
                heroEvo = registerHeroKillEvolution(heroEvo, 'zone').next;
              }
              battleStats.lastEvent = `ZONE #${kothZone.capturesCount} CAPTURED!`;
              const nextSpot = pickNextKothAnchor(arenaLimit, clockElapsed * 2.1 + kothZone.capturesCount, kothZone.zoneIndex);
              kothZone = {
                ...kothZone,
                x: nextSpot.x,
                z: nextSpot.z,
                zoneIndex: nextSpot.zoneIndex,
                progressPct: 0,
                status: 'idle',
              };
            }
          } else {
            kothGroup.visible = false;
          }

          if (
            battleCfg.waveMode &&
            !battleWaveClearedPending &&
            clockElapsed - battleWaveStartAt > 2.2 &&
            rivalAliveCount + monsterAliveCount + gankAliveCount === 0
          ) {
            battleWaveClearedPending = true;
            cur.onWaveCleared?.(battleCfg.waveNumber ?? 1);
          }

          const heroBagLive = heroId ? battleAgentMap.get(heroId) : undefined;
          const totalKillsLive = computeBattleTotalKills(battleStats);
          const heroHpPctLive = Math.round((heroBagLive?.hp ?? 1) * 100);
          if (heroHpPctLive >= battleGhostHpPct) {
            battleGhostHpPct = heroHpPctLive;
          } else {
            battleGhostHpPct = Math.max(heroHpPctLive, battleGhostHpPct - dt * 28);
          }
          const cleanUsername = sanitizeHeroUsername(battleCfg.heroUsername);
          const heroPosLive = battleHeroEntry?.rig.root.position;
          const heroYawLive = battleHeroEntry?.rig.root.rotation.y ?? 0;
          const compassLive = computeCompassHeading(heroYawLive);
          const radarRangeLive = Math.max(48, Math.min(95, arenaLimit * 1.15));
          const minimapBlipsLive: BattleMinimapBlip[] = [];
          if (heroPosLive) {
            minimapBlipsLive.push({
              id: 'hero',
              kind: 'hero',
              nx: 0,
              ny: 0,
              yawRad: heroYawLive,
            });
            for (const [cid, ce] of combatantEntries) {
              if (cid === heroId || !ce.rig.root.visible) continue;
              const p = projectMinimapBlip(ce.rig.root.position.x, ce.rig.root.position.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
              minimapBlipsLive.push({
                id: cid,
                kind: ce.meta.isBoss
                  ? 'boss'
                  : isMonsterAsset(ce.meta)
                    ? 'monster'
                    : isGankMotorAsset(ce.meta)
                      ? 'gank'
                      : 'rival',
                nx: p.nx,
                ny: p.ny,
                clamped: p.clamped,
              });
            }
            if (activeAirDrop) {
              const p = projectMinimapBlip(activeAirDrop.x, activeAirDrop.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
              minimapBlipsLive.push({ id: 'airdrop', kind: 'airdrop', nx: p.nx, ny: p.ny, clamped: p.clamped });
            }
            airstrikes.forEach((s, idx) => {
              if (!s.active) return;
              const p = projectMinimapBlip(s.x, s.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
              minimapBlipsLive.push({ id: `m_${idx}`, kind: 'meteor', nx: p.nx, ny: p.ny, clamped: p.clamped });
            });
            if (battleCfg.battleMode === 'koth') {
              const p = projectMinimapBlip(kothZone.x, kothZone.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
              minimapBlipsLive.push({ id: 'koth_zone', kind: 'zone', nx: p.nx, ny: p.ny, clamped: p.clamped });
            }
          }

          battleKillFeed = pruneKillFeed(battleKillFeed, clockElapsed, 6.5);
          const streakActiveLabel =
            battleStreak.label && clockElapsed - battleStreak.lastKoAt <= 2.4
              ? battleStreak.label
              : null;

          const lockedDistMLive =
            battleHeroEntry && battleHeroTargetEntry
              ? Math.round(battleHeroEntry.rig.root.position.distanceTo(battleHeroTargetEntry.rig.root.position))
              : null;
          const weaponHudLive = getEnglishWeaponHudInfo(battleHeroWeaponId, {
            cooldownPct: formatWeaponCooldownPct(clockElapsed - battleHeroLastShotAt, battleHeroCooldownSec),
            cooldownSec: battleHeroCooldownSec,
            fireRateMult: battleCfg.fireRateMult || 1,
            lockedDistM: lockedDistMLive,
          });

          const activeEventBadgeLive: BattleEventBadge | null = (() => {
            if (activeAirDrop && heroPosLive) {
              const d = Math.round(Math.hypot(activeAirDrop.x - heroPosLive.x, activeAirDrop.z - heroPosLive.z));
              return {
                kind: 'AIRDROP',
                label: activeAirDrop.landed ? 'DROP READY' : 'AIRDROP',
                distM: d,
                color: '#38bdf8',
              };
            }
            const firstStrike = airstrikes.find((s) => s.active);
            if (firstStrike && heroPosLive) {
              const d = Math.round(Math.hypot(firstStrike.x - heroPosLive.x, firstStrike.z - heroPosLive.z));
              return {
                kind: 'METEOR',
                label: 'METEOR',
                distM: d,
                color: '#ef4444',
              };
            }
            return null;
          })();

          const zoneCodeLive = (battleCfg.activeZoneId ?? 'center')
            .replace('corner_', '')
            .replace('edge_', '')
            .replace('center', 'MID')
            .toUpperCase();
          const radarSweepDegLive = Math.round((clockElapsed * 145) % 360);

          latestBattleOverlayHud = {
            username: cleanUsername || 'PLAYER',
            hpPct: heroHpPctLive,
            ghostHpPct: Math.round(battleGhostHpPct),
            kills: totalKillsLive,
            wave: battleCfg.waveNumber ?? 1,
            mode: battleCfg.battleMode ?? 'ffa',
            enemiesLeft: rivalAliveCount + monsterAliveCount + gankAliveCount,
            compassDeg: compassLive.deg,
            compassLabel: compassLive.cardinal,
            zoneCode: zoneCodeLive,
            radarSweepDeg: radarSweepDegLive,
            weaponHud: weaponHudLive,
            minimapBlips: minimapBlipsLive,
            killFeed: battleKillFeed,
            streakLabel: streakActiveLabel,
            activeEventBadge: activeEventBadgeLive,
            comboCount: heroEvo.comboCount,
            score: heroEvo.score,
            scoreMult: heroEvo.multiplier,
            weaponLevel: heroEvo.level,
            weaponTierLabel: heroEvo.tierLabel,
            kothProgressPct: battleCfg.battleMode === 'koth' ? Math.round(kothZone.progressPct) : undefined,
            kothStatus: battleCfg.battleMode === 'koth' ? kothZone.status : undefined,
            telegraphWarning: Boolean(activeBossTelegraph),
          };

          if (clockElapsed - battleHudEmitAt >= 0.14) {
            battleHudEmitAt = clockElapsed;
            cur.onBattleHud?.({
              active: true,
              heroName: battleHeroEntry?.meta.name ?? 'Roblox',
              heroHpPct: heroHpPctLive,
              heroGhostHpPct: Math.round(battleGhostHpPct),
              heroKos: battleStats.heroKos,
              monsterKos: battleStats.monsterKos,
              gankKos: battleStats.gankKos,
              carKos: battleStats.carKos,
              deaths: battleStats.deaths,
              rivalAliveCount,
              monsterAliveCount,
              gankAliveCount,
              activeTargetName: heroTargetName,
              lastEvent: battleStats.lastEvent,
              sniperActive: heroSniperActive,
              sniperDistanceM: lockedDistMLive,
              cameraPreset: battleEffectiveCamPreset,
              zoneLabel: battleCfg.activeZoneLabel,
              battleMode: battleCfg.battleMode ?? 'ffa',
              waveNumber: battleCfg.waveNumber ?? 1,
              autoDirector: Boolean(battleCfg.autoDirector),
              heroUsername: cleanUsername || DEFAULT_HERO_USERNAME,
              totalKills: totalKillsLive,
              showBattleHud: battleCfg.showBattleHud !== false,
              compassDeg: compassLive.deg,
              compassLabel: compassLive.cardinal,
              zoneCode: zoneCodeLive,
              radarSweepDeg: radarSweepDegLive,
              weaponHud: weaponHudLive,
              minimapBlips: minimapBlipsLive,
              killFeed: battleKillFeed,
              streakCount: battleStreak.count,
              streakLabel: streakActiveLabel,
              activeEventBadge: activeEventBadgeLive,
              comboCount: heroEvo.comboCount,
              score: heroEvo.score,
              scoreMult: heroEvo.multiplier,
              weaponLevel: heroEvo.level,
              weaponTierLabel: heroEvo.tierLabel,
              evolutionPct: heroEvo.progressPct,
              kothProgressPct: battleCfg.battleMode === 'koth' ? Math.round(kothZone.progressPct) : undefined,
              kothStatus: battleCfg.battleMode === 'koth' ? kothZone.status : undefined,
              kothCaptures: battleCfg.battleMode === 'koth' ? kothZone.capturesCount : undefined,
              derbyRingRadius: battleCfg.battleMode === 'derby' ? Math.round(derbyRingRadiusLive) : undefined,
              telegraphWarning: Boolean(activeBossTelegraph),
            });
          }
        }

        // Anti-Stuck & Auto-Respawn for live safety
        if (live?.antiStuck) {
          rigMap.forEach((entry, id) => {
            if (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'character') return;
            const ds = dynMap.get(id);
            const speed = ds?.speed ?? 0;
            const isMovingRun = cur.runSettings.active && !cur.runSettings.paused && entry.meta.waypoints.length >= 2;
            const stuckPrev = stuckTimerMap.get(id) ?? 0;
            const stuckNext = isMovingRun && Math.abs(speed) < 0.15 ? stuckPrev + dt : 0;
            stuckTimerMap.set(id, stuckNext);
            if (isObjectStuckOrOutOfBounds(entry.rig.root.position, speed, stuckNext, boundsHalf)) {
              const target = entry.meta.waypoints[0] ?? { x: 0, y: 0, z: 0 };
              const gy = sampleWorldGround(cur.terrain, objs, target.x, target.z);
              entry.rig.root.position.set(target.x, gy, target.z);
              if (ds) {
                ds.position = { x: target.x, y: gy, z: target.z };
                ds.speed = 0;
              }
              runDistMap.set(id, 0);
              stuckTimerMap.set(id, 0);
            }
          });
        }

        // Auto Day-to-Night Loop
        if (live?.autoDayNight) {
          const dn = computeDayNightPhase(clockElapsed, live.dayCycleMin);
          const az = THREE.MathUtils.degToRad(dn.sunAzimuth);
          const el = THREE.MathUtils.degToRad(dn.sunElevation);
          const r = 75;
          sun.position.set(Math.cos(el) * Math.sin(az) * r, Math.sin(el) * r, Math.cos(el) * Math.cos(az) * r);
          sun.intensity = dn.sunIntensity;
          scene.background = new THREE.Color(dn.skyMixHex);
          scene.fog = new THREE.Fog(dn.skyMixHex, Math.max(40, cur.visual.fogDistance * 0.42), cur.visual.fogDistance);
          hemi.intensity = 0.48 + (1 - dn.nightFactor) * 0.42;
          const lampGlow = dn.nightFactor > 0.35 ? 2.5 : 0.2;
          rigMap.forEach(({ rig }) => {
            rig.lampBulbMeshes.forEach((b) => {
              (b.material as THREE.MeshStandardMaterial).emissiveIntensity = lampGlow;
            });
            if (dn.nightFactor > 0.45) {
              rig.headlightMeshes.forEach((h) => {
                (h.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.4;
              });
            }
          });
        }

        // Play mode player control
        const activeEntry = activeControlId ? rigMap.get(activeControlId) : undefined;
        let canEnterName: string | null = null;
        let canExitName: string | null = null;
        let canHitch = false;
        let isHitched = false;
        let activeBasePitch = 0;
        let activeBaseRoll = 0;

        const manualBattleActive = Boolean(battleActiveNow && battleCfg?.manualControl);
        const heroBattleRespawning =
          manualBattleActive && activeEntry ? battleAgentMap.get(activeEntry.meta.id)?.respawnAt !== null : false;
        if (!spellingActiveNow && !quizAutoActiveNow && (!battleActiveNow || manualBattleActive) && !heroBattleRespawning && cur.mode === 'play' && activeEntry) {
          const isAircraft = activeEntry.meta.interaction === 'aircraft';
          const isCharacter = activeEntry.meta.interaction === 'character';
          const isVehicle = activeEntry.meta.interaction === 'vehicle';

          const ds = dynMap.get(activeEntry.meta.id) ?? {
            position: { ...activeEntry.rig.root.position },
            rotationY: activeEntry.rig.root.rotation.y,
            speed: 0,
            steerAngle: 0,
            wheelSpin: 0,
            pitch: 0,
            roll: 0,
            verticalVel: 0,
          };

          const kThrottle =
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
          const kSteer =
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) -
            (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
          const kBrake = false;
          const kAscend =
            (keys.has('Space') || keys.has('PageUp') ? 1 : 0) -
            (keys.has('ShiftLeft') ||
            keys.has('ShiftRight') ||
            keys.has('ControlLeft') ||
            keys.has('ControlRight') ||
            keys.has('KeyC') ||
            keys.has('KeyQ') ||
            keys.has('KeyZ') ||
            keys.has('PageDown')
              ? 1
              : 0);

          const input = {
            throttle: Math.max(-1, Math.min(1, kThrottle + cur.touchInput.throttle)),
            steer: Math.max(-1, Math.min(1, kSteer + cur.touchInput.steer)),
            brake: kBrake || cur.touchInput.brake,
            ascend: Math.max(-1, Math.min(1, kAscend + cur.touchInput.ascend)),
          };

          const isRunControllingActive =
            cur.runSettings.active &&
            !cur.runSettings.paused &&
            (activeEntry.meta.waypoints.length >= 2 ||
              (Boolean(activeEntry.meta.isMainVehicle) && (cur.runSettings.autoTraffic ?? true))) &&
            Math.abs(input.throttle) < 0.05;

          if (!isRunControllingActive) {
            let nextState: VehicleDynState;
            const groundY = sampleWorldGround(cur.terrain, objs, ds.position.x, ds.position.z);

            if (isAircraft) {
              nextState = stepAircraftKinematics(
                ds,
                input,
                activeEntry.meta.maxSpeed,
                groundY,
                cur.hoverActive,
                dt,
                boundsHalf,
              );
            } else if (isCharacter) {
              const charSpeed = input.throttle * activeEntry.meta.maxSpeed;
              const nextRot = ds.rotationY + input.steer * 2.8 * dt;
              let nx = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, ds.position.x - Math.sin(nextRot) * charSpeed * dt));
              let nz = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, ds.position.z - Math.cos(nextRot) * charSpeed * dt));
              const manualLeap = isNinjaAsset(activeEntry.meta) ? ninjaLeapMap.get(activeEntry.meta.id) : undefined;
              let manualLeapY = 0;
              if (manualLeap && clockElapsed - manualLeap.startedAt < manualLeap.duration) {
                const lp = (clockElapsed - manualLeap.startedAt) / manualLeap.duration;
                const jFrame = computeNinjaJumpSlashFrame(lp, manualLeap.peak, manualLeap.comboStep);
                manualLeapY = jFrame.yOffset;
                nx = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, nx + manualLeap.dirX * manualLeap.dashSpeed * jFrame.forwardBurst * dt));
                nz = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, nz + manualLeap.dirZ * manualLeap.dashSpeed * jFrame.forwardBurst * dt));
                if (jFrame.shouldTriggerTrail && Math.random() < 0.55) {
                  realisticVfx.emitMist(
                    new THREE.Vector3(nx, sampleWorldGround(cur.terrain, objs, nx, nz) + manualLeapY + 1.0, nz),
                    manualLeap.comboStep === 2 ? '#e0f2fe' : '#38bdf8',
                    2,
                    0.75,
                  );
                }
                if (jFrame.shouldTriggerImpact && !manualLeap.impactDone) {
                  manualLeap.impactDone = true;
                  const isFinisher = manualLeap.comboStep === 2;
                  const spec = getWeaponForObject(activeEntry.meta);
                  const groundAt = sampleWorldGround(cur.terrain, objs, nx, nz);
                  const impactCenter = new THREE.Vector3(nx, groundAt + 0.55, nz);
                  weaponFx.spawnCrossSlash(
                    impactCenter,
                    nextRot,
                    isFinisher ? 6.4 : 5.0,
                    isFinisher ? '#fef08a' : '#ff4d00',
                    isFinisher ? 0.54 : 0.46,
                    isFinisher,
                  );
                  weaponFx.spawnWave(
                    new THREE.Vector3(nx, groundAt, nz),
                    isFinisher ? 13 : 8.5,
                    isFinisher ? 0.5 : 0.38,
                    isFinisher ? '#ff6a00' : '#ff4500',
                  );
                  realisticVfx.emitFireExplosion(
                    new THREE.Vector3(nx + manualLeap.dirX * 1.9, groundAt + 1.0, nz + manualLeap.dirZ * 1.9),
                    isFinisher ? 1.55 : 1.15,
                    isFinisher ? 30 : 20,
                    '#ff4d00',
                  );
                  cur.audioEngine.playWeaponFire('katana_slash', { priority: true, distanceScale: 1 });
                  cameraShake = Math.max(cameraShake, isFinisher ? 0.38 : 0.25);
                  const hitReach = spec.blastRadius + (isFinisher ? 3.5 : 2.2);
                  rigMap.forEach((o, oid) => {
                    if (oid === activeEntry.meta.id || !o.rig.root.visible) return;
                    const d = Math.hypot(o.rig.root.position.x - nx, o.rig.root.position.z - nz);
                    if (d <= hitReach) {
                      const dx = o.rig.root.position.x - nx;
                      const dz = o.rig.root.position.z - nz;
                      const len = Math.hypot(dx, dz) || 1;
                      if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
                        const od = dynMap.get(oid);
                        if (od) {
                          od.position.x += (dx / len) * (isFinisher ? 5.8 : 3.8);
                          od.position.z += (dz / len) * (isFinisher ? 5.8 : 3.8);
                          od.speed = -spec.knockback * (isFinisher ? 0.65 : 0.45);
                          o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
                        }
                        const curD = damageMap.get(oid) ?? 0;
                        damageMap.set(oid, Math.min(1, curD + Math.max(0.22, spec.damage * (isFinisher ? 0.85 : 0.6))));
                        realisticVfx.emitSparks(o.rig.root.position, 16, 1.1);
                      } else if (o.meta.interaction === 'character') {
                        o.rig.root.position.x += (dx / len) * (isFinisher ? 6.4 : 4.4);
                        o.rig.root.position.z += (dz / len) * (isFinisher ? 6.4 : 4.4);
                        realisticVfx.emitSparks(o.rig.root.position, 16, 1.1);
                        cur.audioEngine.playVocalReaction(Math.random() < 0.6 ? 'yelp' : 'scream', { distanceScale: 0.75 });
                      } else if (o.meta.interaction === 'animal') {
                        const kick = isFinisher ? 15 : 11;
                        knockbackMap.set(oid, {
                          vx: (dx / len) * kick,
                          vy: 10.5,
                          vz: (dz / len) * kick,
                          yOff: 0,
                          spinX: 7.5,
                          spinZ: 4.5,
                          recoverAt: clockElapsed + 2.2,
                          cooldownUntil: clockElapsed + 2.8,
                        });
                        realisticVfx.emitSparks(o.rig.root.position, 14, 1.0);
                      } else if (o.meta.interaction === 'dynamic') {
                        ballVelMap.set(oid, { vx: (dx / len) * 18, vy: 8.5, vz: (dz / len) * 18, yOff: ballVelMap.get(oid)?.yOff ?? 0 });
                        spawnBurst(o.rig.root.position, o.meta.color, 8);
                      } else if (isTreeAsset(o.meta.assetId)) {
                        triggerTreeTopple(oid, dx / len, dz / len, isFinisher ? 22 : 16);
                      } else if (o.meta.interaction === 'destructible' || o.meta.assetId === 'domino_block' || isSolidObstacle(o.meta)) {
                        triggerSmashLaunch(oid, dx / len, dz / len, isFinisher ? 22 : 16, isHeavyStructure(o.meta.assetId), true);
                      }
                    }
                  });
                  blastWorldProps({ x: nx, y: groundAt, z: nz }, hitReach, isFinisher ? 22 : 16);
                }
                if (jFrame.phase === 'recover' && !manualLeap.landingDone) {
                  manualLeap.landingDone = true;
                  const groundAt = sampleWorldGround(cur.terrain, objs, nx, nz);
                  realisticVfx.emitSmoke(new THREE.Vector3(nx, groundAt + 0.25, nz), '#cbd5e1', 5, 1.1, 0.42);
                }
              }
              const ny = sampleWorldGround(cur.terrain, objs, nx, nz);
              const wantCharJump = (pendingSpaceJump || keys.has('Space')) && manualLeapY <= 0.01;
              pendingSpaceJump = false;
              const charJump = stepGroundJump(
                Math.max(ny, ds.position.y - (manualLeapY > 0 ? manualLeapY : 0)),
                ny,
                ds.verticalVel,
                wantCharJump,
                dt,
                CHARACTER_JUMP_IMPULSE,
              );
              if (charJump.justJumped) {
                cur.audioEngine.playBoing();
                realisticVfx.emitSmoke(new THREE.Vector3(nx, ny + 0.2, nz), '#cbd5e1', 4, 0.8, 0.35);
              } else if (charJump.justLanded) {
                realisticVfx.emitSmoke(new THREE.Vector3(nx, ny + 0.2, nz), '#cbd5e1', 5, 0.95, 0.38);
              }
              const totalCharAir = charJump.heightAboveGround + manualLeapY;
              activeEntry.shadowDisc.scale.setScalar(totalCharAir > 0.15 ? Math.max(0.42, 1 - totalCharAir * 0.085) : 1);
              nextState = {
                ...ds,
                position: { x: nx, y: charJump.y + manualLeapY, z: nz },
                rotationY: nextRot,
                speed: charSpeed,
                verticalVel: charJump.verticalVel,
              };
              if (isHeroCharacter(activeEntry.meta)) {
                animateRobloxWalkPose(
                  activeEntry.rig,
                  activeEntry.meta.id,
                  Math.abs(charSpeed),
                  totalCharAir > 0.25,
                  isNinjaAsset(activeEntry.meta),
                );
              } else if (isMonsterAsset(activeEntry.meta)) {
                const mp = computeMonsterStompPose(
                  clockElapsed,
                  Math.abs(charSpeed),
                  hashPhaseSeed(activeEntry.meta.id),
                  null,
                );
                if (activeEntry.rig.limbs.length >= 4) {
                  activeEntry.rig.limbs[0].rotation.x = mp.legLX;
                  activeEntry.rig.limbs[1].rotation.x = mp.legRX;
                  activeEntry.rig.limbs[2].rotation.x = mp.armLX;
                  activeEntry.rig.limbs[3].rotation.x = mp.armRX;
                }
                activeEntry.rig.bodyGroup.position.y = mp.bodyY;
                activeEntry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
              } else {
                activeEntry.rig.limbs.forEach((l, i) => {
                  const amp = Math.abs(charSpeed) > 0.2 ? 0.55 : 0.05;
                  l.rotation.x = Math.sin(clockElapsed * 8 + i * Math.PI) * amp;
                });
              }
            } else {
              nextState = stepVehicleKinematics(ds, input, activeEntry.meta.maxSpeed, dt, boundsHalf);
              const nyRaw = sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
              const isBoatOnWater =
                activeEntry.meta.assetId === 'kapal_laut' &&
                waterMesh.visible &&
                nyRaw < activeBiomeWaterBaseY;
              const targetGroundY = isBoatOnWater ? activeBiomeWaterBaseY - 0.12 : nyRaw;
              const wantVehJump = pendingSpaceJump || keys.has('Space');
              pendingSpaceJump = false;
              const vehJump = stepGroundJump(
                ds.position.y,
                targetGroundY,
                ds.verticalVel,
                wantVehJump,
                dt,
                VEHICLE_JUMP_IMPULSE,
              );
              nextState.position.y = vehJump.y;
              nextState.verticalVel = vehJump.verticalVel;
              if (vehJump.justJumped) {
                cur.audioEngine.playBoing();
                realisticVfx.emitSmoke(
                  new THREE.Vector3(nextState.position.x, targetGroundY + 0.28, nextState.position.z),
                  isBoatOnWater ? '#e0f2fe' : '#cbd5e1',
                  6,
                  1.05,
                  0.4,
                );
              } else if (vehJump.justLanded) {
                realisticVfx.emitSmoke(
                  new THREE.Vector3(nextState.position.x, targetGroundY + 0.28, nextState.position.z),
                  isBoatOnWater ? '#e0f2fe' : '#cbd5e1',
                  8,
                  1.25,
                  0.45,
                );
                cameraShake = Math.max(cameraShake, 0.16);
              }
              activeEntry.shadowDisc.scale.setScalar(
                vehJump.heightAboveGround > 0.15 ? Math.max(0.42, 1 - vehJump.heightAboveGround * 0.085) : 1,
              );
              if (activeEntry.meta.assetId === 'kapal_laut' && Math.abs(nextState.speed) > 0.8 && vehJump.grounded && clockElapsed - boatWakeTickAt > 0.09) {
                boatWakeTickAt = clockElapsed;
                const sternX = nextState.position.x + Math.sin(nextState.rotationY) * 3.85;
                const sternZ = nextState.position.z + Math.cos(nextState.rotationY) * 3.85;
                realisticVfx.emitMist(new THREE.Vector3(sternX, nextState.position.y + 0.22, sternZ), '#e0f2fe', 3, 1.35);
              }
            }

            dynMap.set(activeEntry.meta.id, nextState);
            const boatWaveBob =
              activeEntry.meta.assetId === 'kapal_laut' && waterMesh.visible && nextState.verticalVel === 0
                ? Math.sin(clockElapsed * 2.4) * 0.12
                : 0;
            activeEntry.rig.root.position.set(
              nextState.position.x,
              nextState.position.y + boatWaveBob,
              nextState.position.z,
            );
            activeEntry.rig.root.rotation.y = nextState.rotationY;

            // Body suspension pitch/roll + terrain slope (or gentle wave bob for boat)
            if (isAircraft) {
              const gUnder = sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
              const am = computeAircraftMotion({
                assetId: activeEntry.meta.assetId,
                speed: nextState.speed,
                basePitch: nextState.pitch,
                baseRoll: nextState.roll,
                isFlown: true,
                altitudeAboveGround: Math.max(0, nextState.position.y - gUnder),
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(activeEntry.meta.id),
              });
              activeBasePitch = am.pitch;
              activeBaseRoll = am.roll;
              activeEntry.rig.bodyGroup.rotation.set(activeBasePitch, 0, activeBaseRoll);
              activeEntry.rig.bodyGroup.position.y = am.hoverOffsetY;
            } else if (activeEntry.meta.assetId === 'kapal_laut') {
              const bm = computeBoatMotion({
                speed: nextState.speed,
                basePitch: nextState.pitch,
                baseRoll: nextState.roll,
                clockSec: clockElapsed,
                phaseSeed: hashPhaseSeed(activeEntry.meta.id),
              });
              activeBasePitch = bm.pitch;
              activeBaseRoll = bm.roll;
              activeEntry.rig.bodyGroup.rotation.set(activeBasePitch, 0, activeBaseRoll);
              activeEntry.rig.bodyGroup.position.y = bm.heaveY;
            } else if (isVehicle) {
              const norm = sampleTerrainNormal(cur.terrain, nextState.position.x, nextState.position.z);
              const ch = stepVehicleChassis(getChassisState(activeEntry.meta.id), {
                assetId: activeEntry.meta.assetId,
                speed: nextState.speed,
                yaw: nextState.rotationY,
                groundY: nextState.position.y,
                normal: norm,
                targetSteer: nextState.steerAngle,
                clockSec: clockElapsed,
                dt,
                phaseSeed: hashPhaseSeed(activeEntry.meta.id),
              });
              activeBasePitch = ch.pitch;
              activeBaseRoll = ch.roll;
              activeEntry.rig.bodyGroup.rotation.set(activeBasePitch, 0, activeBaseRoll);
              activeEntry.rig.bodyGroup.position.y = ch.bodyOffsetY;
              activeEntry.rig.wheels.forEach((w) => {
                w.rotation.x = -ch.wheelAngle;
              });
              activeEntry.rig.frontSteerPivots.forEach((p) => {
                p.rotation.y = ch.steerAngle;
              });
            }

            if (!isVehicle || activeEntry.meta.assetId === 'kapal_laut') {
              activeEntry.rig.wheels.forEach((w) => {
                w.rotation.x = -nextState.wheelSpin;
              });
              activeEntry.rig.frontSteerPivots.forEach((p) => {
                p.rotation.y = nextState.steerAngle;
              });
            }
            activeEntry.shadowDisc.position.set(
              nextState.position.x,
              sampleTerrainHeight(cur.terrain, nextState.position.x, nextState.position.z) + 0.05,
              nextState.position.z,
            );

            // Lights, brake lights, reverse lamps, turn signals & auto hazard on damage
            const headIntensity =
              cur.lightMode === 'high' ? 2.8 : cur.lightMode === 'low' ? 1.8 : cur.lightMode === 'parking' ? 0.85 : 0.1;
            activeEntry.rig.headlightMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = headIntensity;
            });
            const autoL = computeAutoVehicleLights({
              speed: nextState.speed,
              throttle: input.throttle,
              brake: input.brake,
              damage: damageMap.get(activeEntry.meta.id) ?? 0,
              clockSec: clockElapsed,
              manualSignal: cur.turnSignal,
            });
            activeEntry.rig.taillightMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.brakeIntensity;
            });
            activeEntry.rig.reverseLightMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.reverseIntensity;
            });
            activeEntry.rig.leftSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardLeftOn ? 2.4 : 0;
            });
            activeEntry.rig.rightSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardRightOn ? 2.4 : 0;
            });

            // Tire spray / dust / water splash / snow & skidmarks for player vehicle
            if (isVehicle) {
              const tfx = computeTireSurfaceEffect(
                cur.terrain.presetId,
                Math.abs(nextState.speed),
                input.brake || Math.abs(input.steer) > 0.55,
              );
              if (tfx.kind !== 'none' && clockElapsed - tireBurstTickAt > 0.085) {
                tireBurstTickAt = clockElapsed;
                const rearX = nextState.position.x + Math.sin(nextState.rotationY) * 1.9;
                const rearZ = nextState.position.z + Math.cos(nextState.rotationY) * 1.9;
                const sprayPos = new THREE.Vector3(rearX, nextState.position.y + 0.28, rearZ);
                if (tfx.kind === 'splash' || tfx.kind === 'snow') {
                  realisticVfx.emitMist(sprayPos, tfx.color, 3, tfx.kind === 'snow' ? 1.1 : 1.0);
                } else {
                  realisticVfx.emitSmoke(sprayPos, tfx.color, 2, 0.72, 0.36);
                }
              }
              if (tfx.leaveSkid && clockElapsed - skidTickAt > 0.09) {
                skidTickAt = clockElapsed;
                const gy = sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
                for (const side of [-0.85, 0.85]) {
                  const sk = skidPool[skidIdx++ % skidPool.length];
                  const sx =
                    nextState.position.x + Math.sin(nextState.rotationY) * 1.45 + Math.cos(nextState.rotationY) * side;
                  const sz =
                    nextState.position.z + Math.cos(nextState.rotationY) * 1.45 - Math.sin(nextState.rotationY) * side;
                  sk.mesh.position.set(sx, gy + 0.05, sz);
                  sk.mesh.rotation.set(-Math.PI / 2, nextState.rotationY, 0);
                  sk.mat.opacity = 0.42;
                  sk.mesh.visible = true;
                  sk.life = 10;
                }
              }
            }

            // Audio sync candidate for manual driving (unified arbiter applies engine audio after all modes update)
            manualEngineCandidate = {
              assetId: activeEntry.meta.assetId,
              soundClass: activeEntry.meta.soundClass ?? 'sedan',
              speedAbs: Math.abs(nextState.speed),
              maxSpeed: activeEntry.meta.maxSpeed,
              isCharacter: isCharacter || activeEntry.meta.interaction === 'animal',
            };
            if ((isCharacter || activeEntry.meta.interaction === 'animal') && Math.abs(nextState.speed) > 0.35) {
              cur.audioEngine.tickMovementStep(
                activeEntry.meta.assetId,
                Math.abs(nextState.speed),
                Math.max(4, activeEntry.meta.maxSpeed || 10),
                clockElapsed,
              );
            }
            cur.audioEngine.tickTurnSignal(cur.turnSignal !== 'none', clockElapsed);
            if (cur.hornPressed) cur.audioEngine.setHorn(true);

            // Record multi-layer frame (~15Hz)
            if (isRecordingLayer && clockElapsed - lastSampleRecord >= 0.066) {
              lastSampleRecord = clockElapsed;
              layerFrames.push({
                t: Number((clockElapsed - layerStartElapsed).toFixed(3)),
                x: nextState.position.x,
                y: nextState.position.y,
                z: nextState.position.z,
                rotY: nextState.rotationY,
                pitch: nextState.pitch,
                roll: nextState.roll,
                speed: nextState.speed,
              });
            }

            // Collisions with destructibles, balls, trees (topple & regrow!), buildings/props (smash & fly!), and other vehicles
            const isRoblox = isHeroCharacter(activeEntry.meta);
            const pRadius = Math.max(activeEntry.meta.halfExtents.x, activeEntry.meta.halfExtents.z) * 0.72 * activeEntry.meta.scale;
            const punchReach = isRoblox ? pRadius + 1.55 : pRadius;
            const triggerRobloxPunch = (targetPos: THREE.Vector3, oid: string) => {
              const cdKey = `${activeEntry.meta.id}:${oid}`;
              const lastPunch = robloxPunchCooldownMap.get(cdKey) ?? -99;
              if (clockElapsed - lastPunch < 0.36) return false;
              robloxPunchCooldownMap.set(cdKey, clockElapsed);
              robloxPunchUntilMap.set(activeEntry.meta.id, clockElapsed + 0.32);
              spawnBurst(new THREE.Vector3(targetPos.x, targetPos.y + 1.35, targetPos.z), '#fef08a', 10);
              cur.audioEngine.playCrash(0.28);
              return true;
            };
            rigMap.forEach((other, oid) => {
              if (oid === activeEntry.meta.id || brokenSet.has(oid) || smashFlyMap.has(oid) || !other.rig.root.visible) return;
              if (other.meta.assetId === 'ring_gate') {
                const cdKey = `${activeEntry.meta.id}:${oid}`;
                const lastPass = gateCooldownMap.get(cdKey) ?? -99;
                if (clockElapsed - lastPass > 4.0) {
                  const dist = activeEntry.rig.root.position.distanceTo(other.rig.root.position);
                  if (dist < 4.5 * other.meta.scale) {
                    gateCooldownMap.set(cdKey, clockElapsed);
                    gateCount += 1;
                    triggerPartyEffects(other.rig.root.position, true);
                    cur.audioEngine.playGateDing();
                  }
                }
              } else if (other.meta.assetId === 'color_tunnel') {
                handleColorTunnelPass(activeEntry, other);
              } else if (other.meta.assetId === 'color_garage') {
                handleColorGaragePass(activeEntry, other);
              } else if (handlePlaygroundInteraction(activeEntry, other, nextState.speed)) {
                return;
              } else if (isTreeAsset(other.meta.assetId)) {
                if (treeToppleMap.has(oid)) return;
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  1.05 * other.meta.scale,
                );
                if (hit.colliding) {
                  if (isRoblox || Math.abs(nextState.speed) > 1.2) {
                    const impactSpd = isRoblox ? 18 : Math.abs(nextState.speed);
                    if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                    triggerTreeTopple(oid, hit.nx, hit.nz, impactSpd);
                    if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
                      cameraShake = Math.min(0.65, (impactSpd / 20) * (isRoblox ? 0.25 : 0.5));
                    }
                    if (!isRoblox) {
                      nextState.position.x -= hit.nx * (hit.overlap + 0.06);
                      nextState.position.z -= hit.nz * (hit.overlap + 0.06);
                      nextState.speed *= 0.72;
                      dynMap.set(activeEntry.meta.id, nextState);
                      activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                      if (isVehicle) {
                        applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.16, (impactSpd / 38) * 0.16));
                      }
                    }
                  } else {
                    nextState.position.x -= hit.nx * (hit.overlap + 0.06);
                    nextState.position.z -= hit.nz * (hit.overlap + 0.06);
                    nextState.speed *= 0.25;
                    dynMap.set(activeEntry.meta.id, nextState);
                    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                  }
                }
              } else if (other.meta.interaction === 'destructible') {
                // Allow cleanly jumping over low crates/cones/blocks
                if (nextState.position.y > other.rig.root.position.y + other.meta.halfExtents.y * 2 * other.meta.scale + 0.15) return;
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding) {
                  if (isRoblox || Math.abs(nextState.speed) > 1.2) {
                    if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                    triggerSmashLaunch(
                      oid,
                      hit.nx,
                      hit.nz,
                      isRoblox ? 18 : Math.abs(nextState.speed),
                      false,
                      shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId),
                    );
                  } else {
                    nextState.position.x -= hit.nx * (hit.overlap + 0.05);
                    nextState.position.z -= hit.nz * (hit.overlap + 0.05);
                    nextState.speed *= 0.25;
                    dynMap.set(activeEntry.meta.id, nextState);
                    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                  }
                }
              } else if (other.meta.interaction === 'dynamic') {
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  other.meta.halfExtents.x * other.meta.scale,
                );
                if (hit.colliding) {
                  if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                  const impulse = Math.max(8.5, (isRoblox ? 14 : Math.abs(nextState.speed)) * 1.9);
                  const prev = ballVelMap.get(oid);
                  ballVelMap.set(oid, {
                    vx: hit.nx * impulse,
                    vy: Math.max(prev?.vy ?? 0, 6.8 + Math.min(6, Math.abs(nextState.speed) * 0.32)),
                    vz: hit.nz * impulse,
                    yOff: prev?.yOff ?? 0,
                  });
                  other.rig.root.position.x += hit.nx * hit.overlap;
                  other.rig.root.position.z += hit.nz * hit.overlap;
                  spawnBurst(other.rig.root.position, other.meta.color, 8);
                  if (shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId)) {
                    const lastVoice = ballVoiceCooldownMap.get(oid) ?? -99;
                    if (clockElapsed - lastVoice > 1.1) {
                      ballVoiceCooldownMap.set(oid, clockElapsed);
                      const shapeLang = cur.globalLang === 'id' || cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
                      cur.audioEngine.playShapeVoice('sphere', shapeLang);
                      cur.onShapeHit?.('Sphere', other.meta.color);
                    } else {
                      cur.audioEngine.playBoing();
                    }
                  }
                }
              } else if (other.meta.interaction === 'character' || other.meta.interaction === 'animal') {
                const kbPrev = knockbackMap.get(oid);
                if (kbPrev && clockElapsed < kbPrev.cooldownUntil) return;
                const hit = computeCirclePush(
                  nextState.position,
                  punchReach,
                  other.rig.root.position,
                  Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
                );
                if (hit.colliding) {
                  if (isRoblox || Math.abs(nextState.speed) > 1.0) {
                    if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                    const kick = Math.max(10, (isRoblox ? 13 : Math.abs(nextState.speed)) * 1.55);
                    knockbackMap.set(oid, {
                      vx: hit.nx * kick,
                      vy: 10.6,
                      vz: hit.nz * kick,
                      yOff: 0,
                      spinX: (Math.random() > 0.5 ? 1 : -1) * 8.4,
                      spinZ: (Math.random() - 0.5) * 6.8,
                      recoverAt: clockElapsed + 2.4,
                      cooldownUntil: clockElapsed + 3.2,
                    });
                    spawnBurst(other.rig.root.position, '#fef08a', 12);
                    if (shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId)) {
                      if (other.meta.interaction === 'animal') {
                        if (cur.quizTargetId && oid === cur.quizTargetId) {
                          cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
                          triggerPartyEffects(other.rig.root.position, true);
                          cur.onQuizHit?.(oid);
                        } else {
                          const aniInfo = getAnimalEduInfo(other.meta.assetId);
                          if (aniInfo) {
                            cur.audioEngine.playAnimalVoice(other.meta.assetId, cur.spelling?.voiceLang ?? 'en');
                            cur.onAnimalHit?.(other.meta.assetId);
                          } else {
                            cur.audioEngine.playCartoonScream('animal');
                          }
                        }
                      } else {
                        cur.audioEngine.playCartoonScream('human');
                      }
                    }
                  } else {
                    nextState.position.x -= hit.nx * (hit.overlap + 0.05);
                    nextState.position.z -= hit.nz * (hit.overlap + 0.05);
                    dynMap.set(activeEntry.meta.id, nextState);
                    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                  }
                }
              } else if (
                !isAircraft &&
                (isSolidObstacle(other.meta) ||
                  (other.meta.interaction === 'vehicle' && other.meta.id !== activeEntry.meta.id) ||
                  (other.meta.interaction === 'trailer' && other.meta.hitchedToId !== activeEntry.meta.id))
              ) {
                const obsRad =
                  other.meta.assetId === 'street_lamp'
                    ? 0.65 * other.meta.scale
                    : Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.78 * other.meta.scale;
                const hit = computeCirclePush(nextState.position, punchReach, other.rig.root.position, obsRad);
                if (hit.colliding) {
                  const impactSpd = isRoblox ? 16 : Math.abs(nextState.speed);
                  if (other.meta.interaction === 'vehicle') {
                    if (isRoblox) {
                      // Roblox punches vehicles away without bouncing or taking damage!
                      if (triggerRobloxPunch(other.rig.root.position, oid)) {
                        const otherDyn = dynMap.get(oid);
                        if (otherDyn) {
                          otherDyn.position.x += hit.nx * 1.4;
                          otherDyn.position.z += hit.nz * 1.4;
                          otherDyn.speed = Math.max(otherDyn.speed, 9);
                          other.rig.root.position.set(otherDyn.position.x, otherDyn.position.y, otherDyn.position.z);
                        } else {
                          other.rig.root.position.x += hit.nx * 1.4;
                          other.rig.root.position.z += hit.nz * 1.4;
                        }
                        realisticVfx.emitSparks(other.rig.root.position, 14, 1.1);
                        applyVehicleFireDamage(oid, 0.22);
                      }
                      return;
                    }
                    // Push both vehicles apart, bounce, spark & dent both!
                    nextState.position.x -= hit.nx * (hit.overlap + 0.08);
                    nextState.position.z -= hit.nz * (hit.overlap + 0.08);
                    const otherDyn = dynMap.get(oid);
                    if (otherDyn) {
                      otherDyn.position.x += hit.nx * (hit.overlap + 0.35);
                      otherDyn.position.z += hit.nz * (hit.overlap + 0.35);
                      otherDyn.speed = Math.max(otherDyn.speed, impactSpd * 0.55);
                      other.rig.root.position.set(otherDyn.position.x, otherDyn.position.y, otherDyn.position.z);
                    } else {
                      other.rig.root.position.x += hit.nx * (hit.overlap + 0.8);
                      other.rig.root.position.z += hit.nz * (hit.overlap + 0.8);
                    }
                    if (impactSpd > 1.8 && clockElapsed - lastSolidBounceAt > 0.14) {
                      lastSolidBounceAt = clockElapsed;
                      nextState.speed = computeBounceSpeed(nextState.speed, 0.42);
                      if (shouldTriggerCameraShake([activeEntry.meta.id, oid], primaryVehicleId)) {
                        cameraShake = Math.min(0.85, (impactSpd / 20) * 0.7);
                      }
                      realisticVfx.emitSparks(other.rig.root.position, 18, 1.3);
                      realisticVfx.emitSmoke(other.rig.root.position, '#475569', 2, 0.9, 0.48);
                      cur.audioEngine.playCrash(Math.min(1, impactSpd / 18));
                      if (impactSpd >= 11) {
                        cur.audioEngine.playVocalReaction(Math.random() < 0.5 ? 'yelp' : 'groan', { distanceScale: 0.78 });
                      }
                      if (isVehicle) {
                        applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.32, (impactSpd / 32) * 0.28));
                        applyVehicleFireDamage(oid, 0.26);
                      }
                    }
                    dynMap.set(activeEntry.meta.id, nextState);
                    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                  } else {
                    if (isSolidObstacle(other.meta) && nextState.position.y > other.rig.root.position.y + other.meta.halfExtents.y * 2 * other.meta.scale + 0.15) {
                      return;
                    }
                    if (isRoblox || impactSpd > 2.0) {
                      // Anything solid (house, barn, rock, barrier, street lamp, counting tower, birthday cake, trailer) SHATTERS & FLIES away!
                      const isHeavy = isHeavyStructure(other.meta.assetId);
                      if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
                      triggerSmashLaunch(
                        oid,
                        hit.nx,
                        hit.nz,
                        impactSpd,
                        isHeavy,
                        shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId),
                      );
                      if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
                        cameraShake = Math.min(0.95, (impactSpd / 18) * (isHeavy ? 0.85 : 0.45) * (isRoblox ? 0.35 : 1));
                      }
                      if (!isRoblox && isHeavy) {
                        nextState.position.x -= hit.nx * (hit.overlap + 0.08);
                        nextState.position.z -= hit.nz * (hit.overlap + 0.08);
                        nextState.speed *= 0.45;
                        dynMap.set(activeEntry.meta.id, nextState);
                        activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                        if (isVehicle) {
                          applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.32, (impactSpd / 32) * 0.28));
                        }
                      }
                    } else {
                      nextState.position.x -= hit.nx * (hit.overlap + 0.06);
                      nextState.position.z -= hit.nz * (hit.overlap + 0.06);
                      nextState.speed *= 0.25;
                      dynMap.set(activeEntry.meta.id, nextState);
                      activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                    }
                  }
                }
              }
            });
            // Collide player with ALL hardcoded world props (pohon batasan, floworkos.com, SUBSCRIBE, counting tower, birthday cake, rescue rigs)
            if (!isAircraft) {
              collideActorWithWorldProps(
                nextState.position,
                punchReach,
                Math.abs(nextState.speed),
                isRoblox,
                (dx, dz) => {
                  nextState.position.x += dx;
                  nextState.position.z += dz;
                  dynMap.set(activeEntry.meta.id, nextState);
                  activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
                },
                (isHeavy) => {
                  const impSpd = Math.abs(nextState.speed);
                  if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
                    cameraShake = Math.min(0.95, Math.max(cameraShake, (impSpd / 18) * (isHeavy ? 0.85 : 0.45)));
                  }
                  nextState.speed *= isHeavy ? 0.42 : 0.68;
                  if (isVehicle && impSpd > 2.5) {
                    applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.28, (impSpd / 32) * 0.24));
                  }
                  dynMap.set(activeEntry.meta.id, nextState);
                },
              );
            }
          }

          // Update hitched trailers
          rigMap.forEach((tEntry, tid) => {
            if (tEntry.meta.interaction !== 'trailer' || !tEntry.meta.hitchedToId) return;
            const parent = rigMap.get(tEntry.meta.hitchedToId);
            if (!parent) return;
            if (parent.meta.id === activeEntry.meta.id) isHitched = true;
            const gy = sampleTerrainHeight(cur.terrain, tEntry.rig.root.position.x, tEntry.rig.root.position.z);
            const nextT = stepTrailerHitch(
              parent.rig.root.position,
              parent.rig.root.rotation.y,
              parent.meta.halfExtents.z * parent.meta.scale,
              tEntry.rig.root.position,
              tEntry.rig.root.rotation.y,
              tEntry.meta.halfExtents.z * tEntry.meta.scale,
              gy,
            );
            tEntry.rig.root.position.set(nextT.position.x, gy, nextT.position.z);
            tEntry.rig.root.rotation.y = nextT.rotationY;
            tEntry.shadowDisc.position.set(nextT.position.x, gy + 0.04, nextT.position.z);
            const dsP = dynMap.get(parent.meta.id);
            const tNorm = sampleTerrainNormal(cur.terrain, nextT.position.x, nextT.position.z);
            const tCh = stepVehicleChassis(getChassisState(tid), {
              assetId: tEntry.meta.assetId,
              speed: dsP ? dsP.speed : 0,
              yaw: nextT.rotationY,
              groundY: gy,
              normal: tNorm,
              targetSteer: 0,
              clockSec: clockElapsed,
              dt,
              phaseSeed: hashPhaseSeed(tid),
            });
            tEntry.rig.bodyGroup.rotation.set(tCh.pitch, 0, tCh.roll);
            tEntry.rig.bodyGroup.position.y = tCh.bodyOffsetY;
            tEntry.rig.wheels.forEach((w) => { w.rotation.x = -tCh.wheelAngle; });
            const dsT = dynMap.get(tid);
            if (dsT) {
              dsT.position = { ...nextT.position };
              dsT.rotationY = nextT.rotationY;
            }
            if (cur.mode === 'play' && !cur.runSettings.paused && dsP && Math.abs(dsP.speed) > 0.8) {
              cur.audioEngine.playTrailerRattle(tEntry.meta.assetId, Math.abs(dsP.speed));
            }
          });

          // Context prompts (enter vehicle / exit boarded vehicle / hitch trailer)
          if (isCharacter) {
            let bestDist = 7.5;
            rigMap.forEach((c) => {
              if (c.rig.root.visible && (c.meta.interaction === 'vehicle' || c.meta.interaction === 'aircraft')) {
                const dist = c.rig.root.position.distanceTo(activeEntry.rig.root.position);
                if (dist < bestDist) {
                  bestDist = dist;
                  canEnterName = c.meta.name;
                }
              }
            });
          } else if (isVehicle || isAircraft) {
            if (driverCharacterId) {
              canExitName = activeEntry.meta.name;
            }
            if (isVehicle) {
              rigMap.forEach((c) => {
                if (c.meta.interaction === 'trailer' && !c.meta.hitchedToId) {
                  if (c.rig.root.position.distanceTo(activeEntry.rig.root.position) < 9.0) {
                    canHitch = true;
                  }
                }
              });
            }
          }
        }

        // Restore unblended gameplay camera from previous frame's occasional ad zoom (zero camera drift!)
        if (adZoomApplied) {
          camera.position.copy(adZoomSavedPos);
          if (Math.abs(camera.fov - adZoomSavedFov) > 0.05) {
            camera.fov = adZoomSavedFov;
            camera.updateProjectionMatrix();
          }
          if (cur.mode === 'play' && cur.cameraMode === 'orbit') {
            controls.target.copy(adZoomSavedLook);
          }
          adZoomApplied = false;
        }
        _frameBaseLookReady = false;
        _frameAdZoomBlocked = false;

        // Auto-Camera Director (Live Mode: 5 smooth cinematic angles + precision 9:16 YT Short framing!)
        if (spellingActiveNow && spellingFocusEntry) {
          controls.enabled = false;
          _frameAdZoomBlocked = true;
          const isShortFrame =
            cur.recordAspect === '9:16' ||
            (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
          const fp = spellingFocusEntry.rig.root.position;
          const fry = spellingFocusEntry.rig.root.rotation.y;
          _fwd.set(-Math.sin(fry), 0, -Math.cos(fry));
          _right.set(Math.cos(fry), 0, -Math.sin(fry));
          const posSmooth = 1 - Math.exp(-3.8 * dt);
          const lookSmooth = 1 - Math.exp(-6.0 * dt);
          if (cur.cameraMode === 'top') {
            const mapSz = Math.max(180, cur.terrain.size);
            const topH = isShortFrame ? Math.max(85, mapSz * 0.4) : Math.max(135, mapSz * 0.65);
            const tx = isShortFrame ? fp.x : fp.x * 0.25;
            const tz = isShortFrame ? fp.z : fp.z * 0.25;
            _camDesired.set(tx, Math.max(topH, fp.y + 42), tz + (isShortFrame ? 14 : mapSz * 0.08));
            _lookTarget.set(tx, isShortFrame ? fp.y : 0, tz);
          } else if (cur.cameraMode === 'cinematic') {
            const mapSz = Math.max(180, cur.terrain.size);
            const wideDist = isShortFrame ? 26 : Math.max(32, mapSz * 0.15);
            const wideH = isShortFrame ? 14 : Math.max(19, mapSz * 0.095);
            const orbit = clockElapsed * 0.24;
            _camDesired.set(
              fp.x + Math.sin(orbit) * wideDist,
              Math.max(wideH, fp.y + wideH * 0.7),
              fp.z + Math.cos(orbit) * wideDist,
            );
            _lookTarget.set(fp.x, fp.y + 1.8, fp.z);
          } else if (isShortFrame) {
            // Precision dead-center 9:16 vertical Shorts framing: zero horizontal drift, generous sky room for fireworks & top overlays!
            if (spellingZoomFactor > 0.01) {
              const zoomDist = THREE.MathUtils.lerp(17.5, 11.8, spellingZoomFactor);
              const zoomH = THREE.MathUtils.lerp(5.8, 3.8, spellingZoomFactor);
              const sway = Math.sin(clockElapsed * 0.55) * 2.2 * spellingZoomFactor;
              _camDesired.set(
                fp.x - _fwd.x * zoomDist + _right.x * sway,
                fp.y + zoomH,
                fp.z - _fwd.z * zoomDist + _right.z * sway,
              );
              _lookTarget.set(fp.x + _fwd.x * 2.5, fp.y + 3.0, fp.z + _fwd.z * 2.5);
            } else {
              _camDesired.set(
                fp.x - _fwd.x * 17.5,
                fp.y + 5.8,
                fp.z - _fwd.z * 17.5,
              );
              _lookTarget.set(fp.x + _fwd.x * 10.0, fp.y + 2.8, fp.z + _fwd.z * 10.0);
            }
          } else if (spellingZoomFactor > 0.01) {
            // Smooth cinematic zoom close-up around vehicle during full-word reading ("ARKA!")
            const zoomDist = THREE.MathUtils.lerp(14.0, 7.6, spellingZoomFactor);
            const zoomH = THREE.MathUtils.lerp(5.2, 2.8, spellingZoomFactor);
            const orbit = clockElapsed * 0.45;
            _camDesired.set(
              fp.x + _fwd.x * Math.cos(orbit) * zoomDist * 0.65 + _right.x * zoomDist,
              fp.y + zoomH,
              fp.z + _fwd.z * Math.cos(orbit) * zoomDist * 0.65 + _right.z * zoomDist,
            );
            _lookTarget.set(fp.x, fp.y + 2.0, fp.z);
          } else {
            // #15 Cinematic camera shot cycle per word (follow / side_sweep / low_hero / high_arc)
            const shot = pickSpellingCameraShot(spellingWordIdx);
            if (shot === 'side_sweep') {
              const drift = Math.sin(clockElapsed * 0.45) * 4.5;
              _camDesired.set(
                fp.x + _right.x * 13.5 + _fwd.x * drift,
                fp.y + 4.4,
                fp.z + _right.z * 13.5 + _fwd.z * drift,
              );
              _lookTarget.set(fp.x + _fwd.x * 5.0, fp.y + 1.8, fp.z + _fwd.z * 5.0);
            } else if (shot === 'low_hero') {
              _camDesired.set(
                fp.x - _fwd.x * 9.5 + _right.x * 2.2,
                fp.y + 2.4,
                fp.z - _fwd.z * 9.5 + _right.z * 2.2,
              );
              _lookTarget.set(fp.x + _fwd.x * 14, fp.y + 2.1, fp.z + _fwd.z * 14);
            } else if (shot === 'high_arc') {
              _camDesired.set(
                fp.x - _fwd.x * 17.5 + _right.x * 4.5,
                fp.y + 12.5,
                fp.z - _fwd.z * 17.5 + _right.z * 4.5,
              );
              _lookTarget.set(fp.x + _fwd.x * 8.0, fp.y + 1.5, fp.z + _fwd.z * 8.0);
            } else {
              // follow (centered on vehicle!)
              _camDesired.set(
                fp.x - _fwd.x * 14.5,
                fp.y + 5.2,
                fp.z - _fwd.z * 14.5,
              );
              _lookTarget.set(fp.x + _fwd.x * 12, fp.y + 2.2, fp.z + _fwd.z * 12);
            }
          }
          const gFloor = sampleWorldGround(cur.terrain, objs, _camDesired.x, _camDesired.z) + 1.8;
          if (_camDesired.y < gFloor) _camDesired.y = gFloor;
          camera.position.lerp(_camDesired, posSmooth);
          if (!spellingCamInit) {
            spellingCamLook.copy(_lookTarget);
            spellingCamInit = true;
          } else {
            spellingCamLook.lerp(_lookTarget, lookSmooth);
          }
          camera.lookAt(spellingCamLook);
        } else if (battleActiveNow && battleHeroEntry && cur.cameraMode !== 'orbit') {
          controls.enabled = false;
          const isShortFrame =
            cur.recordAspect === '9:16' ||
            (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
          const fp = battleHeroEntry.rig.root.position;
          const fry = battleHeroEntry.rig.root.rotation.y;
          _fwd.set(-Math.sin(fry), 0, -Math.cos(fry));
          _right.set(Math.cos(fry), 0, -Math.sin(fry));
          const camPreset = battleEffectiveCamPreset;
          const isCloseupDirector = battleActiveDirectorAngle === 'closeup';
          const mapSz = Math.max(180, cur.terrain.size);
          let targetFov = 52;
          const posSmooth = 1 - Math.exp((isShortFrame ? -8.5 : camPreset === 'sniper' ? -12.0 : -4.2) * dt);
          const lookSmooth = 1 - Math.exp((isShortFrame ? -12.0 : camPreset === 'sniper' ? -14.0 : -6.2) * dt);
          let sniperTargetSwitched = false;
          const heroSniperSightOn = Boolean(
            battleCfg?.sniperMode ||
              battleEffectiveCamPreset === 'sniper' ||
              getWeaponForObject(battleHeroEntry.meta).weaponId === 'sniper_rail',
          );

          if (camPreset === 'sniper') {
            // Hide hero mesh temporarily so head/bazooka NEVER blocks the sniper crosshair
            if (battleHeroHiddenForSniperId !== battleHeroEntry.meta.id) {
              restoreSniperHiddenHero();
              battleHeroHiddenForSniperId = battleHeroEntry.meta.id;
            }
            battleHeroEntry.rig.root.visible = false;
            const heroShadowDisc = rigMap.get(battleHeroEntry.meta.id)?.shadowDisc;
            if (heroShadowDisc) heroShadowDisc.visible = false;

            const curLockedId = battleHeroTargetEntry?.meta.id ?? null;
            if (curLockedId !== battlePrevSniperTargetId) {
              sniperTargetSwitched = true;
              battlePrevSniperTargetId = curLockedId;
            }
            battleLockedTargetId = curLockedId;

            let aimDirX = _fwd.x;
            let aimDirZ = _fwd.z;
            let lookPtX = fp.x + aimDirX * 65;
            let lookPtY = fp.y + 2.15;
            let lookPtZ = fp.z + aimDirZ * 65;
            if (battleHeroTargetEntry) {
              const aimPt = computeSniperAimPoint(
                battleHeroTargetEntry.rig.root.position,
                isMonsterAsset(battleHeroTargetEntry.meta),
              );
              const dx = aimPt.x - fp.x;
              const dz = aimPt.z - fp.z;
              const d = Math.hypot(dx, dz) || 1;
              aimDirX = dx / d;
              aimDirZ = dz / d;
              lookPtX = aimPt.x;
              lookPtY = aimPt.y;
              lookPtZ = aimPt.z;
              // Smoothly align hero facing straight onto the sniper aim point in Auto mode
              if (!battleCfg?.manualControl) {
                const targetHeroYaw = Math.atan2(-dx, -dz);
                let dyaw = targetHeroYaw - battleHeroEntry.rig.root.rotation.y;
                while (dyaw > Math.PI) dyaw -= Math.PI * 2;
                while (dyaw < -Math.PI) dyaw += Math.PI * 2;
                battleHeroEntry.rig.root.rotation.y += dyaw * (1 - Math.exp(-16 * dt));
              }
            }
            _camDesired.set(
              fp.x - aimDirX * 0.45,
              fp.y + 2.95,
              fp.z - aimDirZ * 0.45,
            );
            _lookTarget.set(lookPtX, lookPtY, lookPtZ);
            targetFov = isShortFrame ? 26 : 30;
          } else {
            restoreSniperHiddenHero();
            battleLockedTargetId = null;
            battlePrevSniperTargetId = null;
            if (isCloseupDirector) {
              // Dramatic KO Kill-Cam mini zoom keeping hero dead-center in 9:16 & 16:9
              _camDesired.set(
                fp.x - _fwd.x * 10.5 + _right.x * 2.4,
                fp.y + 4.4,
                fp.z - _fwd.z * 10.5 + _right.z * 2.4,
              );
              _lookTarget.set(fp.x, fp.y + 2.0, fp.z);
              targetFov = isShortFrame ? 42 : 44;
            } else if (isShortFrame) {
              // Exact 9:16 vertical Shorts lock: hero NEVER drifts out of center frame even at map corners!
              const solved = computeShortsFocusCamera(
                { x: fp.x, y: fp.y, z: fp.z },
                fry,
                camPreset,
                mapSz,
                battleZoneCamAngle,
              );
              _camDesired.set(solved.camPos.x, solved.camPos.y, solved.camPos.z);
              _lookTarget.set(solved.lookAt.x, solved.lookAt.y, solved.lookAt.z);
              targetFov = solved.fov;
            } else if (camPreset === 'top') {
              const topH = Math.max(168, mapSz * 0.78);
              _camDesired.set(0, topH, Math.max(18, mapSz * 0.08));
              _lookTarget.set(0, 0, 0);
              targetFov = 56;
            } else if (camPreset === 'follow') {
              _camDesired.set(
                fp.x - _fwd.x * 16.5 + _right.x * 3.8,
                fp.y + 6.8,
                fp.z - _fwd.z * 16.5 + _right.z * 3.8,
              );
              _lookTarget.set(fp.x + _fwd.x * 5.0, fp.y + 2.2, fp.z + _fwd.z * 5.0);
              targetFov = 52;
            } else {
              // Default 16:9 'wide': dynamic mid-range drone view centered on the hero
              const wideH = Math.max(24, mapSz * 0.12);
              const wideDist = Math.max(36, mapSz * 0.17);
              _camDesired.set(
                fp.x + Math.sin(battleZoneCamAngle) * wideDist,
                Math.max(wideH, fp.y + wideH * 0.8),
                fp.z + Math.cos(battleZoneCamAngle) * wideDist,
              );
              _lookTarget.set(fp.x, fp.y + 1.8, fp.z);
              targetFov = 56;
            }
          }

          if (camPreset !== 'top') {
            const gFloor = sampleWorldGround(cur.terrain, objs, _camDesired.x, _camDesired.z) + 2.2;
            if (_camDesired.y < gFloor) _camDesired.y = gFloor;
          }
          const camPresetChanged = !battleCamInit || battleLastCamPreset !== camPreset;
          if (camPresetChanged) {
            camera.position.copy(_camDesired);
            battleCamLook.copy(_lookTarget);
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
            battleCamInit = true;
            battleLastCamPreset = camPreset;
          } else {
            if (Math.abs(camera.fov - targetFov) > 0.08) {
              camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6.5);
              camera.updateProjectionMatrix();
            }
            if (camPreset === 'sniper' && battleHeroTargetEntry) {
              camera.position.copy(_camDesired);
              if (sniperTargetSwitched) {
                battleCamLook.lerp(_lookTarget, Math.min(1, dt * 16));
              } else {
                // Zero lerp lag while locked on same target so it stays mathematically dead-center behind the red dot
                battleCamLook.copy(_lookTarget);
              }
            } else {
              camera.position.lerp(_camDesired, posSmooth);
              battleCamLook.lerp(_lookTarget, lookSmooth);
            }
          }
          if (scene.fog instanceof THREE.Fog && (camPreset === 'top' || camPreset === 'wide')) {
            scene.fog.near = Math.max(scene.fog.near, mapSz * 0.9);
            scene.fog.far = Math.max(scene.fog.far, mapSz * 2.2);
          }
          camera.lookAt(battleCamLook);
          _frameBaseLook.copy(battleCamLook);
          _frameBaseLookReady = true;
          _frameAdZoomBlocked = camPreset === 'sniper' || camPreset === 'top' || isCloseupDirector;

          // Razor-thin single targeting laser sight (replaces blinding halo beam spam!)
          if (heroSniperSightOn && battleHeroTargetEntry) {
            const aimPt = computeSniperAimPoint(
              battleHeroTargetEntry.rig.root.position,
              isMonsterAsset(battleHeroTargetEntry.meta),
            );
            const posAttr = sniperSightGeo.getAttribute('position') as THREE.BufferAttribute;
            if (camPreset === 'sniper') {
              const dir = new THREE.Vector3(aimPt.x - camera.position.x, aimPt.y - camera.position.y, aimPt.z - camera.position.z).normalize();
              posAttr.setXYZ(
                0,
                camera.position.x + dir.x * 2.2,
                camera.position.y + dir.y * 2.2 - 0.08,
                camera.position.z + dir.z * 2.2,
              );
            } else {
              const hYaw = battleHeroEntry.rig.root.rotation.y;
              posAttr.setXYZ(
                0,
                fp.x + Math.cos(hYaw) * 0.72 - Math.sin(hYaw) * 1.8,
                fp.y + 2.1,
                fp.z - Math.sin(hYaw) * 0.72 - Math.cos(hYaw) * 1.8,
              );
            }
            posAttr.setXYZ(1, aimPt.x, aimPt.y, aimPt.z);
            posAttr.needsUpdate = true;
            sniperSightLine.visible = true;
          } else {
            sniperSightLine.visible = false;
          }
        } else if (live?.active && live.autoCamera) {
          controls.enabled = false;
          const movers = Array.from(rigMap.values()).filter(
            (e) =>
              e.rig.root.visible &&
              (e.meta.waypoints.length >= 2 ||
                e.meta.interaction === 'vehicle' ||
                e.meta.interaction === 'aircraft' ||
                e.meta.interaction === 'character'),
          );
          if (movers.length > 0) {
            const shotInterval = Math.max(6, live.camIntervalSec);
            const shotIdx = Math.floor(clockElapsed / shotInterval);
            const focusEntry = movers[shotIdx % movers.length];
            if (focusEntry.meta.id !== lastAutoFocusId) {
              lastAutoFocusId = focusEntry.meta.id;
              cur.onFocusedObjectChange?.(focusEntry.meta);
            }
            const shot = pickAutoCameraShot(clockElapsed, shotInterval);
            const fp = focusEntry.rig.root.position;
            const fry = focusEntry.rig.root.rotation.y;
            _fwd.set(-Math.sin(fry), 0, -Math.cos(fry));
            _right.set(Math.cos(fry), 0, -Math.sin(fry));
            const smooth = 1 - Math.exp(-3.2 * dt);

            if (shot === 'side') {
              _camDesired.set(fp.x + _right.x * 13, fp.y + 4.5, fp.z + _right.z * 13);
              _lookTarget.set(fp.x, fp.y + 1.5, fp.z);
            } else if (shot === 'chase_low') {
              _camDesired.set(fp.x - _fwd.x * 11, fp.y + 2.8, fp.z - _fwd.z * 11);
              _lookTarget.set(fp.x + _fwd.x * 5, fp.y + 1.5, fp.z + _fwd.z * 5);
            } else if (shot === 'drone_orbit') {
              const ang = clockElapsed * 0.25;
              _camDesired.set(fp.x + Math.cos(ang) * 24, fp.y + 14, fp.z + Math.sin(ang) * 24);
              _lookTarget.set(fp.x, fp.y + 1.0, fp.z);
            } else if (shot === 'wide_scenic') {
              const ang = clockElapsed * 0.1;
              _camDesired.set(Math.cos(ang) * 66, 26, Math.sin(ang) * 58);
              _lookTarget.set(fp.x * 0.4, 1.5, fp.z * 0.4);
            } else {
              // road_pov ahead looking at oncoming vehicle
              _camDesired.set(fp.x + _fwd.x * 14 + _right.x * 3.5, fp.y + 2.4, fp.z + _fwd.z * 14 + _right.z * 3.5);
              _lookTarget.set(fp.x, fp.y + 1.4, fp.z);
            }
            const isShortLive =
              cur.recordAspect === '9:16' ||
              (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
            if (isShortLive) {
              _lookTarget.set(fp.x, fp.y + 1.6, fp.z);
              if (shot === 'wide_scenic') {
                const ang = clockElapsed * 0.16;
                _camDesired.set(fp.x + Math.cos(ang) * 28, Math.max(16, fp.y + 14), fp.z + Math.sin(ang) * 28);
              }
            }
            const gFloor = sampleWorldGround(cur.terrain, objs, _camDesired.x, _camDesired.z) + 1.4;
            if (_camDesired.y < gFloor) _camDesired.y = gFloor;
            camera.position.lerp(_camDesired, isShortLive ? 1 - Math.exp(-7.5 * dt) : smooth);
            camera.lookAt(_lookTarget);
            _frameBaseLook.copy(_lookTarget);
            _frameBaseLookReady = true;
          }
        } else if (cur.mode === 'play' && activeEntry) {
          sniperSightLine.visible = false;
          // Camera tracking in Play mode
          const isShortPlay =
            cur.recordAspect === '9:16' ||
            (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16');
          const p = activeEntry.rig.root.position;
          const ry = activeEntry.rig.root.rotation.y;
          _fwd.set(-Math.sin(ry), 0, -Math.cos(ry));
          _right.set(Math.cos(ry), 0, -Math.sin(ry));
          const damp = 1 - Math.exp((isShortPlay ? -10.5 : -6.5) * dt);

          const boothShot =
            activeBoothCameraInfo && activeBoothCameraInfo.actorId === activeEntry.meta.id
              ? activeBoothCameraInfo
              : null;
          if (boothShot && (cur.cameraMode === 'follow' || cur.cameraMode === 'cinematic')) {
            controls.enabled = false;
            const zoomDamp = boothShot.phase === 'showcase'
              ? 1 - Math.exp(-6.5 * dt)
              : 1 - Math.exp(-4.8 * dt);
            if (boothShot.phase === 'washing') {
              // Close 3/4 view framing the booth, overhead color sign, spinning rollers & spraying car cleanly
              const bRy = boothShot.boothRotY;
              const bFwdX = -Math.sin(bRy);
              const bFwdZ = -Math.cos(bRy);
              const bRightX = Math.cos(bRy);
              const bRightZ = -Math.sin(bRy);
              const sc = boothShot.boothScale || 1;
              const tx = boothShot.boothPos.x - bFwdX * 14.0 * sc + bRightX * 5.2 * sc;
              const tz = boothShot.boothPos.z - bFwdZ * 14.0 * sc + bRightZ * 5.2 * sc;
              const ty = Math.max(
                sampleWorldGround(cur.terrain, objs, tx, tz) + 2.2,
                boothShot.boothPos.y + 5.2 * sc,
              );
              _camDesired.set(tx, ty, tz);
              camera.position.lerp(_camDesired, zoomDamp);
              _lookTarget.set(boothShot.boothPos.x, boothShot.boothPos.y + 2.6 * sc, boothShot.boothPos.z);
            } else {
              // Hero front-3/4 close-up ZOOM in open sunlight clearly past the booth exit while TTS speaks!
              const sc = activeEntry.meta.scale || 1;
              const heroDist = activeEntry.meta.interaction === 'aircraft' ? 10.5 : Math.max(7.2, activeEntry.meta.halfExtents.z * sc * 3.05);
              const heroSide = activeEntry.meta.interaction === 'aircraft' ? 5.2 : Math.max(4.4, activeEntry.meta.halfExtents.x * sc * 2.8);
              const tx = p.x + _fwd.x * heroDist + _right.x * heroSide;
              const tz = p.z + _fwd.z * heroDist + _right.z * heroSide;
              const ty = Math.max(
                sampleWorldGround(cur.terrain, objs, tx, tz) + 1.3,
                p.y + Math.max(2.3, activeEntry.meta.halfExtents.y * sc * 1.55),
              );
              _camDesired.set(tx, ty, tz);
              camera.position.lerp(_camDesired, zoomDamp);
              _lookTarget.set(p.x, p.y + Math.max(1.1, activeEntry.meta.halfExtents.y * sc * 0.72), p.z);
            }
            if (!smoothedLookReady) {
              _smoothedLookTarget.copy(_lookTarget);
              smoothedLookReady = true;
            } else {
              _smoothedLookTarget.lerp(_lookTarget, 1 - Math.exp(-7.2 * dt));
            }
            camera.lookAt(_smoothedLookTarget);
            _frameAdZoomBlocked = true;
          } else if (cur.cameraMode === 'follow') {
            controls.enabled = false;
            const dist = activeEntry.meta.interaction === 'aircraft' ? 14 : activeEntry.meta.interaction === 'character' ? 7 : 10.5;
            const camH = activeEntry.meta.interaction === 'aircraft' ? 4.8 : activeEntry.meta.interaction === 'character' ? 3.2 : 4.2;
            _camDesired.set(p.x - _fwd.x * dist, Math.max(sampleWorldGround(cur.terrain, objs, p.x - _fwd.x * dist, p.z - _fwd.z * dist) + 1.5, p.y + camH), p.z - _fwd.z * dist);
            camera.position.lerp(_camDesired, damp);
            const lookAhead = isShortPlay ? 0 : 2.5;
            _lookTarget.set(p.x + _fwd.x * lookAhead, p.y + 1.6, p.z + _fwd.z * lookAhead);
            if (!smoothedLookReady) {
              _smoothedLookTarget.copy(_lookTarget);
              smoothedLookReady = true;
            } else {
              _smoothedLookTarget.lerp(_lookTarget, 1 - Math.exp(-8.0 * dt));
            }
            camera.lookAt(_smoothedLookTarget);
            _frameBaseLook.copy(_smoothedLookTarget);
            _frameBaseLookReady = true;
          } else if (cur.cameraMode === 'cinematic') {
            controls.enabled = false;
            const ang = clockElapsed * 0.28;
            _camDesired.set(p.x + Math.cos(ang) * 16, p.y + 6.5, p.z + Math.sin(ang) * 16);
            camera.position.lerp(_camDesired, damp * (isShortPlay ? 0.95 : 0.6));
            _lookTarget.set(p.x, p.y + 1.5, p.z);
            camera.lookAt(_lookTarget);
            _frameBaseLook.copy(_lookTarget);
            _frameBaseLookReady = true;
          } else if (cur.cameraMode === 'top') {
            controls.enabled = false;
            _frameAdZoomBlocked = true;
            const mapSz = Math.max(180, cur.terrain.size);
            const topH = isShortPlay ? Math.max(85, mapSz * 0.4) : Math.max(125, mapSz * 0.72);
            const tx = isShortPlay ? p.x : p.x * 0.12;
            const tz = isShortPlay ? p.z : p.z * 0.12;
            _camDesired.set(tx, Math.max(topH, p.y + 42), tz + (isShortPlay ? 14 : mapSz * 0.08));
            camera.position.lerp(_camDesired, damp);
            camera.lookAt(tx, isShortPlay ? p.y : 0, tz);
            if (scene.fog instanceof THREE.Fog) {
              scene.fog.near = Math.max(cur.visual.fogDistance * 0.42, mapSz * 1.15);
              scene.fog.far = Math.max(cur.visual.fogDistance, mapSz * 2.8);
              topFogBoosted = true;
            }
          } else if (cur.cameraMode === 'cockpit') {
            controls.enabled = false;
            _frameAdZoomBlocked = true;
            // Hide active player's solid body mesh so NO cab/roof/windshield wall can ever fill the screen!
            if (cockpitHiddenId !== activeEntry.meta.id) {
              restoreCockpitHidden();
              cockpitHiddenId = activeEntry.meta.id;
            }
            activeEntry.rig.root.visible = false;
            const sc = activeEntry.meta.scale || 1;
            const isChar = activeEntry.meta.interaction === 'character';
            const fwdOff = isChar ? 0.3 : activeEntry.meta.halfExtents.z * sc * 0.85;
            const rawEyeY = isChar ? 1.65 * sc : Math.max(1.85, activeEntry.meta.halfExtents.y * sc * 1.48);
            const camX = p.x + _fwd.x * fwdOff;
            const camZ = p.z + _fwd.z * fwdOff;
            const gUnder = sampleWorldGround(cur.terrain, objs, camX, camZ);
            const camY = Math.max(gUnder + 1.35, p.y + rawEyeY);
            const gAhead = sampleWorldGround(cur.terrain, objs, camX + _fwd.x * 16, camZ + _fwd.z * 16);
            camera.position.set(camX, camY, camZ);
            _lookTarget.set(camX + _fwd.x * 24, Math.max(gAhead + 1.1, camY - 0.35), camZ + _fwd.z * 24);
            camera.lookAt(_lookTarget);
          } else {
            restoreCockpitHidden();
            controls.enabled = true;
            controls.target.lerp(_lookTarget.set(p.x, p.y + 1.4, p.z), damp * (isShortPlay ? 0.95 : 0.5));
            controls.update();
            _frameBaseLook.copy(controls.target);
            _frameBaseLookReady = true;
            if (adZoomOrbitDragging) _frameAdZoomBlocked = true;
          }
          if (cur.cameraMode !== 'cockpit') {
            restoreCockpitHidden();
          }
          if (cur.cameraMode !== 'top' && topFogBoosted) {
            if (scene.fog instanceof THREE.Fog) {
              scene.fog.near = Math.max(25, cur.visual.fogDistance * 0.42);
              scene.fog.far = cur.visual.fogDistance;
            }
            topFogBoosted = false;
          }
        } else {
          sniperSightLine.visible = false;
          restoreCockpitHidden();
          if (topFogBoosted) {
            if (scene.fog instanceof THREE.Fog) {
              scene.fog.near = Math.max(25, cur.visual.fogDistance * 0.42);
              scene.fog.far = cur.visual.fogDistance;
            }
            topFogBoosted = false;
          }
          // Editor mode camera orbit
          controls.enabled = !isDraggingObj && !isBrushing;
          if (controls.enabled) controls.update();
        }

        // Occasional smooth sponsor billboard zoom for battle, track, and free modes (manual & auto)
        {
          const adZoomSurface =
            cur.adSurfaceMode ??
            (battleActiveNow
              ? 'battle'
              : cur.activeStudioSubMode === 'battle'
                ? 'battle'
                : cur.activeStudioSubMode === 'track'
                  ? 'track'
                  : cur.activeStudioSubMode === 'manual'
                    ? 'free'
                    : undefined);
          const adZoomEligible =
            cur.mode === 'play' &&
            Boolean(cur.adBillboardsConfig?.enabled) &&
            adBillboardEntries.size > 0 &&
            isAdZoomSurfaceModeEligible(adZoomSurface);
          const adZoomFocusEntry = battleActiveNow && battleHeroEntry ? battleHeroEntry : activeEntry;
          const adZoomFocusPos = adZoomFocusEntry
            ? {
                x: adZoomFocusEntry.rig.root.position.x,
                y: adZoomFocusEntry.rig.root.position.y,
                z: adZoomFocusEntry.rig.root.position.z,
              }
            : null;
          const adZoomCandidates: AdZoomCandidate[] = [];
          if (adZoomEligible) {
            adBillboardEntries.forEach((entry, instanceId) => {
              adZoomCandidates.push({
                instanceId,
                x: entry.rig.group.position.x,
                y: entry.rig.group.position.y,
                z: entry.rig.group.position.z,
                rotationY: entry.rig.group.rotation.y,
                boardCenterY: entry.rig.collider.boardCenterY,
                boardW: entry.rig.collider.boardW,
                boardH: entry.rig.collider.boardH,
                visible: entry.rig.group.visible,
                smashed: entry.smash !== null,
                doubleSided: Boolean(cur.adBillboardsConfig?.doubleSided),
                placementKind: entry.placement.placementKind,
              });
            });
          }
          adZoomState = stepAdZoomDirector(adZoomState, {
            nowSec: clockElapsed,
            eligible: adZoomEligible,
            blocked: _frameAdZoomBlocked || !_frameBaseLookReady,
            candidates: adZoomCandidates,
            focusPos: adZoomFocusPos,
            seed: clockElapsed * 1.73 + adBillboardEntries.size * 3.1,
          });
          if (adZoomState.phase === 'zooming' && adZoomState.blend > 0.001 && adZoomFocusPos) {
            const targetCand = adZoomCandidates.find((c) => c.instanceId === adZoomState.targetInstanceId);
            if (targetCand) {
              const isShortZoom = Boolean(
                cur.recordAspect === '9:16' ||
                  (mediaRecorder && mediaRecorder.state === 'recording' && recordAspect === '9:16'),
              );
              const zoomPose = computeAdBillboardZoomCamera(targetCand, adZoomFocusPos, camera.fov, isShortZoom);
              const groundFloor =
                sampleWorldGround(cur.terrain, objs, zoomPose.camPos.x, zoomPose.camPos.z) + 1.8;
              _adZoomCamPos.set(zoomPose.camPos.x, Math.max(groundFloor, zoomPose.camPos.y), zoomPose.camPos.z);
              _adZoomLookAt.set(zoomPose.lookAt.x, zoomPose.lookAt.y, zoomPose.lookAt.z);

              adZoomSavedPos.copy(camera.position);
              adZoomSavedLook.copy(_frameBaseLook);
              adZoomSavedFov = camera.fov;
              adZoomApplied = true;

              const b = adZoomState.blend;
              camera.position.lerp(_adZoomCamPos, b);
              _adZoomBlendedLook.copy(_frameBaseLook).lerp(_adZoomLookAt, b);
              camera.fov = THREE.MathUtils.lerp(adZoomSavedFov, zoomPose.targetFov, b);
              camera.updateProjectionMatrix();
              camera.lookAt(_adZoomBlendedLook);
            }
          }
        }

        // Update dynamic physics balls (centered pivot = NEVER sinks underground + bouncy long roll!)
        ballVelMap.forEach((vel, bid) => {
          const entry = rigMap.get(bid);
          if (!entry) return;
          entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + vel.vx * dt));
          entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + vel.vz * dt));
          vel.vy -= 21 * dt;
          vel.yOff += vel.vy * dt;
          if (vel.yOff < 0) {
            vel.yOff = 0;
            if (Math.abs(vel.vy) > 1.8) {
              vel.vy = -vel.vy * 0.64;
            } else {
              vel.vy = 0;
            }
          }
          const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
          entry.rig.root.position.y = gy + vel.yOff;
          // Roll ball around its own center (bodyGroup.position.y = 1.0 in models.ts)
          entry.rig.bodyGroup.rotation.x += (vel.vz * dt) / Math.max(0.4, entry.meta.scale);
          entry.rig.bodyGroup.rotation.z -= (vel.vx * dt) / Math.max(0.4, entry.meta.scale);
          entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
          vel.vx *= Math.max(0, 1 - dt * 0.72);
          vel.vz *= Math.max(0, 1 - dt * 0.72);
          if (Math.hypot(vel.vx, vel.vz) < 0.08 && vel.yOff === 0 && Math.abs(vel.vy) < 0.1) {
            ballVelMap.delete(bid);
          }
        });

        // Update flying/tumbling smashed objects (crates, cones, barriers, lamps, rocks, houses, barns)
        smashFlyMap.forEach((info, sid) => {
          const entry = rigMap.get(sid);
          if (!entry) {
            smashFlyMap.delete(sid);
            return;
          }
          entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + info.vx * dt));
          entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + info.vz * dt));
          info.vy -= 24 * dt;
          info.yOff += info.vy * dt;
          if (info.yOff < 0) {
            info.yOff = 0;
            if (Math.abs(info.vy) > 2.2) {
              info.vy = -info.vy * (info.isHeavy ? 0.36 : 0.48);
              info.vx *= 0.68;
              info.vz *= 0.68;
              info.spinX *= 0.6;
              info.spinZ *= 0.6;
              if (info.bounces < 2) {
                info.bounces += 1;
                spawnBurst(entry.rig.root.position, entry.meta.color, 6);
              }
            } else {
              info.vy = 0;
            }
          }
          const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
          entry.rig.root.position.y = gy + info.yOff;
          entry.rig.bodyGroup.rotation.x += info.spinX * dt;
          entry.rig.bodyGroup.rotation.z += info.spinZ * dt;
          entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
          if (clockElapsed >= info.settleAt) {
            spawnBurst(entry.rig.root.position, entry.meta.color, 12);
            entry.rig.root.visible = false;
            entry.shadowDisc.visible = false;
            brokenHomeMap.set(sid, {
              x: info.homeX,
              y: info.homeY,
              z: info.homeZ,
              rotY: info.homeRotY,
              scale: info.homeScale,
            });
            brokenSet.add(sid);
            brokenAtMap.set(sid, clockElapsed);
            smashFlyMap.delete(sid);
          }
        });

        // Update toppling trees -> lie fallen -> shrink -> sprout & regrow upright!
        treeToppleMap.forEach((info, tid) => {
          const entry = rigMap.get(tid);
          if (!entry) {
            treeToppleMap.delete(tid);
            return;
          }
          const st = computeTreeToppleState(clockElapsed - info.hitAt, 0.75, 7.0, 1.4);
          if (st.phase === 'standing') {
            entry.rig.root.rotation.set(0, entry.meta.rotationY, 0);
            entry.rig.root.scale.setScalar(info.homeScale);
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            treeToppleMap.delete(tid);
            return;
          }
          if (st.phase === 'regrowing' && !info.regrowBurstDone) {
            info.regrowBurstDone = true;
            spawnBurst(entry.rig.root.position, '#4ade80', 10);
            cur.audioEngine.playPop();
          }
          entry.rig.root.scale.setScalar(info.homeScale * st.scale);
          entry.rig.bodyGroup.rotation.set(info.axisX * st.tiltRad, 0, info.axisZ * st.tiltRad);
        });

        // Animate toppling & regrowing instanced perimeter trees ("pohon batasan")
        for (let i = 0; i < borderTrees.length; i++) {
          const bt = borderTrees[i];
          if (bt.hitAt === null) continue;
          const pose = getBorderTreePose(bt, clockElapsed);
          if (pose.phase === 'standing') {
            bt.hitAt = null;
            bt.regrowBurstDone = false;
            applyBorderTreeInstance(bt, clockElapsed);
          } else {
            if (pose.phase === 'regrowing' && !bt.regrowBurstDone) {
              bt.regrowBurstDone = true;
              spawnBurst(new THREE.Vector3(bt.x, bt.y + 1.5, bt.z), '#4ade80', 8);
            }
            applyBorderTreeInstance(bt, clockElapsed);
          }
        }
        if (borderTreeDirty) {
          borderTrunks.instanceMatrix.needsUpdate = true;
          borderCrowns.instanceMatrix.needsUpdate = true;
          borderTreeDirty = false;
        }

        // Animate flying/tumbling/respawning neon billboards (floworkos.com & SUBSCRIBE)
        for (const key of ['domain', 'cta'] as const) {
          const ws = worldBillboardSmash.get(key);
          if (!ws) continue;
          const plankObj = key === 'domain' ? neonPlanks.domainPlank : neonPlanks.ctaPlank;
          const gy = sampleWorldGround(cur.terrain, objs, ws.x, ws.z);
          const status = stepWorldPropSmash(ws, dt, gy, boundsHalf, clockElapsed);
          if (status === 'flying') {
            plankObj.position.set(ws.x, ws.y, ws.z);
            plankObj.rotation.set(ws.rotX, ws.rotY, ws.rotZ);
          } else if (status === 'hidden') {
            if (plankObj.visible) {
              spawnBurst(new THREE.Vector3(ws.x, ws.y + 3.0, ws.z), key === 'domain' ? '#00f0ff' : '#ff2bd6', 16);
              plankObj.visible = false;
            }
          } else if (status === 'respawned') {
            plankObj.position.set(ws.homeX, ws.homeY, ws.homeZ);
            plankObj.rotation.set(0, ws.homeRotY, 0);
            plankObj.visible = true;
            spawnBurst(new THREE.Vector3(ws.homeX, ws.homeY + 4.5, ws.homeZ), '#fef08a', 14);
            worldBillboardSmash.delete(key);
          }
        }

        // Animate toppling/falling custom Reklame Bisnis billboards (or protective sponsor wobble!)
        adBillboardEntries.forEach((entry) => {
          const s = entry.smash;
          if (!s) {
            if (entry.wobbleTimer > 0) {
              entry.wobbleTimer = Math.max(0, entry.wobbleTimer - dt);
              const env = entry.wobbleTimer / 0.55;
              const shake = Math.sin(clockElapsed * 28) * 0.08 * env;
              entry.rig.group.rotation.set(shake, entry.placement.rotationY, shake * 0.5);
              if (entry.wobbleTimer === 0) {
                entry.rig.group.rotation.set(0, entry.placement.rotationY, 0);
              }
            }
            return;
          }
          const gy = sampleWorldGround(cur.terrain, objs, s.x, s.z);
          const status = stepAdBillboardSmash(s, dt, gy, boundsHalf, clockElapsed);
          if (status === 'falling' || status === 'fallen') {
            entry.rig.group.position.set(s.x, s.y, s.z);
            entry.rig.group.rotation.set(s.tiltRad, s.homeRotY, s.rollRad);
          } else if (status === 'respawned') {
            entry.smash = null;
            entry.rig.group.position.set(s.homeX, s.homeY, s.homeZ);
            entry.rig.group.rotation.set(0, s.homeRotY, 0);
            spawnBurst(
              new THREE.Vector3(s.homeX, s.homeY + entry.rig.collider.boardCenterY, s.homeZ),
              entry.placement.item.frameColor || '#f59e0b',
              12,
            );
          }
        });

        // IAB / MRC Proof of Play viewability sampler (~4Hz, zero React setState inside RAF)
        if (adBillboardEntries.size > 0 && clockElapsed - lastProofSampleAt >= 0.25) {
          const sampleDt = lastProofSampleAt < 0 ? 0.25 : Math.min(0.6, clockElapsed - lastProofSampleAt);
          lastProofSampleAt = clockElapsed;
          const mapId = cur.terrain.customMapName || cur.terrain.presetId || 'map';
          const clipHalfX =
            activeAdVideoFormat === '9:16' ? computeShortsNdcClipHalfX(camera.aspect || 16 / 9) : 1;
          adBillboardEntries.forEach((entry) => {
            if (!entry.rig.group.visible || entry.smash) return;
            const col = entry.rig.collider;
            const cx = entry.placement.x;
            const cy = entry.placement.y + col.boardCenterY;
            const cz = entry.placement.z;
            const distSq = camera.position.distanceToSquared(_proofCorner.set(cx, cy, cz));
            if (distSq > 165 * 165) return;
            const ry = entry.placement.rotationY;
            const hw = col.boardW * 0.5;
            const hh = col.boardH * 0.5;
            const cosR = Math.cos(ry);
            const sinR = Math.sin(ry);
            let minX = Infinity;
            let maxX = -Infinity;
            let minY = Infinity;
            let maxY = -Infinity;
            let anyInFront = false;
            if (entry.placement.placementKind === 'road_decal') {
              for (const sx of [-1, 1]) {
                for (const sz of [-1, 1]) {
                  const lx = sx * hw;
                  const lz = sz * hh;
                  _proofCorner.set(cx + cosR * lx + sinR * lz, entry.placement.y + 0.085, cz - sinR * lx + cosR * lz);
                  _proofCorner.project(camera);
                  if (_proofCorner.z >= -1 && _proofCorner.z <= 1) anyInFront = true;
                  if (_proofCorner.x < minX) minX = _proofCorner.x;
                  if (_proofCorner.x > maxX) maxX = _proofCorner.x;
                  if (_proofCorner.y < minY) minY = _proofCorner.y;
                  if (_proofCorner.y > maxY) maxY = _proofCorner.y;
                }
              }
            } else {
              for (const sx of [-1, 1]) {
                for (const sy of [-1, 1]) {
                  _proofCorner.set(cx + cosR * sx * hw, cy + sy * hh, cz - sinR * sx * hw);
                  _proofCorner.project(camera);
                  if (_proofCorner.z >= -1 && _proofCorner.z <= 1) anyInFront = true;
                  if (_proofCorner.x < minX) minX = _proofCorner.x;
                  if (_proofCorner.x > maxX) maxX = _proofCorner.x;
                  if (_proofCorner.y < minY) minY = _proofCorner.y;
                  if (_proofCorner.y > maxY) maxY = _proofCorner.y;
                }
              }
            }
            const cov = computeProjectedCoverageRatio(minX, maxX, minY, maxY, !anyInFront, clipHalfX);
            if (cov > 0) {
              recordVisibilitySample(proofStore, {
                instanceId: entry.placement.instanceId,
                campaignId: entry.placement.item.campaignId || entry.placement.item.id,
                label: entry.placement.item.text || entry.placement.item.mediaName || 'Reklame',
                mode: activeAdModeKey,
                mapId,
                coverageRatio: cov,
                dtSec: sampleDt,
              });
              proofDirty = true;
            }
          });
          if (proofDirty && clockElapsed - lastProofSaveAt >= 4.0) {
            saveProofOfPlayEntries(proofStore.entries);
            lastProofSaveAt = clockElapsed;
            proofDirty = false;
          }
        }

        // Animate flying/tumbling/respawning hardcoded studio props (countingTowerGroup & birthdayGroup)
        for (const key of ['counting_tower', 'birthday_cake'] as const) {
          const ws = studioPropSmash.get(key);
          if (!ws) continue;
          const grp = key === 'counting_tower' ? countingTowerGroup : birthdayGroup;
          const gy = sampleWorldGround(cur.terrain, objs, ws.x, ws.z);
          const status = stepWorldPropSmash(ws, dt, gy, boundsHalf, clockElapsed);
          if (status === 'flying') {
            grp.position.set(ws.x, ws.y, ws.z);
            grp.rotation.set(ws.rotX, ws.rotY, ws.rotZ);
          } else if (status === 'hidden') {
            grp.visible = false;
          } else if (status === 'respawned') {
            grp.position.set(ws.homeX, ws.homeY, ws.homeZ);
            grp.rotation.set(0, ws.homeRotY, 0);
            grp.visible = key === 'counting_tower' ? activeModeProfile.id === 'edu_counting_drop' : Boolean(cur.birthdaySettings?.active);
            studioPropSmash.delete(key);
          }
        }

        // Update Physics Playground objects (Wobble Bridge, Swing Gate, Trampoline, Foam Car Wash, Domino Chain)
        actorAirHopMap.forEach((hop, aid) => {
          const entry = rigMap.get(aid);
          if (!entry || entry.meta.interaction === 'aircraft') {
            actorAirHopMap.delete(aid);
            return;
          }
          const px = entry.rig.root.position.x;
          const pz = entry.rig.root.position.z;
          const rawGy = sampleWorldGround(cur.terrain, objs, px, pz);
          const isBoatOnWater =
            entry.meta.assetId === 'kapal_laut' &&
            waterMesh.visible &&
            rawGy < activeBiomeWaterBaseY;
          const baseGy = isBoatOnWater ? activeBiomeWaterBaseY - 0.12 : rawGy;
          const res = stepActorAirHop(hop, dt);
          if (res.bounceSquash !== null) {
            squashMap.set(aid, res.bounceSquash);
          }
          if (res.landed || !res.nextHop) {
            actorAirHopMap.delete(aid);
            entry.rig.root.position.y = baseGy;
            entry.shadowDisc.position.set(px, (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : rawGy) + 0.04, pz);
            entry.shadowDisc.scale.setScalar(entry.meta.scale);
            const ds = dynMap.get(aid);
            if (ds) ds.position.y = baseGy;
            return;
          }
          actorAirHopMap.set(aid, res.nextHop);
          entry.rig.root.position.y = baseGy + res.yOff;
          entry.shadowDisc.position.set(px, (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : rawGy) + 0.04, pz);
          entry.shadowDisc.scale.setScalar(
            entry.meta.scale * (res.yOff > 0.2 ? Math.max(0.42, 1 - res.yOff * 0.06) : 1),
          );
          const ds = dynMap.get(aid);
          if (ds) ds.position.y = baseGy + res.yOff;
        });

        wobbleBridgeMap.forEach((info, wid) => {
          const entry = rigMap.get(wid);
          const deck = entry?.rig.bodyGroup.getObjectByName('wobble_deck');
          if (!entry || !deck) {
            wobbleBridgeMap.delete(wid);
            return;
          }
          const st = computeWobbleBridgeState(clockElapsed - info.hitAt, info.intensity);
          deck.rotation.set(st.pitchRad, 0, st.rollRad);
          deck.position.y = st.dipY;
          if (!st.active) wobbleBridgeMap.delete(wid);
        });

        swingGateMap.forEach((info, gid) => {
          const entry = rigMap.get(gid);
          const leftDoor = entry?.rig.bodyGroup.getObjectByName('swing_door_left');
          const rightDoor = entry?.rig.bodyGroup.getObjectByName('swing_door_right');
          if (!entry || !leftDoor || !rightDoor) {
            swingGateMap.delete(gid);
            return;
          }
          const next = stepSwingGateSpring(info.angle, info.vel, dt);
          info.angle = next.angle;
          info.vel = next.angularVel;
          leftDoor.rotation.y = next.angle;
          rightDoor.rotation.y = -next.angle;
          if (next.settled && clockElapsed >= info.cooldownUntil) {
            swingGateMap.delete(gid);
          }
        });

        trampolineBounceMap.forEach((hitAt, tid) => {
          const entry = rigMap.get(tid);
          const pad = entry?.rig.bodyGroup.getObjectByName('trampoline_pad');
          if (!entry || !pad) {
            trampolineBounceMap.delete(tid);
            return;
          }
          const b = computeTrampolineBounce(clockElapsed - hitAt);
          pad.scale.set(b.scaleX, b.scaleY, b.scaleZ);
          if (!b.active) trampolineBounceMap.delete(tid);
        });

        // Continuous live animation on Foam Car Wash: spinning brushes + cascading soap curtain + high-pressure spray fans + soapy floor foam
        const shouldEmitAmbientWashMist = clockElapsed - lastWashAmbientAt > 0.36;
        let emittedAmbientWash = false;
        rigMap.forEach((entry, wid) => {
          if (entry.meta.assetId !== 'foam_car_wash') return;
          const isWashing = activeWashBayIds.has(wid);
          const spinSide = isWashing ? 11.5 : 2.6;
          const spinTop = isWashing ? 9.5 : 2.2;
          const bl = entry.rig.bodyGroup.getObjectByName('wash_brush_l');
          const br = entry.rig.bodyGroup.getObjectByName('wash_brush_r');
          const bt = entry.rig.bodyGroup.getObjectByName('wash_brush_top');
          if (bl) bl.rotation.y += spinSide * dt;
          if (br) br.rotation.y -= spinSide * dt;
          if (bt) bt.rotation.x += spinTop * dt;

          // Scroll cascading white-cyan soap foam curtain downward
          const foamCurtain = entry.rig.bodyGroup.getObjectByName('wash_foam_curtain') as THREE.Mesh | undefined;
          if (foamCurtain) {
            const fm = foamCurtain.material as THREE.MeshBasicMaterial;
            if (fm.map) {
              fm.map.offset.y += (isWashing ? 1.85 : 0.72) * dt;
              fm.opacity = isWashing ? 0.94 : 0.74;
            }
          }

          // Scroll high-pressure water spray fans outward from all brass nozzles
          const sprayGroup = entry.rig.bodyGroup.getObjectByName('wash_spray_group');
          if (sprayGroup) {
            sprayGroup.scale.setScalar(isWashing ? 1.08 + Math.sin(clockElapsed * 18) * 0.03 : 0.96 + Math.sin(clockElapsed * 8) * 0.02);
            const firstMesh = sprayGroup.children[0]?.children[0] as THREE.Mesh | undefined;
            if (firstMesh) {
              const sm = firstMesh.material as THREE.MeshBasicMaterial;
              if (sm.map) {
                sm.map.offset.y += (isWashing ? 5.2 : 2.6) * dt;
              }
              sm.opacity = isWashing ? 0.92 : 0.64;
            }
          }

          // Swirl white soap foam across wet drain grate floor
          const floorFoam = entry.rig.bodyGroup.getObjectByName('wash_floor_foam') as THREE.Mesh | undefined;
          if (floorFoam) {
            const ffm = floorFoam.material as THREE.MeshBasicMaterial;
            if (ffm.map) {
              ffm.map.offset.x += 0.14 * dt;
              ffm.map.offset.y += (isWashing ? 0.42 : 0.16) * dt;
              ffm.opacity = isWashing ? 0.9 : 0.68;
            }
          }

          // Ambient soft mist & drifting soap puffs visible inside the bay when camera is near
          if (shouldEmitAmbientWashMist && camera.position.distanceTo(entry.rig.root.position) < 95) {
            emittedAmbientWash = true;
            const bp = entry.rig.root.position;
            const sc = entry.meta.scale;
            realisticVfx.emitMist(
              new THREE.Vector3(bp.x + (Math.random() - 0.5) * 4.2 * sc, bp.y + 1.4 * sc, bp.z - 1.4 * sc),
              '#e0f2fe',
              2,
              0.95 * sc,
            );
            realisticVfx.emitSmoke(
              new THREE.Vector3(bp.x + (Math.random() - 0.5) * 3.8 * sc, bp.y + 2.4 * sc, bp.z + 1.8 * sc),
              '#f8fafc',
              1,
              0.85 * sc,
              0.42,
            );
          }
        });
        if (emittedAmbientWash) lastWashAmbientAt = clockElapsed;

        // Continuous live animation on Paint Wash Booths (spinning rollers + scrolling paint curtain + pulsing nozzles)
        const shouldEmitPaintAmbient = clockElapsed - lastPaintAmbientAt > 0.34;
        let emittedPaintAmbient = false;
        rigMap.forEach((entry, tid) => {
          if (entry.meta.assetId !== 'color_tunnel') return;
          const spec = parsePaintTunnelSpec(entry.meta.decalText);
          if (!spec) return;
          const isSpraying = activePaintTunnelIds.has(tid);
          const spinSpeed = isSpraying ? 7.8 : 1.5;
          const brushL = entry.rig.bodyGroup.getObjectByName('paint_brush_l');
          if (brushL) brushL.rotation.y += spinSpeed * dt;
          const brushR = entry.rig.bodyGroup.getObjectByName('paint_brush_r');
          if (brushR) brushR.rotation.y -= spinSpeed * dt;
          const brushTop = entry.rig.bodyGroup.getObjectByName('paint_brush_top');
          if (brushTop) brushTop.rotation.x += spinSpeed * dt;
          const curtain = entry.rig.bodyGroup.getObjectByName('paint_curtain') as THREE.Mesh | undefined;
          if (curtain) {
            const cm = curtain.material as THREE.MeshBasicMaterial;
            if (cm.map) {
              cm.map.offset.y += (isSpraying ? 2.5 : 0.65) * dt;
              cm.opacity = isSpraying ? 0.72 : 0.50;
            }
          }
          const sprayGroup = entry.rig.bodyGroup.getObjectByName('paint_spray_group');
          if (sprayGroup) {
            const pulse = isSpraying
              ? 1.14 + Math.sin(clockElapsed * 20) * 0.07
              : 0.94 + Math.sin(clockElapsed * 7) * 0.03;
            sprayGroup.scale.setScalar(pulse);
          }
          if (shouldEmitPaintAmbient && camera.position.distanceTo(entry.rig.root.position) < 110) {
            emittedPaintAmbient = true;
            const bp = entry.rig.root.position;
            const sc = entry.meta.scale;
            realisticVfx.emitMist(
              new THREE.Vector3(bp.x + (Math.random() - 0.5) * 4.5 * sc, bp.y + 1.8 * sc, bp.z + (Math.random() - 0.5) * 2.4 * sc),
              spec.hex,
              isSpraying ? 3 : 1,
              (isSpraying ? 1.08 : 0.72) * sc,
            );
          }
        });
        if (emittedPaintAmbient) lastPaintAmbientAt = clockElapsed;

        // Domino chain-reaction tipping + auto-reset upright after 8.5s for endless play
        dominoFallMap.forEach((info, did) => {
          const entry = rigMap.get(did);
          if (!entry) {
            dominoFallMap.delete(did);
            return;
          }
          const elapsed = clockElapsed - info.hitAt;
          if (elapsed > 8.5) {
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            dominoFallMap.delete(did);
            spawnBurst(entry.rig.root.position, entry.meta.color, 4);
            return;
          }
          const st = computeDominoFallAngle(elapsed, info.dir);
          // Tip forward around local X (-dir tips -Z end down to floor)
          entry.rig.bodyGroup.rotation.x = -st.tiltRad;
          if (st.shouldTriggerNext && !info.nextTriggered) {
            info.nextTriggered = true;
            const candidates: { id: string; x: number; z: number; fallen: boolean }[] = [];
            rigMap.forEach((cand, cid) => {
              if (cand.meta.assetId === 'domino_block') {
                candidates.push({
                  id: cid,
                  x: cand.rig.root.position.x,
                  z: cand.rig.root.position.z,
                  fallen: dominoFallMap.has(cid),
                });
              }
            });
            const nextId = findNextChainDomino(
              {
                id: did,
                x: entry.rig.root.position.x,
                z: entry.rig.root.position.z,
                rotY: entry.meta.rotationY,
              },
              candidates,
              info.dir,
            );
            if (nextId) {
              const nextEntry = rigMap.get(nextId);
              if (nextEntry) {
                triggerDominoHit(nextEntry, info.dir, info.chainStep + 1);
              }
            }
          }
        });

        // Update bumped people & animals cartoon flip + safe pop-back-up recovery
        knockbackMap.forEach((kb, kid) => {
          const entry = rigMap.get(kid);
          if (!entry) return;
          if (clockElapsed >= kb.recoverAt) {
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
            entry.rig.root.position.y = gy;
            if (clockElapsed >= kb.cooldownUntil) {
              knockbackMap.delete(kid);
            }
            return;
          }
          entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + kb.vx * dt));
          entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + kb.vz * dt));
          kb.vy -= 24 * dt;
          kb.yOff += kb.vy * dt;
          if (kb.yOff < 0) {
            kb.yOff = 0;
            kb.vy = Math.abs(kb.vy) > 2 ? -kb.vy * 0.42 : 0;
            kb.vx *= 0.65;
            kb.vz *= 0.65;
            kb.spinX *= 0.55;
            kb.spinZ *= 0.55;
          }
          const gy = sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
          entry.rig.root.position.y = gy + kb.yOff;
          entry.rig.bodyGroup.rotation.x += kb.spinX * dt;
          entry.rig.bodyGroup.rotation.z += kb.spinZ * dt;
          entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
        });

        // Apply visible vehicle dent deformation, burning flames, smoke plumes, shockwave & auto-respawn
        let activeFireLightCount = 0;
        const shouldEmitFlames = clockElapsed - fireFlameTickAt > 0.055;
        if (shouldEmitFlames) fireFlameTickAt = clockElapsed;

        fireStateMap.forEach((fs, vid) => {
          const entry = rigMap.get(vid);
          if (!entry) return;
          if (isFireRespawnReady(fs, clockElapsed)) {
            fireStateMap.delete(vid);
            damageMap.delete(vid);
            actorAirHopMap.delete(vid);
            const px = entry.rig.root.position.x;
            const pz = entry.rig.root.position.z;
            const rawGy = sampleWorldGround(cur.terrain, objs, px, pz);
            const isBoatOnWater =
              entry.meta.assetId === 'kapal_laut' &&
              waterMesh.visible &&
              rawGy < activeBiomeWaterBaseY;
            if (entry.meta.interaction !== 'aircraft' || entry.meta.isParked) {
              const targetY = isBoatOnWater ? activeBiomeWaterBaseY - 0.12 : rawGy;
              entry.rig.root.position.y = targetY;
              entry.shadowDisc.position.set(px, (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : rawGy) + 0.04, pz);
              entry.shadowDisc.scale.setScalar(entry.meta.scale);
              const ds = dynMap.get(vid);
              if (ds) ds.position.y = targetY;
            }
            entry.rig.bodyGroup.scale.set(1, 1, 1);
            entry.rig.bodyGroup.rotation.set(0, 0, 0);
            updateRigColor(entry.rig, entry.meta.color);
            realisticVfx.emitMist(entry.rig.root.position, '#bae6fd', 6, 1.15);
            return;
          }
          if ((fs.stage === 'burning' || fs.stage === 'exploded') && activeFireLightCount < fireLights.length) {
            const fl = fireLights[activeFireLightCount++];
            fl.position.set(
              entry.rig.root.position.x,
              entry.rig.root.position.y + 2.0,
              entry.rig.root.position.z,
            );
            fl.intensity = 3.2 + Math.sin(clockElapsed * 20 + vid.length) * 1.1;
          }
          if (shouldEmitFlames) {
            const p = entry.rig.root.position;
            if (fs.stage === 'burning' || fs.stage === 'exploded') {
              realisticVfx.emitFlame(
                new THREE.Vector3(p.x, p.y + 0.95, p.z),
                fs.stage === 'exploded' ? 1.35 : 1.0,
                fs.stage === 'exploded' ? 1.35 : 0.95,
              );
              if (Math.random() < 0.65) {
                realisticVfx.emitSmoke(
                  new THREE.Vector3(p.x, p.y + 1.85, p.z),
                  fs.stage === 'exploded' ? '#1c2026' : '#2f343c',
                  1,
                  fs.stage === 'exploded' ? 1.45 : 1.15,
                  fs.stage === 'exploded' ? 0.72 : 0.58,
                );
              }
              if (Math.random() < 0.35) {
                realisticVfx.emitSparks(new THREE.Vector3(p.x, p.y + 1.2, p.z), 2, 0.75);
              }
              if (clockElapsed - fireCrackleAt > 0.6) {
                fireCrackleAt = clockElapsed;
                cur.audioEngine.playFireCrackle();
              }
            }
          }
        });
        for (let i = activeFireLightCount; i < fireLights.length; i++) {
          fireLights[i].intensity = 0;
        }
        if (shockwaveTimer > 0) {
          shockwaveTimer = Math.max(0, shockwaveTimer - dt);
          const progress = 1 - shockwaveTimer / 0.72;
          shockwaveMesh.scale.setScalar(1 + progress * 9.5);
          shockwaveMat.opacity = Math.max(0, (1 - progress) * 0.62);
          if (shockwaveTimer <= 0) shockwaveMesh.visible = false;
        }

        // Update pooled scorch decals, skidmarks, flying crash debris & volumetric VFX particles
        for (const sc of scorchPool) {
          if (sc.life <= 0) continue;
          sc.life = Math.max(0, sc.life - dt);
          sc.mat.opacity = Math.min(0.72, sc.life * 0.08);
          if (sc.life <= 0) sc.mesh.visible = false;
        }
        for (const sk of skidPool) {
          if (sk.life <= 0) continue;
          sk.life = Math.max(0, sk.life - dt);
          sk.mat.opacity = Math.min(0.55, sk.life * 0.07);
          if (sk.life <= 0) sk.mesh.visible = false;
        }
        for (const d of debrisPool) {
          if (d.life <= 0) continue;
          d.life = Math.max(0, d.life - dt);
          d.vel.y -= 24 * dt;
          d.mesh.position.addScaledVector(d.vel, dt);
          d.mesh.rotation.x += d.spin.x * dt;
          d.mesh.rotation.y += d.spin.y * dt;
          d.mesh.rotation.z += d.spin.z * dt;
          const gy = sampleWorldGround(cur.terrain, objs, d.mesh.position.x, d.mesh.position.z);
          if (d.mesh.position.y < gy + 0.14) {
            d.mesh.position.y = gy + 0.14;
            d.vel.y = Math.abs(d.vel.y) * 0.35;
            d.vel.x *= 0.72;
            d.vel.z *= 0.72;
            d.spin.multiplyScalar(0.65);
          }
          if (d.life <= 0) d.mesh.visible = false;
        }
        realisticVfx.update(dt);
        weaponFx.updateProjectiles(dt, clockElapsed);
        weaponFx.updateLaserAndWaves(dt);

        // Step active weapon projectiles (ballistic arc, homing lock, live fire/ember/smoke trails for ALL weapons!)
        for (const p of weaponFx.projectiles) {
          if (!p.active) continue;
          p.age += dt;
          if (p.age >= p.maxAge) {
            p.active = false;
            p.mesh.visible = false;
            continue;
          }
          const homingTargetPos = p.homingId ? rigMap.get(p.homingId)?.rig.root.position ?? null : null;
          const next = stepProjectileMotion(
            p.mesh.position,
            p.vel,
            p.spec.gravity,
            dt,
            homingTargetPos ? { x: homingTargetPos.x, y: homingTargetPos.y, z: homingTargetPos.z } : null,
            6.2,
          );
          p.mesh.position.set(next.pos.x, next.pos.y, next.pos.z);
          p.vel.set(next.vel.x, next.vel.y, next.vel.z);
          p.mesh.lookAt(next.pos.x + next.vel.x, next.pos.y + next.vel.y, next.pos.z + next.vel.z);

          // Universal live flame + ember + smoke trail driven by every weapon's fire profile
          const pProf = getWeaponFireProfile(p.spec.weaponId);
          if (Math.random() < pProf.trailFlameChance) {
            realisticVfx.emitFlame(p.mesh.position, pProf.trailFlameIntensity, pProf.isFireball ? 0.62 : 0.3, pProf.flameColor);
          }
          if (Math.random() < pProf.trailSmokeChance) {
            realisticVfx.emitSmoke(
              p.mesh.position,
              pProf.smokeColor,
              p.spec.weaponId === 'bazoka_blok' ? 2 : 1,
              pProf.isFireball ? 0.72 : 0.52,
              0.46,
            );
          }
          if (Math.random() < pProf.trailEmberChance) {
            realisticVfx.emitSparks(p.mesh.position, pProf.isFireball ? 3 : 2, 0.55, pProf.emberColor);
          }

          // Check ground hit or object hit
          const gy = sampleWorldGround(cur.terrain, objs, next.pos.x, next.pos.z);
          let hitObjId: string | null = null;
          rigMap.forEach((o, oid) => {
            if (hitObjId || oid === p.ownerId || brokenSet.has(oid) || smashFlyMap.has(oid)) return;
            if (!isWeaponHittable(o.meta)) return;
            const dx = o.rig.root.position.x - next.pos.x;
            const dy = o.rig.root.position.y + Math.max(1.0, o.meta.halfExtents.y * o.meta.scale) - next.pos.y;
            const dz = o.rig.root.position.z - next.pos.z;
            const rad =
              o.meta.assetId === 'street_lamp'
                ? 1.5
                : o.meta.interaction === 'destructible' || o.meta.interaction === 'dynamic'
                  ? Math.max(2.2, Math.max(o.meta.halfExtents.x, o.meta.halfExtents.z) * o.meta.scale * 1.1)
                  : o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft' || o.meta.interaction === 'trailer'
                    ? 3.2
                    : Math.max(2.6, Math.max(o.meta.halfExtents.x, o.meta.halfExtents.z) * o.meta.scale * 1.05);
            if (Math.hypot(dx, dy, dz) < rad) {
              hitObjId = oid;
            }
          });

          // Also check projectile hits against perimeter trees, neon billboards (floworkos.com / SUBSCRIBE) & studio props
          let hitWorldProp = false;
          if (!hitObjId && borderTrunks.visible) {
            for (let i = 0; i < borderTrees.length; i++) {
              const bt = borderTrees[i];
              if (bt.hitAt !== null) continue;
              if (
                next.pos.y >= bt.y - 0.5 &&
                next.pos.y <= bt.y + bt.height + 0.8 &&
                Math.hypot(next.pos.x - bt.x, next.pos.z - bt.z) <= Math.max(2.1, bt.radius * 1.45)
              ) {
                hitWorldProp = true;
                triggerBorderTreeTopple(bt, next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(16, p.spec.knockback));
                break;
              }
            }
          }
          if (!hitObjId && !hitWorldProp) {
            for (const key of ['domain', 'cta'] as const) {
              if (worldBillboardSmash.has(key)) continue;
              const plank = key === 'domain' ? neonPlanks.domainPlank : neonPlanks.ctaPlank;
              if (!plank.visible) continue;
              if (
                testObbProjectileHit(
                  next.pos,
                  plank.position,
                  plank.rotation.y,
                  NEON_PLANK_COLLIDER.halfW,
                  NEON_PLANK_COLLIDER.halfD,
                  NEON_PLANK_COLLIDER.boardMaxY,
                )
              ) {
                hitWorldProp = true;
                triggerWorldBillboardSmash(key, next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(18, p.spec.knockback));
                break;
              }
            }
          }
          if (!hitObjId && !hitWorldProp) {
            for (const entry of adBillboardEntries.values()) {
              if (entry.smash || !entry.rig.group.visible) continue;
              if (entry.placement.placementKind === 'road_decal') continue;
              if (
                testObbProjectileHit(
                  next.pos,
                  entry.rig.group.position,
                  entry.placement.rotationY,
                  entry.rig.collider.halfW,
                  entry.rig.collider.halfD,
                  entry.rig.collider.maxY,
                )
              ) {
                hitWorldProp = true;
                triggerAdBillboardSmash(
                  entry,
                  next.pos.x - p.mesh.position.x,
                  next.pos.z - p.mesh.position.z,
                  Math.max(16, p.spec.knockback),
                );
                break;
              }
            }
          }
          if (!hitObjId && !hitWorldProp) {
            if (
              countingTowerGroup.visible &&
              !studioPropSmash.has('counting_tower') &&
              next.pos.y <= countingTowerGroup.position.y + 13 &&
              Math.hypot(next.pos.x - countingTowerGroup.position.x, next.pos.z - countingTowerGroup.position.z) <= 2.9
            ) {
              hitWorldProp = true;
              triggerStudioPropSmash('counting_tower', next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(16, p.spec.knockback));
            } else if (
              birthdayGroup.visible &&
              !studioPropSmash.has('birthday_cake') &&
              next.pos.y <= birthdayGroup.position.y + 8 &&
              Math.hypot(next.pos.x - birthdayGroup.position.x, next.pos.z - birthdayGroup.position.z) <= 4.1
            ) {
              hitWorldProp = true;
              triggerStudioPropSmash('birthday_cake', next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(16, p.spec.knockback));
            }
          }

          if (hitObjId || hitWorldProp || next.pos.y <= gy + 0.35) {
            const hitGroundDirectly = !hitObjId && !hitWorldProp && next.pos.y <= gy + 0.35;
            const impactPos = p.mesh.position.clone();
            p.active = false;
            p.mesh.visible = false;

            if (pProf.heavyExplosion || p.spec.effectKind === 'fire' || p.spec.blastRadius >= 5.0) {
              realisticVfx.emitExplosionPlume(impactPos);
              weaponFx.spawnWave(impactPos, Math.max(4.8, p.spec.blastRadius * 1.45), 0.56, pProf.waveColor);
              const blastDist = camera.position.distanceTo(impactPos);
              const isHeroProj =
                p.ownerId === primaryVehicleId || (battleHeroId !== null && p.ownerId === battleHeroId);
              if (isHeroProj) {
                cur.audioEngine.playExplosion(0.65, { priority: true, distanceScale: 1 });
              } else if (blastDist < 72) {
                cur.audioEngine.playExplosion(0.55, { priority: false, distanceScale: Math.max(0.1, 1 - blastDist / 76) });
              }
              const sc = scorchPool[scorchIdx++ % scorchPool.length];
              sc.mesh.position.set(impactPos.x, gy + 0.06, impactPos.z);
              sc.mesh.scale.setScalar(hitGroundDirectly ? 1.25 : 1.0);
              sc.mesh.visible = true;
              sc.mat.opacity = 0.78;
              sc.life = 16;
              if (hitGroundDirectly || impactPos.y <= gy + 2.5) {
                applyTerrainCraterAt(impactPos.x, impactPos.z, Math.max(4.5, p.spec.blastRadius * 0.85), 0.55);
              }
            } else {
              realisticVfx.emitFireExplosion(impactPos, pProf.impactFlameScale, pProf.impactSparkCount, pProf.flameColor);
              weaponFx.spawnWave(impactPos, Math.max(3.6, p.spec.blastRadius * 1.25), 0.4, pProf.waveColor);
              const sc = scorchPool[scorchIdx++ % scorchPool.length];
              sc.mesh.position.set(impactPos.x, gy + 0.06, impactPos.z);
              sc.mesh.scale.setScalar(0.85);
              sc.mesh.visible = true;
              sc.mat.opacity = 0.58;
              sc.life = 14;
              const crashDist = camera.position.distanceTo(impactPos);
              if (crashDist < 55) cur.audioEngine.playCrash(0.42 * Math.max(0.15, 1 - crashDist / 60));
            }
            blastWorldProps(impactPos, p.spec.blastRadius, Math.max(14, p.spec.knockback));

            // Apply blast radius damage & knockback
            rigMap.forEach((o, oid) => {
              if (oid === p.ownerId) return;
              const d = o.rig.root.position.distanceTo(impactPos);
              if (d <= p.spec.blastRadius) {
                const isHeroBlast =
                  p.ownerId === primaryVehicleId || (battleHeroId !== null && p.ownerId === battleHeroId);
                const blastDmgMult = isHeroBlast ? BATTLE_HERO_DAMAGE_MULT : 1;
                if (isBattleCombatant(o.meta) && battleActiveNow) {
                  const bag = battleAgentMap.get(oid);
                  if (bag && bag.respawnAt === null && p.spec.damage > 0) {
                    const falloff = Math.max(0.45, 1 - d / Math.max(1, p.spec.blastRadius));
                    const hpScale = o.meta.isBoss
                      ? BATTLE_BOSS_MAX_HP_SCALE
                      : isMonsterAsset(o.meta)
                        ? BATTLE_MONSTER_MAX_HP_SCALE
                        : isGankMotorAsset(o.meta)
                          ? BATTLE_GANK_MAX_HP_SCALE
                          : undefined;
                    const dmgRes = applyBattleDamage(
                      bag.hp,
                      false,
                      p.spec.damage * falloff * 0.65 * blastDmgMult,
                      clockElapsed,
                      o.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                      Boolean(o.meta.isMainVehicle),
                      hpScale,
                    );
                    bag.hp = dmgRes.nextHp;
                    bag.respawnAt = dmgRes.respawnAt;
                    if (dmgRes.justKo) {
                      realisticVfx.emitExplosionPlume(o.rig.root.position);
                      const koDist = camera.position.distanceTo(o.rig.root.position);
                      if (isHeroBlast) {
                        battleLastKoAt = clockElapsed;
                        cur.onHeroHitMarker?.('kill');
                        if (
                          (o.meta.isBoss || isMonsterAsset(o.meta) || isGankMotorAsset(o.meta)) &&
                          battleCfg?.killCamSlowMo !== false
                        ) {
                          slowMoState = triggerSlowMo(o.rig.root.position, o.meta.isBoss ? 0.72 : 0.5);
                          cameraShake = Math.max(cameraShake, o.meta.isBoss ? 0.52 : 0.32);
                        }
                        cur.audioEngine.playExplosion(0.6, { priority: true, distanceScale: 1 });
                      } else if (koDist < 72) {
                        cur.audioEngine.playExplosion(0.5, { priority: false, distanceScale: Math.max(0.1, 1 - koDist / 76) });
                      }
                      if (o.meta.isMainVehicle) {
                        battleStats.deaths += 1;
                        battleStats.lastEvent = `KAMU KO!`;
                      } else if (isMonsterAsset(o.meta)) {
                        battleStats.monsterKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      } else if (isGankMotorAsset(o.meta)) {
                        battleStats.gankKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      } else if (isHeroBlast) {
                        battleStats.heroKos += 1;
                        battleStats.lastEvent = `KO ${o.meta.name}!`;
                      }
                    } else if (isHeroBlast && !o.meta.isMainVehicle && clockElapsed - battleLastHitMarkerAt >= 0.09) {
                      battleLastHitMarkerAt = clockElapsed;
                      cur.onHeroHitMarker?.('hit');
                    }
                  }
                } else if (o.meta.isExplosiveBarrel && !detonatedBarrelIds.has(oid)) {
                  // Chain-detonate explosive red barrel when caught in projectile blast!
                  const barrelOrigin = o.rig.root.position.clone();
                  detonatedBarrelIds.add(oid);
                  brokenSet.add(oid);
                  o.rig.root.visible = false;
                  o.shadowDisc.visible = false;
                  realisticVfx.emitExplosionPlume(barrelOrigin);
                  realisticVfx.emitFlame(barrelOrigin, 2.0, 1.25);
                  realisticVfx.emitSparks(barrelOrigin, 24, 1.75);
                  weaponFx.spawnWave(barrelOrigin, BATTLE_BARREL_BLAST_RADIUS * 1.15, 0.65, '#f97316');
                  cameraShake = Math.max(cameraShake, 0.55);
                  cur.audioEngine.playExplosion(0.85, { priority: isHeroBlast, distanceScale: 1 });
                  const nearTargets: Array<{ id: string; x: number; y: number; z: number }> = [];
                  rigMap.forEach((no, nid) => {
                    if (nid === oid || !no.rig.root.visible) return;
                    nearTargets.push({ id: nid, x: no.rig.root.position.x, y: no.rig.root.position.y, z: no.rig.root.position.z });
                  });
                  for (const h of findChainExplosionTargets(barrelOrigin, nearTargets, BATTLE_BARREL_BLAST_RADIUS, oid)) {
                    const nt = rigMap.get(h.id);
                    if (!nt) continue;
                    if (nt.meta.isExplosiveBarrel && !detonatedBarrelIds.has(h.id)) {
                      detonatedBarrelIds.add(h.id);
                      brokenSet.add(h.id);
                      nt.rig.root.visible = false;
                      nt.shadowDisc.visible = false;
                      realisticVfx.emitExplosionPlume(nt.rig.root.position);
                      weaponFx.spawnWave(nt.rig.root.position, BATTLE_BARREL_BLAST_RADIUS, 0.55, '#fb923c');
                    } else if (isBattleCombatant(nt.meta)) {
                      const nbag = battleAgentMap.get(h.id);
                      if (nbag && nbag.respawnAt === null) {
                        const nRes = applyBattleDamage(
                          nbag.hp,
                          false,
                          isHeroBlast ? 1.2 * BATTLE_HERO_DAMAGE_MULT : 0.9,
                          clockElapsed,
                          nt.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                          Boolean(nt.meta.isMainVehicle),
                          nt.meta.isBoss ? BATTLE_BOSS_MAX_HP_SCALE : isMonsterAsset(nt.meta) ? BATTLE_MONSTER_MAX_HP_SCALE : isGankMotorAsset(nt.meta) ? BATTLE_GANK_MAX_HP_SCALE : 1,
                        );
                        nbag.hp = nRes.nextHp;
                        nbag.respawnAt = nRes.respawnAt;
                        if (nRes.justKo) {
                          realisticVfx.emitExplosionPlume(nt.rig.root.position);
                          if (isHeroBlast && !nt.meta.isMainVehicle) {
                            battleLastKoAt = clockElapsed;
                            cur.onHeroHitMarker?.('kill');
                          }
                          if (isMonsterAsset(nt.meta)) battleStats.monsterKos += 1;
                          else if (isGankMotorAsset(nt.meta)) battleStats.gankKos += 1;
                          else if (!nt.meta.isMainVehicle) battleStats.heroKos += 1;
                        }
                      }
                    } else if (nt.meta.interaction === 'vehicle' || nt.meta.interaction === 'aircraft') {
                      applyVehicleFireDamage(h.id, 1.8);
                    }
                  }
                } else if (o.meta.isArenaCover && battleActiveNow && battleCfg?.destructibleCover !== false) {
                  const prevCover = coverStateMap.get(oid) ?? createCoverState(100);
                  const cRes = applyCoverDamage(prevCover, Math.max(16, p.spec.damage * 48));
                  coverStateMap.set(oid, cRes.next);
                  if (cRes.stageChanged) {
                    updateRigColor(o.rig, getCoverColorForStage(cRes.next.stage));
                  }
                  realisticVfx.emitSparks(o.rig.root.position, cRes.justDestroyed ? 22 : 7, cRes.justDestroyed ? 1.5 : 0.85);
                  if (cRes.justDestroyed) {
                    brokenSet.add(oid);
                    o.rig.root.visible = false;
                    o.shadowDisc.visible = false;
                    realisticVfx.emitExplosionPlume(o.rig.root.position);
                    weaponFx.spawnWave(o.rig.root.position, 7.5, 0.45, '#f59e0b');
                    cur.audioEngine.playExplosion(0.55, { priority: false, distanceScale: 0.65 });
                    if (isHeroBlast && battleCfg?.comboEvolution !== false) {
                      heroEvo = registerHeroKillEvolution(heroEvo, 'cover').next;
                    }
                  }
                } else if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
                  const prevStage = fireStateMap.get(oid)?.stage;
                  applyVehicleFireDamage(oid, Math.max(0.08, p.spec.damage * blastDmgMult));
                  const nextStage = fireStateMap.get(oid)?.stage;
                  if (battleActiveNow && prevStage !== 'exploded' && nextStage === 'exploded') {
                    battleStats.carKos += 1;
                    battleStats.lastEvent = `HANCURKAN ${o.meta.name}!`;
                  }
                  const od = dynMap.get(oid);
                  if (od) {
                    const dx = o.rig.root.position.x - impactPos.x;
                    const dz = o.rig.root.position.z - impactPos.z;
                    const len = Math.hypot(dx, dz) || 1;
                    od.position.x += (dx / len) * Math.min(3.5, p.spec.knockback * 0.14);
                    od.position.z += (dz / len) * Math.min(3.5, p.spec.knockback * 0.14);
                    od.speed *= -0.35;
                    o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
                  }
                  if (o.meta.isMainVehicle) cameraShake = Math.max(cameraShake, 0.35);
                } else if (isTreeAsset(o.meta.assetId)) {
                  const dx = o.rig.root.position.x - impactPos.x;
                  const dz = o.rig.root.position.z - impactPos.z;
                  triggerTreeTopple(oid, dx, dz, Math.max(14, p.spec.knockback));
                } else if (o.meta.interaction === 'dynamic') {
                  const dx = o.rig.root.position.x - impactPos.x;
                  const dz = o.rig.root.position.z - impactPos.z;
                  const len = Math.hypot(dx, dz) || 1;
                  const imp = Math.max(14, p.spec.knockback * 1.3);
                  ballVelMap.set(oid, { vx: (dx / len) * imp, vy: 8.5, vz: (dz / len) * imp, yOff: ballVelMap.get(oid)?.yOff ?? 0 });
                  spawnBurst(o.rig.root.position, o.meta.color, 8);
                  cur.audioEngine.playBoing();
                } else if (o.meta.interaction === 'character' || o.meta.interaction === 'animal') {
                  const dx = o.rig.root.position.x - impactPos.x;
                  const dz = o.rig.root.position.z - impactPos.z;
                  const len = Math.hypot(dx, dz) || 1;
                  const kick = Math.max(12, p.spec.knockback);
                  knockbackMap.set(oid, {
                    vx: (dx / len) * kick,
                    vy: 10.2,
                    vz: (dz / len) * kick,
                    yOff: 0,
                    spinX: (Math.random() > 0.5 ? 1 : -1) * 7.8,
                    spinZ: (Math.random() - 0.5) * 6.2,
                    recoverAt: clockElapsed + 2.2,
                    cooldownUntil: clockElapsed + 2.9,
                  });
                  spawnBurst(o.rig.root.position, '#fef08a', 10);
                } else if (
                  o.meta.interaction === 'destructible' ||
                  o.meta.interaction === 'trailer' ||
                  o.meta.assetId === 'domino_block' ||
                  o.meta.assetId === 'hot_air_balloon' ||
                  isSolidObstacle(o.meta)
                ) {
                  const dx = o.rig.root.position.x - impactPos.x;
                  const dz = o.rig.root.position.z - impactPos.z;
                  triggerSmashLaunch(
                    oid,
                    dx,
                    dz,
                    Math.max(12, p.spec.knockback),
                    isHeavyStructure(o.meta.assetId),
                    shouldTriggerEduTts(p.ownerId, primaryVehicleId),
                  );
                }
              }
            });
          }
        }

        // Animate emergency sirens, fire truck water cannon jet, ambulance healing & auto lights on ALL vehicles
        let anyWaterJetActive = false;
        const allVehCandidates: EmergencyCandidate[] = [];
        rigMap.forEach((e, eid) => {
          if (e.meta.interaction === 'vehicle') {
            allVehCandidates.push({
              id: eid,
              position: e.rig.root.position,
              damage: damageMap.get(eid) ?? 0,
              stage: fireStateMap.get(eid)?.stage ?? 'intact',
            });
          }
        });
        const anyCrisis = allVehCandidates.some((c) => c.damage >= 0.28) || (lastCrashSpot !== null && clockElapsed - lastCrashSpot.at < 12);

        rigMap.forEach((entry, vid) => {
          if (entry.meta.interaction !== 'vehicle') return;
          const erole = getEmergencyRole(entry.meta.assetId);
          if (erole) {
            const sir = computeSirenState(clockElapsed, anyCrisis || cur.mode === 'play');
            entry.rig.sirenRedMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = sir.redIntensity;
            });
            entry.rig.sirenBlueMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = sir.blueIntensity;
            });
            const dsEmergency = dynMap.get(vid);
            const isEmergencyMoving = Math.abs(dsEmergency?.speed ?? 0) > 1.2;
            if (
              activeModeProfile.audio.siren &&
              cur.mode === 'play' &&
              !cur.runSettings.paused &&
              !cur.guessSoundPlan &&
              (anyCrisis || isEmergencyMoving)
            ) {
              cur.audioEngine.tickMovingSiren(erole, clockElapsed, anyCrisis);
            }
          }

          // Auto hazard blinkers & brake/reverse lamps for non-player vehicles
          if (!(cur.mode === 'play' && vid === activeControlId)) {
            const ds = dynMap.get(vid);
            const autoL = computeAutoVehicleLights({
              speed: ds?.speed ?? 0,
              throttle: 0,
              brake: (ds?.speed ?? 0) < 0.2 && (damageMap.get(vid) ?? 0) >= 0.28,
              damage: damageMap.get(vid) ?? 0,
              clockSec: clockElapsed,
            });
            entry.rig.taillightMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.brakeIntensity;
            });
            entry.rig.reverseLightMeshes?.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.reverseIntensity;
            });
            entry.rig.leftSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardLeftOn ? 2.4 : 0;
            });
            entry.rig.rightSignalMeshes.forEach((m) => {
              (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardRightOn ? 2.4 : 0;
            });
          }

          // Fire Truck pressurized water cannon spray extinguishes nearby burning vehicles!
          if (erole === 'fire_truck' && !anyWaterJetActive) {
            const target = findNearestBurningTarget(entry.rig.root.position, allVehCandidates, vid);
            if (target) {
              const dist = Math.hypot(
                target.position.x - entry.rig.root.position.x,
                target.position.z - entry.rig.root.position.z,
              );
              if (dist < 24) {
                anyWaterJetActive = true;
                const yaw = entry.rig.root.rotation.y;
                const sc = entry.meta.scale;
                const nozX = entry.rig.root.position.x - Math.sin(yaw) * (0.4 * sc);
                const nozY = entry.rig.root.position.y + 3.05 * sc;
                const nozZ = entry.rig.root.position.z - Math.cos(yaw) * (0.4 * sc);
                const tx = target.position.x;
                const ty = target.position.y + 1.15;
                const tz = target.position.z;
                realisticVfx.updateWaterJet(
                  new THREE.Vector3(nozX, nozY, nozZ),
                  new THREE.Vector3(tx, ty, tz),
                  clockElapsed,
                );
                if (clockElapsed - waterSprayTickAt > 0.12) {
                  waterSprayTickAt = clockElapsed;
                  realisticVfx.emitMist(new THREE.Vector3(tx, ty + 0.45, tz), '#e0f2fe', 4, 1.3);
                  realisticVfx.emitSmoke(new THREE.Vector3(tx, ty + 0.95, tz), '#e2e8f0', 2, 1.15, 0.48);
                  if (Math.random() < 0.45) cur.audioEngine.playWaterSpray();
                }
                const prevDmg = damageMap.get(target.id) ?? 0;
                const { nextDamage, extinguished } = stepFireExtinguish(prevDmg, dt, 0.36);
                damageMap.set(target.id, nextDamage);
                const tfs = fireStateMap.get(target.id);
                if (tfs) {
                  tfs.damage = nextDamage;
                  if (nextDamage < 0.28) tfs.stage = 'intact';
                  else if (nextDamage < 0.56) tfs.stage = 'smoking';
                }
                if (extinguished) {
                  fireStateMap.delete(target.id);
                  damageMap.delete(target.id);
                  const te = rigMap.get(target.id);
                  if (te) {
                    te.rig.bodyGroup.scale.set(1, 1, 1);
                    te.rig.bodyGroup.rotation.set(0, 0, 0);
                    updateRigColor(te.rig, te.meta.color);
                    realisticVfx.emitSmoke(te.rig.root.position, '#f1f5f9', 8, 1.5, 0.62);
                    cur.onPlaygroundEvent?.('water', `API DIPADAMKAN!`, '#38bdf8');
                  }
                }
              }
            }
          }

          // Ambulance rescues & heals nearby damaged vehicles!
          if (erole === 'ambulance') {
            const injured = findNearestDamagedTarget(entry.rig.root.position, allVehCandidates, vid);
            if (injured) {
              const dist = Math.hypot(
                injured.position.x - entry.rig.root.position.x,
                injured.position.z - entry.rig.root.position.z,
              );
              if (dist < 10.5 && injured.stage !== 'burning' && injured.stage !== 'exploded') {
                const { nextDamage, extinguished } = stepFireExtinguish(damageMap.get(injured.id) ?? 0, dt, 0.55);
                damageMap.set(injured.id, nextDamage);
                if (extinguished) {
                  fireStateMap.delete(injured.id);
                  damageMap.delete(injured.id);
                  const te = rigMap.get(injured.id);
                  if (te) {
                    te.rig.bodyGroup.scale.set(1, 1, 1);
                    te.rig.bodyGroup.rotation.set(0, 0, 0);
                    updateRigColor(te.rig, te.meta.color);
                    realisticVfx.emitMist(te.rig.root.position, '#6ee7b7', 8, 1.2);
                    cur.onPlaygroundEvent?.('heal', `${te.meta.name} PULIH!`, '#34d399');
                  }
                }
              }
            }
          }
        });
        if (clockElapsed < manualWaterJetUntil) {
          anyWaterJetActive = true;
          realisticVfx.updateWaterJet(manualWaterJetOrigin, manualWaterJetTarget, clockElapsed);
          if (Math.random() < 0.65) {
            realisticVfx.emitFlame(manualWaterJetOrigin, 0.52, 0.32, '#ff6a00');
            realisticVfx.emitSparks(manualWaterJetOrigin, 2, 0.72, '#fb923c');
          }
        }

        // Realistic Mud Puddle dirt accumulation + Automatic 3-stage Car Wash (soap -> rinse -> clean & extinguish)
        activeWashBayIds.clear();
        activePaintTunnelIds.clear();
        const mudPuddles: { id: string; entry: { rig: ModelRig; meta: SceneObject } }[] = [];
        const washBays: { id: string; entry: { rig: ModelRig; meta: SceneObject } }[] = [];
        const paintTunnels: { id: string; spec: PaintTunnelSpec; entry: { rig: ModelRig; meta: SceneObject } }[] = [];
        rigMap.forEach((e, oid) => {
          if (!e.rig.root.visible || brokenSet.has(oid)) return;
          if (e.meta.assetId === 'mud_puddle') mudPuddles.push({ id: oid, entry: e });
          else if (e.meta.assetId === 'foam_car_wash') washBays.push({ id: oid, entry: e });
          else if (e.meta.assetId === 'color_tunnel') {
            const spec = parsePaintTunnelSpec(e.meta.decalText);
            if (spec) paintTunnels.push({ id: oid, spec, entry: e });
          }
        });

        // 4-phase Paint Wash Booth cycle: driving -> washing (pause & spin rollers & repaint) -> exiting -> showcase (hero zoom & TTS) -> cruise wide map
        activeBoothCameraInfo = null;
        if (paintTunnels.length > 0) {
          const ctCfg = cur.colorTunnelSettings;
          const sprayIntensity = Math.max(0.5, Math.min(2.0, ctCfg?.sprayIntensity ?? 1.35));
          const washDurationSec = Math.max(1.2, Math.min(4.5, ctCfg?.washDurationSec ?? 2.3));
          const zoomDurationSec = Math.max(1.5, Math.min(4.5, ctCfg?.zoomDurationSec ?? 2.6));
          const activeLang = ctCfg?.voiceLang ?? (cur.globalLang === 'id' ? 'id' : 'en');
          const phraseStyle = ctCfg?.phraseStyle ?? 'color';
          const preferTts = Boolean(ctCfg?.preferTts);
          const isSingleBooth = paintTunnels.length === 1;

          rigMap.forEach((actor, aid) => {
            if (
              !actor.rig.root.visible ||
              brokenSet.has(aid) ||
              (actor.meta.interaction !== 'vehicle' && actor.meta.interaction !== 'aircraft' && actor.meta.interaction !== 'character')
            ) {
              return;
            }
            const ap = actor.rig.root.position;
            const isPrimaryOrEdu = Boolean(
              actor.meta.isMainVehicle || (cur.spelling?.tourActorId && aid === cur.spelling.tourActorId),
            );

            for (const pt of paintTunnels) {
              const tp = pt.entry.rig.root.position;
              const sc = pt.entry.meta.scale || 1;
              const stateKey = `${aid}:${pt.id}`;
              const pass = computeTunnelSprayProgress(
                ap.x,
                ap.z,
                tp.x,
                tp.z,
                pt.entry.meta.rotationY ?? 0,
                4.3 * sc,
                5.3 * sc,
              );
              let st = paintTunnelStateMap.get(stateKey);
              const lastExitAt = boothCooldownMap.get(stateKey) ?? -100;

              if (!st || st.phase === 'driving') {
                // Trigger wash pause once the vehicle reaches the heart of the booth
                const centeredInBooth = Math.abs(pass.localZ) < 1.95 * sc && Math.abs(pass.localX) < 3.6 * sc;
                if (centeredInBooth && clockElapsed - lastExitAt > 2.2) {
                  const palette = ctCfg ? resolveActiveColorList(ctCfg) : [];
                  const curIdx = Math.max(0, palette.findIndex((c) => c.hex.toLowerCase() === pt.spec.hex.toLowerCase()));
                  st = {
                    phase: 'washing',
                    phaseStartedAt: clockElapsed,
                    painted: false,
                    colorIndex: curIdx,
                    activeSpec: pt.spec,
                    lastSprayAt: -10,
                    lastExitAt,
                    travelDir: pass.localZ >= 0 ? -1 : 1,
                  };
                  paintTunnelStateMap.set(stateKey, st);
                  if (isPrimaryOrEdu) {
                    cur.audioEngine.playPaintSpraySound(sprayIntensity);
                  }
                }
                if (!st || st.phase === 'driving') continue;
              }

              if (st.phase === 'washing') {
                activePaintTunnelIds.add(pt.id);
                if (isPrimaryOrEdu) {
                  activeBoothCameraInfo = {
                    actorId: aid,
                    phase: 'washing',
                    boothPos: tp.clone(),
                    boothRotY: pt.entry.meta.rotationY ?? 0,
                    boothScale: sc,
                  };
                }
                const elapsed = clockElapsed - st.phaseStartedAt;
                if (clockElapsed - st.lastSprayAt > Math.max(0.055, 0.11 / sprayIntensity)) {
                  st.lastSprayAt = clockElapsed;
                  const sprayOrigin = new THREE.Vector3(ap.x, ap.y + 1.55 * actor.meta.scale, ap.z);
                  spawnBurst(sprayOrigin, st.activeSpec.hex, Math.max(4, Math.round(7 * sprayIntensity)));
                  realisticVfx.emitMist(sprayOrigin, st.activeSpec.hex, Math.max(2, Math.round(4 * sprayIntensity)), 1.2 * sc);
                  if (isPrimaryOrEdu && elapsed > 0.7 && Math.floor(elapsed / 0.85) !== Math.floor((elapsed - dt) / 0.85)) {
                    cur.audioEngine.playPaintSpraySound(sprayIntensity * 0.85);
                  }
                }
                if (!st.painted && elapsed >= washDurationSec * 0.45) {
                  st.painted = true;
                  actor.meta.color = st.activeSpec.hex;
                  updateRigColor(actor.rig, st.activeSpec.hex);
                  squashMap.set(aid, 0.56);
                  spawnBurst(
                    new THREE.Vector3(ap.x, ap.y + 1.3 * actor.meta.scale, ap.z),
                    st.activeSpec.hex,
                    Math.max(12, Math.round(16 * sprayIntensity)),
                  );
                }
                if (elapsed >= washDurationSec) {
                  if (!st.painted) {
                    st.painted = true;
                    actor.meta.color = st.activeSpec.hex;
                    updateRigColor(actor.rig, st.activeSpec.hex);
                  }
                  st.phase = 'exiting';
                  st.phaseStartedAt = clockElapsed;
                }
              } else if (st.phase === 'exiting') {
                activePaintTunnelIds.add(pt.id);
                const clearPastExit = !pass.inside && Math.abs(pass.localZ) >= 6.8 * sc;
                if (clearPastExit) {
                  // Freshly painted vehicle is completely in open air past the exit arch! Celebrate, zoom in & speak TTS!
                  spawnBurst(
                    new THREE.Vector3(ap.x, ap.y + 1.6 * actor.meta.scale, ap.z),
                    st.activeSpec.hex,
                    Math.max(16, Math.round(20 * sprayIntensity)),
                  );
                  if (isPrimaryOrEdu) {
                    const phrase = buildColorExitPhrase(
                      st.activeSpec,
                      activeLang,
                      phraseStyle,
                      actor.meta.name,
                      actor.meta.name,
                    );
                    cur.audioEngine.playPaintColorVoice(st.activeSpec, {
                      lang: activeLang,
                      phraseStyle,
                      assetId: actor.meta.assetId,
                      fallbackPhrase: phrase,
                      preferTts,
                    });
                    cur.onPaintTunnelExit?.(aid, st.activeSpec, phrase);
                  }
                  st.phase = 'showcase';
                  st.phaseStartedAt = clockElapsed;
                }
              } else if (st.phase === 'showcase') {
                if (isPrimaryOrEdu) {
                  activeBoothCameraInfo = {
                    actorId: aid,
                    phase: 'showcase',
                    boothPos: tp.clone(),
                    boothRotY: pt.entry.meta.rotationY ?? 0,
                    boothScale: sc,
                  };
                }
                if (clockElapsed - st.phaseStartedAt >= zoomDurationSec) {
                  // Single-booth mode instantly swaps the booth color for the next lap!
                  if (isSingleBooth && ctCfg) {
                    const palette = resolveActiveColorList(ctCfg);
                    const { color: nextOpt, nextIndex } = pickNextBoothColor(
                      palette,
                      st.colorIndex,
                      st.activeSpec.hex,
                      ctCfg.order,
                    );
                    const nextSpec: PaintTunnelSpec = {
                      id: nextOpt.id,
                      hex: nextOpt.hex,
                      nameEn: nextOpt.nameEn,
                      nameId: nextOpt.nameId,
                    };
                    const signLabel = activeLang === 'id' ? nextSpec.nameId : nextSpec.nameEn;
                    updatePaintBoothColor(pt.entry.rig, nextSpec, signLabel);
                    pt.entry.meta.color = nextSpec.hex;
                    pt.entry.meta.decalText = formatPaintTunnelDecal(nextSpec);
                    st.colorIndex = nextIndex;
                  }
                  boothCooldownMap.set(stateKey, clockElapsed);
                  paintTunnelStateMap.delete(stateKey);
                }
              }
            }
          });
        }

        if (mudPuddles.length > 0 || washBays.length > 0 || carWashStateMap.size > 0) {
          let emittedMudThisFrame = false;
          const shouldEmitWashFx = clockElapsed - lastWashFxAt > 0.085;
          let emittedWashFx = false;

          rigMap.forEach((entry, vid) => {
            if (entry.meta.interaction !== 'vehicle' || !entry.rig.root.visible || brokenSet.has(vid)) return;
            const vPos = entry.rig.root.position;
            const vYaw = entry.rig.root.rotation.y;
            const vScale = entry.meta.scale;
            const speedAbs = Math.abs(dynMap.get(vid)?.speed ?? 0);

            // 1) Mud Puddle check (oriented local rectangle matching puddle graphic)
            let onMud = false;
            for (const mp of mudPuddles) {
              const ms = mp.entry.meta.scale;
              const dx = vPos.x - mp.entry.rig.root.position.x;
              const dz = vPos.z - mp.entry.rig.root.position.z;
              const yaw = mp.entry.rig.root.rotation.y;
              const c = Math.cos(-yaw);
              const sn = Math.sin(-yaw);
              const lx = dx * c - dz * sn;
              const lz = dx * sn + dz * c;
              if (Math.abs(lx) < 5.1 * ms && Math.abs(lz) < 7.8 * ms && Math.abs(vPos.y - mp.entry.rig.root.position.y) < 3.2) {
                onMud = true;
                break;
              }
            }

            let curDirt = vehicleDirtMap.get(vid) ?? 0;
            if (onMud) {
              const nextDirt = stepVehicleDirt(curDirt, true, speedAbs, dt);
              curDirt = nextDirt;
              vehicleDirtMap.set(vid, nextDirt);
              const prevPainted = lastPaintedDirtMap.get(vid) ?? 0;
              if (Math.abs(nextDirt - prevPainted) > 0.03 || (nextDirt >= 0.98 && prevPainted < 0.98)) {
                lastPaintedDirtMap.set(vid, nextDirt);
                updateRigColor(entry.rig, applyDirtToColorHex(entry.meta.color, nextDirt));
              }
              if (speedAbs > 1.0 && !emittedMudThisFrame && clockElapsed - lastMudSplashAt > 0.085) {
                emittedMudThisFrame = true;
                lastMudSplashAt = clockElapsed;
                const rearOff = entry.meta.halfExtents.z * 0.65 * vScale;
                const sideOff = entry.meta.halfExtents.x * 0.72 * vScale;
                const backX = vPos.x + Math.sin(vYaw) * rearOff;
                const backZ = vPos.z + Math.cos(vYaw) * rearOff;
                const perpX = Math.cos(vYaw) * sideOff;
                const perpZ = -Math.sin(vYaw) * sideOff;
                realisticVfx.emitMist(new THREE.Vector3(backX - perpX, vPos.y + 0.35, backZ - perpZ), '#5c4028', 2, 0.85);
                realisticVfx.emitMist(new THREE.Vector3(backX + perpX, vPos.y + 0.35, backZ + perpZ), '#3b2816', 2, 0.75);
                if (speedAbs > 4.0 && clockElapsed - lastWashSoundAt > 0.42) {
                  lastWashSoundAt = clockElapsed;
                  cur.audioEngine.playWaterSpray();
                }
              }
            }

            // 2) Automatic Car Wash 3-stage cycle: soap -> pressurized water rinse -> clean + extinguish fire/smoke
            let hitWash: { id: string; entry: { rig: ModelRig; meta: SceneObject } } | null = null;
            for (const wb of washBays) {
              const ws = wb.entry.meta.scale;
              const d = Math.hypot(vPos.x - wb.entry.rig.root.position.x, vPos.z - wb.entry.rig.root.position.z);
              if (d < 5.3 * ws && Math.abs(vPos.y - wb.entry.rig.root.position.y) < 4.5) {
                hitWash = wb;
                break;
              }
            }

            const prevWash = carWashStateMap.get(vid);
            const activeWashId = hitWash?.id ?? prevWash?.washId ?? null;
            const prevDamage = damageMap.get(vid) ?? 0;
            const fireInfo = fireStateMap.get(vid);
            const isBurningOrSmoking = Boolean(fireInfo && fireInfo.stage !== 'intact') || prevDamage >= 0.28;

            if (!hitWash && (!prevWash || prevWash.phase === 'idle')) {
              return;
            }

            const res = stepCarWashCycle({
              prev: prevWash,
              insideWash: Boolean(hitWash),
              washId: activeWashId,
              currentDirt: curDirt,
              currentDamage: prevDamage,
              isBurningOrSmoking,
              clockSec: clockElapsed,
              dt,
            });
            carWashStateMap.set(vid, res.next);
            vehicleDirtMap.set(vid, res.nextDirt);

            if (activeWashId && res.next.phase !== 'idle') {
              activeWashBayIds.add(activeWashId);
            }

            // Extinguish flames / cool smoke immediately when entering soap mist or water rinse
            if (res.extinguishFire) {
              if (fireInfo) {
                if (res.nextDamage < 0.28) {
                  fireStateMap.delete(vid);
                } else {
                  fireInfo.damage = res.nextDamage;
                  fireInfo.stage = 'smoking';
                }
              }
              if (res.nextDamage <= 0.01) {
                damageMap.delete(vid);
              } else {
                damageMap.set(vid, res.nextDamage);
              }
            }

            // Repaint vehicle smoothly toward original glossy color as mud drains away
            const prevPainted = lastPaintedDirtMap.get(vid) ?? 0;
            if (res.justFinishedClean || Math.abs(res.nextDirt - prevPainted) > 0.025) {
              lastPaintedDirtMap.set(vid, res.nextDirt);
              updateRigColor(entry.rig, applyDirtToColorHex(entry.meta.color, res.nextDirt));
            }

            const bayEntry = hitWash?.entry ?? (activeWashId ? rigMap.get(activeWashId) : undefined);
            if (res.justStartedSoap) {
              squashMap.set(vid, 0.35);
              cur.audioEngine.playFoamWashBubbles();
            }

            if (shouldEmitWashFx && (res.emitFoam || res.emitWaterSpray)) {
              emittedWashFx = true;
              const carTop = new THREE.Vector3(vPos.x, vPos.y + 1.8 * vScale, vPos.z);

              if (res.emitFoam) {
                // Dense billowing white-cyan lather foam clouds coating roof & sides
                realisticVfx.emitSmoke(carTop, '#f8fafc', 3, 1.15, 0.72);
                realisticVfx.emitMist(new THREE.Vector3(vPos.x, vPos.y + 1.1 * vScale, vPos.z), '#e0f2fe', 3, 1.15);
              }

              if (res.emitWaterSpray && bayEntry) {
                const bw = bayEntry.rig.root.position;
                const byaw = bayEntry.rig.root.rotation.y;
                const bs = bayEntry.meta.scale;
                const rx = Math.cos(byaw) * 3.65 * bs;
                const rz = -Math.sin(byaw) * 3.65 * bs;
                const leftNoz = new THREE.Vector3(bw.x - rx, bw.y + 2.4 * bs, bw.z - rz);
                const rightNoz = new THREE.Vector3(bw.x + rx, bw.y + 2.4 * bs, bw.z + rz);

                // Inward pressurized spray mist from BOTH side nozzle arches + overhead bar
                realisticVfx.emitMist(
                  leftNoz.clone().lerp(carTop, 0.52),
                  '#e0f2fe',
                  3,
                  1.25,
                );
                realisticVfx.emitMist(
                  rightNoz.clone().lerp(carTop, 0.52),
                  '#e0f2fe',
                  3,
                  1.25,
                );
                realisticVfx.emitMist(carTop, '#bae6fd', 2, 1.2);

                // Thick rising white steam when rinsing a smoking or burning car!
                if (res.next.hadFireOrSmoke || isBurningOrSmoking) {
                  realisticVfx.emitSmoke(carTop, '#e2e8f0', 3, 1.35, 0.58);
                }

                // Drive the crisp continuous pressurized water jet mesh from the left arch onto the car
                if (!anyWaterJetActive) {
                  anyWaterJetActive = true;
                  realisticVfx.updateWaterJet(leftNoz, carTop, clockElapsed);
                }

                if (clockElapsed - lastWashSoundAt > 0.22) {
                  lastWashSoundAt = clockElapsed;
                  cur.audioEngine.playWaterSpray();
                }
              }
            }

            if (res.justFinishedClean) {
              fireStateMap.delete(vid);
              damageMap.delete(vid);
              vehicleDirtMap.delete(vid);
              lastPaintedDirtMap.set(vid, 0);
              entry.rig.bodyGroup.scale.set(1, 1, 1);
              entry.rig.bodyGroup.rotation.set(0, 0, 0);
              updateRigColor(entry.rig, entry.meta.color);
              realisticVfx.emitMist(new THREE.Vector3(vPos.x, vPos.y + 1.6, vPos.z), '#bae6fd', 8, 1.3);
              if (res.justExtinguished) {
                realisticVfx.emitSmoke(new THREE.Vector3(vPos.x, vPos.y + 1.8, vPos.z), '#f8fafc', 8, 1.45, 0.6);
                cur.onPlaygroundEvent?.('BERSIH', 'API PADAM & BERSIH!', '#38bdf8');
              } else {
                cur.onPlaygroundEvent?.('BERSIH', 'MOBIL BERSIH!', '#38bdf8');
              }
            }
          });

          if (emittedWashFx) lastWashFxAt = clockElapsed;
        }

        if (!anyWaterJetActive) realisticVfx.hideWaterJet();

        damageMap.forEach((dmg, vid) => {
          const entry = rigMap.get(vid);
          if (!entry || entry.meta.interaction !== 'vehicle') return;
          const dent = computeVehicleDent(dmg);
          entry.rig.bodyGroup.scale.set(dent.scaleX, dent.scaleY, dent.scaleZ);
          const isPlayerVeh = cur.mode === 'play' && entry.meta.id === activeControlId;
          const basePitch = isPlayerVeh ? activeBasePitch : 0;
          const baseRoll = isPlayerVeh ? activeBaseRoll : 0;
          entry.rig.bodyGroup.rotation.set(
            basePitch + dent.pitchOffset,
            0,
            baseRoll + dent.rollOffset,
          );
          if (dmg >= 0.28 && clockElapsed - lastSmokeAt > 0.18) {
            lastSmokeAt = clockElapsed;
            realisticVfx.emitSmoke(
              new THREE.Vector3(
                entry.rig.root.position.x,
                entry.rig.root.position.y + 1.4,
                entry.rig.root.position.z,
              ),
              dmg >= 0.56 ? '#2d323a' : '#858f9e',
              2,
              dmg >= 0.56 ? 1.1 : 0.88,
              dmg >= 0.56 ? 0.58 : 0.44,
            );
          }
        });

        // Subtle impact camera shake
        if (cameraShake > 0.01) {
          camera.position.x += (Math.random() - 0.5) * cameraShake;
          camera.position.y += (Math.random() - 0.5) * cameraShake * 0.65;
          cameraShake *= Math.max(0, 1 - dt * 9.0);
        } else {
          cameraShake = 0;
        }

        // Update Multi-Layer Ghost Replays
        if (cur.recordedLayers.length > 0 && cur.mode === 'play') {
          layerReplayElapsed += dt;
          const keepGhosts = new Set(cur.recordedLayers.map((l) => l.id));
          ghostRigs.forEach((g, gid) => {
            if (!keepGhosts.has(gid)) {
              ghostsGroup.remove(g.root);
              ghostRigs.delete(gid);
            }
          });
          for (const layer of cur.recordedLayers) {
            let g = ghostRigs.get(layer.id);
            if (!g) {
              const dummyMeta: SceneObject = {
                id: layer.id,
                name: layer.name,
                assetId: layer.assetId,
                category: 'kendaraan',
                interaction: 'vehicle',
                position: { x: 0, y: 0, z: 0 },
                rotationY: 0,
                scale: 1,
                color: layer.color,
                visible: true,
                waypoints: [],
                halfExtents: { x: 1, y: 1, z: 2 },
                mass: 1000,
                maxSpeed: 20,
              };
              g = buildSceneObjectRig(dummyMeta);
              g.root.traverse((c) => {
                if ((c as THREE.Mesh).isMesh) {
                  const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
                  if (m && 'transparent' in m) {
                    const cloned = m.clone();
                    cloned.transparent = true;
                    cloned.opacity = 0.58;
                    (c as THREE.Mesh).material = cloned;
                  }
                }
              });
              ghostsGroup.add(g.root);
              ghostRigs.set(layer.id, g);
            }
            const sample = sampleRecordedLayer(layer.frames, layerReplayElapsed, true);
            if (sample) {
              g.root.position.set(sample.x, sample.y, sample.z);
              g.root.rotation.y = sample.rotY;
              g.bodyGroup.rotation.set(sample.pitch, 0, sample.roll);
              g.wheels.forEach((w) => { w.rotation.x -= (sample.speed * dt) / 0.48; });
            }
          }
        } else if (ghostRigs.size > 0) {
          ghostRigs.forEach((g) => ghostsGroup.remove(g.root));
          ghostRigs.clear();
          layerReplayElapsed = 0;
        }

        // Update particles
        for (const p of particles) {
          if (!p.mesh.visible) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.mesh.visible = false;
            continue;
          }
          p.vel.y -= 18 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += 5 * dt;
          p.mesh.rotation.y += 4 * dt;
          const s = 1 - p.life / p.maxLife;
          p.mesh.scale.setScalar(Math.max(0.05, s));
        }

        // Update #14 floating soap bubbles
        for (const b of bubbles) {
          if (!b.mesh.visible) continue;
          b.life += dt;
          if (b.life >= b.maxLife) {
            b.mesh.visible = false;
            continue;
          }
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.x += (b.driftX + Math.sin(clockElapsed * 2.2 + b.phase) * 0.6) * dt;
          b.mesh.position.z += (b.driftZ + Math.cos(clockElapsed * 1.9 + b.phase) * 0.6) * dt;
          const fade = b.life > b.maxLife - 0.5 ? (b.maxLife - b.life) / 0.5 : 1;
          (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.55 * fade);
        }

        // Update #14 Sky Rainbow Arch fade in/out
        if (partyRainbowTimer > 0) {
          partyRainbowTimer = Math.max(0, partyRainbowTimer - dt);
          const alpha =
            partyRainbowTimer > 7.5
              ? (8.5 - partyRainbowTimer) * 0.68
              : partyRainbowTimer < 2.0
                ? (partyRainbowTimer / 2.0) * 0.68
                : 0.68;
          for (const rm of rainbowMats) {
            rm.opacity = alpha;
          }
          if (partyRainbowTimer <= 0) {
            rainbowGroup.visible = false;
          }
        }

        // Update #13 "Find It!" Quiz 3D Spotlight Beacon
        if (cur.quizTargetId) {
          const targetEntry = rigMap.get(cur.quizTargetId);
          if (targetEntry && targetEntry.rig.root.visible) {
            quizBeaconGroup.visible = true;
            const tp = targetEntry.rig.root.position;
            quizBeaconGroup.position.set(tp.x, tp.y, tp.z);
            const pulse = 1 + Math.sin(clockElapsed * 5.2) * 0.14;
            quizRing.scale.set(pulse, pulse, 1);
            quizDiamond.rotation.y += 2.2 * dt;
            quizDiamond.position.y = 6.6 + Math.sin(clockElapsed * 3.8) * 0.6;
          } else {
            quizBeaconGroup.visible = false;
          }
        } else {
          quizBeaconGroup.visible = false;
        }

        // #22 Expressive Cartoon Eyes (blinking + subtle gaze) & spring Squash & Stretch
        rigMap.forEach((entry, vid) => {
          if (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'aircraft') return;
          if (cur.cartoonEyes) {
            const er = attachCartoonEyes(entry);
            er.group.visible = true;
            er.blinkTimer += dt;
            let eyeScaleY = 1.18;
            if (er.blinkTimer >= er.nextBlink) {
              const p = er.blinkTimer - er.nextBlink;
              if (p < 0.14) {
                eyeScaleY = 0.12;
              } else {
                er.blinkTimer = 0;
                er.nextBlink = 2.0 + Math.random() * 2.6;
              }
            }
            er.group.children.forEach((ch) => {
              ch.scale.y = eyeScaleY;
            });
            const gazeX = Math.sin(clockElapsed * 1.4 + vid.length) * 0.08;
            er.leftPupil.position.x = gazeX;
            er.rightPupil.position.x = gazeX;
          } else {
            const er = eyeRigMap.get(vid);
            if (er) er.group.visible = false;
          }

          // Squash & Stretch impulse decay (compatible with dent scale!)
          const sq = squashMap.get(vid) ?? 0;
          if (sq > 0) {
            const nextSq = Math.max(0, sq - dt);
            if (nextSq <= 0) {
              squashMap.delete(vid);
            } else {
              squashMap.set(vid, nextSq);
            }
            const bounce = nextSq > 0 ? Math.sin((1 - nextSq / 0.6) * Math.PI * 3) * (nextSq / 0.6) * 0.14 : 0;
            const dmg = damageMap.get(vid) ?? 0;
            const dent = computeVehicleDent(dmg);
            entry.rig.bodyGroup.scale.set(
              dent.scaleX * (1 + bounce),
              dent.scaleY * (1 - bounce * 0.9),
              dent.scaleZ * (1 + bounce * 0.5),
            );
          } else if (cur.hornPressed && vid === activeControlId && Math.random() < 0.25) {
            squashMap.set(vid, 0.42);
          }
        });

        // #24 Counting Physics Drop (1 → 20 transparent acrylic tower)
        const wantCount = activeModeProfile.id === 'edu_counting_drop';
        if (wantCount !== countingState.active) {
          countingState = createCountingDropState(wantCount);
          countingBalls.forEach((b) => {
            b.active = false;
            b.mesh.visible = false;
          });
        }
        countingTowerGroup.visible = wantCount && !(studioPropSmash.get('counting_tower')?.hidden);
        if (wantCount && !studioPropSmash.has('counting_tower')) {
          const gyT = sampleWorldGround(cur.terrain, objs, 10, 6);
          countingTowerGroup.position.set(10, gyT, 6);
          countingTowerGroup.rotation.set(0, 0, 0);
          const stepRes = stepCountingDrop(countingState, dt);
          countingState = stepRes.next;
          if (stepRes.spawnedNumber) {
            const b = countingBalls[stepRes.spawnedNumber - 1];
            if (b) {
              b.active = true;
              b.y = 13.8;
              b.vy = -1.5;
              b.mesh.position.set(b.tx, b.y, b.tz);
              b.mesh.visible = true;
            }
            const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
            const word = getGlobalNumberWord(stepRes.spawnedNumber, activeLang);
            cur.audioEngine.playCountPopChime(stepRes.spawnedNumber);
            cur.audioEngine.playNumberVoice(stepRes.spawnedNumber, activeLang, { skipChime: true });
            cur.onCountingTick?.(stepRes.spawnedNumber, word);
          }
          if (stepRes.burstNow) {
            triggerPartyEffects(new THREE.Vector3(10, gyT + 4, 6), true);
            cur.audioEngine.playQuizSuccessFanfare();
          }
          if (stepRes.resetNow) {
            countingBalls.forEach((b) => {
              b.active = false;
              b.mesh.visible = false;
            });
          }
          for (const b of countingBalls) {
            if (!b.active) continue;
            if (b.y > b.targetY || Math.abs(b.vy) > 0.2) {
              b.vy -= 22 * dt;
              b.y += b.vy * dt;
              if (b.y < b.targetY) {
                b.y = b.targetY;
                b.vy = -b.vy * 0.42;
                if (Math.abs(b.vy) < 0.8) b.vy = 0;
              }
              b.mesh.position.set(b.tx, b.y, b.tz);
            }
            b.mesh.rotation.y += 0.9 * dt;
          }
        }

        // #26 Mini-Story 3 Babak Otomatis (Rescue Mode)
        const wantRescue = activeModeProfile.id === 'edu_rescue';
        rescueGroup.visible = wantRescue;
        if (wantRescue) {
          rescueElapsed += dt;
          const rf = computeRescueStoryFrame(rescueElapsed, { x: 0, z: -2 });
          const sGy = sampleWorldGround(cur.terrain, objs, rf.strandedPos.x, rf.strandedPos.z);
          const rGy = sampleWorldGround(cur.terrain, objs, rf.rescuerPos.x, rf.rescuerPos.z);
          strandedRig.root.position.set(rf.strandedPos.x, sGy, rf.strandedPos.z);
          strandedRig.root.rotation.y = Math.PI / 2;
          rescuerRig.root.position.set(rf.rescuerPos.x, rGy, rf.rescuerPos.z);
          rescuerRig.root.rotation.y = rf.rescuerYaw;
          rescuerRig.wheels.forEach((w) => {
            w.rotation.x += (rf.actIndex > 0 ? 4.2 : 0) * dt;
          });
          (rescueBeacon.material as THREE.MeshBasicMaterial).color.set(
            Math.floor(clockElapsed * 6) % 2 === 0 ? '#ef4444' : '#38bdf8',
          );
          if (rf.cableActive) {
            winchLine.visible = true;
            const posAttr = winchLine.geometry.getAttribute('position') as THREE.BufferAttribute;
            posAttr.setXYZ(0, rf.strandedPos.x, sGy + 1.1, rf.strandedPos.z);
            posAttr.setXYZ(1, rf.rescuerPos.x, rGy + 1.1, rf.rescuerPos.z);
            posAttr.needsUpdate = true;
          } else {
            winchLine.visible = false;
          }
          if (rf.actIndex !== lastRescueAct) {
            lastRescueAct = rf.actIndex;
            const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
            const line = GLOBAL_LANGUAGES[activeLang].rescueActs[rf.actIndex];
            cur.audioEngine.playRescueActVoice(rf.actIndex, line, activeLang);
            cur.onRescueActChange?.(rf.actIndex, line);
            if (rf.actIndex === 2) {
              triggerPartyEffects(new THREE.Vector3(rf.strandedPos.x, sGy + 2, rf.strandedPos.z), true);
            }
          }
        } else if (lastRescueAct !== -1) {
          lastRescueAct = -1;
          rescueElapsed = 0;
        }

        // Tebak Suara! (Drive -> Pass Sponsor Reklame -> Stop in Garage -> Guess Name -> Roll Out)
        const gsPlan = activeModeProfile.id === 'edu_guess_sound' ? (cur.guessSoundPlan ?? null) : null;
        const gsSeq = cur.guessSoundRunSeq ?? 0;
        if (gsPlan && cur.mode === 'play') {
          const sampleGroundGs = (x: number, z: number) => sampleTerrainHeight(cur.terrain, x, z);
          if (gsSeq !== guessSoundBoundSeq) {
            guessSoundBoundSeq = gsSeq;
            guessSoundCountdownVal = 0;
            guessSoundStage.root.visible = true;
            guessSoundStage.root.position.set(0, 0, 0);
            const initM = createAutoEduMachine({
              format: cur.guessSoundFormat ?? 'short_9_16',
              roundCount: gsPlan.rounds.length,
              activeModes: ['guess_sound'],
            });
            guessSoundMachine = startAutoEduMachine(initM).state;
            guessSoundStage.populateEpisode(gsPlan, sampleGroundGs);
            // Force reklame/billboard rebuild right onto this episode's randomized approach lanes!
            syncAdBillboards(true);
            cur.onGuessSoundHud?.(null);
          }

          if (guessSoundMachine) {
            const stepped = stepAutoEduMachine(
              { ...guessSoundMachine, paused: Boolean(cur.runSettings.paused) },
              dt,
            );
            guessSoundMachine = stepped.state;
            const activeRound =
              gsPlan.rounds[Math.min(guessSoundMachine.roundIndex, gsPlan.rounds.length - 1)];

            for (const ev of stepped.events) {
              if (ev.type === 'round_start' && gsPlan.rounds[ev.roundIndex]) {
                guessSoundCountdownVal = 0;
                guessSoundStage.setActiveRound(
                  gsPlan.rounds[ev.roundIndex],
                  sampleGroundGs,
                  gsPlan.lang,
                );
              } else if (ev.type === 'phase_enter' && ev.phase === 'ACTION' && activeRound) {
                guessSoundCountdownVal = 0;
                // Actor is now 100% STOPPED inside the garage — play clean real MP3 clue!
                cur.audioEngine.playGuessSoundClue(activeRound.winner.assetId, gsPlan.lang);
              } else if (ev.type === 'countdown_tick' && ev.countdownValue) {
                guessSoundCountdownVal = ev.countdownValue;
                cur.audioEngine.playCountdownTick(ev.countdownValue);
              } else if (ev.type === 'phase_enter' && ev.phase === 'REVEAL' && activeRound) {
                guessSoundCountdownVal = 0;
                cur.audioEngine.playGuessSoundReveal(activeRound.winner.assetId, gsPlan.lang);
                const stopGy = sampleGroundGs(activeRound.stopPos.x, activeRound.stopPos.z);
                triggerPartyEffects(
                  new THREE.Vector3(activeRound.stopPos.x, stopGy + 3.4, activeRound.stopPos.z),
                  true,
                );
              } else if (ev.type === 'phase_enter' && ev.phase === 'CTA') {
                guessSoundCountdownVal = 0;
                cur.audioEngine.playEduCta(gsPlan.lang);
              }
            }

            // Drive actor along lane -> STOP at garage -> reveal marquee -> roll out on CELEBRATE
            if (activeRound) {
              const pProg = getPhaseProgress(guessSoundMachine);
              const dPose = computeGuessSoundDrivePose(guessSoundMachine.phase, pProg);
              guessSoundStage.updatePose(
                activeRound,
                dPose,
                clockElapsed,
                dt,
                sampleGroundGs,
                gsPlan.lang,
              );

              // Dynamic auto-director camera keeping actor + Mystery Garage + Sponsor Reklame visible!
              const isPortrait = cur.recordAspect === '9:16' || cur.guessSoundFormat === 'short_9_16';
              const fx = -Math.sin(activeRound.headingRotY);
              const fz = -Math.cos(activeRound.headingRotY);
              // Right perpendicular in XZ
              const rx = -fz;
              const rz = fx;
              const side = activeRound.cameraSide;
              const actorPos = guessSoundStage.getActorWorldPos();
              const stopGy = sampleGroundGs(activeRound.stopPos.x, activeRound.stopPos.z);

              if (guessSoundMachine.phase === 'HOOK' || guessSoundMachine.phase === 'SETUP') {
                // Behind & slightly beside the actor looking THROUGH the sponsor reklame toward the garage!
                const backDist = isPortrait ? 21 : 18.5;
                const latOff = (isPortrait ? 3.5 : 8.5) * side;
                const lookX = activeRound.stopPos.x * 0.6 + activeRound.adAnchorPos.x * 0.4;
                const lookZ = activeRound.stopPos.z * 0.6 + activeRound.adAnchorPos.z * 0.4;
                gsCamLookTarget.set(lookX, stopGy + 3.4, lookZ);
                gsCamPosTarget.set(
                  actorPos.x - fx * backDist + rx * latOff,
                  actorPos.y + (isPortrait ? 8.2 : 7.0),
                  actorPos.z - fz * backDist + rz * latOff,
                );
              } else if (
                guessSoundMachine.phase === 'ACTION' ||
                guessSoundMachine.phase === 'COUNTDOWN'
              ) {
                // Incoming three-quarter hero shot: frames stopped actor, glowing garage marquee, AND sponsor billboard face!
                const backDist = isPortrait ? 27 : 24;
                const latOff = (isPortrait ? 4.2 : 11.5) * side + Math.sin(clockElapsed * 0.55) * 1.4;
                gsCamLookTarget.set(
                  activeRound.stopPos.x - fx * 3.0,
                  stopGy + 3.8,
                  activeRound.stopPos.z - fz * 3.0,
                );
                gsCamPosTarget.set(
                  activeRound.stopPos.x - fx * backDist + rx * latOff,
                  stopGy + (isPortrait ? 9.2 : 7.6),
                  activeRound.stopPos.z - fz * backDist + rz * latOff,
                );
              } else if (guessSoundMachine.phase === 'REVEAL') {
                // Crisp celebratory close-mid framing of the revealed marquee + stopped actor
                const backDist = isPortrait ? 21 : 17.5;
                const latOff = (isPortrait ? 3.2 : 8.2) * side;
                gsCamLookTarget.set(activeRound.stopPos.x, stopGy + 3.8, activeRound.stopPos.z);
                gsCamPosTarget.set(
                  activeRound.stopPos.x - fx * backDist + rx * latOff,
                  stopGy + (isPortrait ? 7.6 : 6.2),
                  activeRound.stopPos.z - fz * backDist + rz * latOff,
                );
              } else {
                // CELEBRATE / CTA / DONE: follow the joyful roll-out past the garage!
                const backDist = isPortrait ? 20 : 16.5;
                const latOff = (isPortrait ? 3.8 : 7.8) * side;
                gsCamLookTarget.set(actorPos.x, actorPos.y + 2.6, actorPos.z);
                gsCamPosTarget.set(
                  actorPos.x - fx * backDist + rx * latOff,
                  actorPos.y + (isPortrait ? 7.5 : 6.2),
                  actorPos.z - fz * backDist + rz * latOff,
                );
              }

              camera.position.lerp(gsCamPosTarget, 1 - Math.exp(-3.2 * dt));
              controls.target.lerp(gsCamLookTarget, 1 - Math.exp(-3.8 * dt));
              camera.lookAt(controls.target);

              // Throttled HUD snapshot push (~10Hz)
              if (clockElapsed - guessSoundLastHudPushAt >= 0.1 || stepped.events.length > 0) {
                guessSoundLastHudPushAt = clockElapsed;
                cur.onGuessSoundHud?.({
                  active: true,
                  phase: guessSoundMachine.phase,
                  lang: gsPlan.lang,
                  seedCode: gsPlan.seedCode,
                  title: gsPlan.title,
                  badge: gsPlan.badge,
                  mapId: gsPlan.mapId,
                  lanePreset: gsPlan.lanePreset,
                  roundIndex: guessSoundMachine.roundIndex,
                  roundCount: gsPlan.rounds.length,
                  countdownValue: guessSoundCountdownVal,
                  winnerSlot: activeRound.winnerSlot,
                  winnerLabel: getSoundQuizLabel(activeRound.winner, gsPlan.lang),
                  winnerEmoji: activeRound.winner.emoji,
                  winnerSoundHint:
                    gsPlan.lang === 'en'
                      ? activeRound.winner.soundHintEn
                      : activeRound.winner.soundHintId,
                  stoppedAtGarage: dPose.stoppedAtGarage,
                  gates: activeRound.gates.map((gt) => ({
                    slotIndex: gt.slotIndex,
                    hex: gt.color.hex,
                    label: getSoundQuizLabel(gt.actor, gsPlan.lang),
                    emoji: gt.actor.emoji,
                    isWinner: gt.isWinner,
                  })),
                  progress: getEpisodeProgress(guessSoundMachine),
                });
              }
            }
          }
        } else if (guessSoundBoundSeq !== -1) {
          guessSoundBoundSeq = -1;
          guessSoundMachine = null;
          guessSoundCountdownVal = 0;
          guessSoundStage.root.visible = false;
          guessSoundStage.disposeActors();
          cur.audioEngine.stopGuessSoundAudio();
          cur.onGuessSoundHud?.(null);
          syncAdBillboards(true);
        }

        // Unified Engine Sound Arbiter: strictly gated by JSON ModeProfile audio.engine
        const engDecision = resolveActiveEngineAudio({
          mode: activeModeProfile.audio.engine ? cur.mode : 'editor',
          paused: Boolean(cur.runSettings.paused) || !activeModeProfile.audio.engine,
          guessSoundActive: Boolean(gsPlan) || activeModeProfile.id === 'edu_guess_sound',
          spellingActive: spellingActiveNow,
          spellingRunner: spellingEngineCandidate,
          rescueActive: wantRescue,
          rescueActIndex: lastRescueAct >= 0 ? lastRescueAct : 0,
          runActive: Boolean(cur.runSettings.active),
          autoRunMovers: autoRunEngineMovers,
          manualVehicle: manualEngineCandidate,
        });
        cur.audioEngine.setEngineAsset(engDecision.assetId, engDecision.soundClass);
        cur.audioEngine.updateEngine(engDecision.active, engDecision.speedAbs, engDecision.maxSpeed);

        // #33 Birthday Mode (Giant 3-tier cake + live 3D name plaque + bobbing balloons)
        const showBday = Boolean(cur.birthdaySettings?.active);
        birthdayGroup.visible = showBday && !(studioPropSmash.get('birthday_cake')?.hidden);
        if (showBday && cur.birthdaySettings && !studioPropSmash.has('birthday_cake')) {
          const bName = cur.birthdaySettings.childName || 'ARKA';
          const bMsg = cur.birthdaySettings.cakeMessage || 'HAPPY BIRTHDAY';
          const bCol = cur.birthdaySettings.vehicleColor || '#f472b6';
          const textKey = `${bName}|${bMsg}|${bCol}`;
          if (textKey !== lastCakeTextKey) {
            lastCakeTextKey = textKey;
            redrawBirthdayCakeText(bName, bMsg, bCol);
          }
          if (bCol !== lastCakeColor) {
            lastCakeColor = bCol;
            updateRigColor(cakeRig, bCol);
            // Tier 1 mesh inside cakeRig uses direct material color — tint it to match chosen cake theme color
            cakeRig.bodyGroup.children.forEach((child) => {
              if (child instanceof THREE.Mesh && child.position.y > 0.9 && child.position.y < 1.2) {
                const m = child.material;
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.color.set(bCol);
                }
              }
            });
          }
          let bx = -10;
          let bz = 6;
          const isShortCake = cur.recordAspect === '9:16';
          if (cur.spelling?.active && spellingLayout && spellingLayout.letters.length > 0) {
            const firstL = spellingLayout.letters[0];
            const nextL = spellingLayout.letters[1] ?? firstL;
            const dx = nextL.x - firstL.x;
            const dz = nextL.z - firstL.z;
            const len = Math.hypot(dx, dz) || 1;
            const rightX = -dz / len;
            const rightZ = dx / len;
            const lateral = isShortCake ? 5.6 : 9.8;
            bx = firstL.x + rightX * lateral;
            bz = firstL.z + rightZ * lateral;
          }
          const bGy = sampleWorldGround(cur.terrain, objs, bx, bz);
          birthdayGroup.position.set(bx, bGy, bz);
          birthdayGroup.rotation.set(0, 0, 0);
          cakeRig.root.rotation.y += 0.25 * dt;
          // Keep topper plaque facing directly toward camera horizontally so custom birthday text is ALWAYS crisp & front-on!
          const toCamX = camera.position.x - birthdayGroup.position.x;
          const toCamZ = camera.position.z - birthdayGroup.position.z;
          topperGroup.rotation.y = Math.atan2(toCamX, toCamZ) - cakeRig.root.rotation.y;
          for (const bal of partyBalloons) {
            bal.mesh.position.y = 5.6 + Math.sin(clockElapsed * 1.9 + bal.phase) * 0.65;
          }
        }

        // Update waving 3D rider mascot ("orang-orangan") ONLY on vehicles/aircraft — never stuck on character heads!
        const showRider = Boolean(cur.birthdaySettings?.active || cur.spelling?.active);
        const riderHost = spellingFocusEntry ?? activeEntry;
        const riderHostIsChar = riderHost?.meta.interaction === 'character';
        riderGroup.visible = showRider && Boolean(riderHost) && !riderHostIsChar;
        if (riderGroup.visible && riderHost) {
          riderCelebrateTimer = Math.max(0, riderCelebrateTimer - dt);
          const excited = riderCelebrateTimer > 0;
          const hostPos = riderHost.rig.root.position;
          const hostRotY = riderHost.rig.root.rotation.y;
          const bounceY = Math.abs(Math.sin(clockElapsed * (excited ? 10 : 4.2))) * (excited ? 0.45 : 0.14);
          const backOff = -riderHost.meta.halfExtents.z * 0.22 * riderHost.meta.scale;
          const ox = Math.sin(hostRotY) * backOff;
          const oz = Math.cos(hostRotY) * backOff;
          const baseSeatY = hostPos.y + Math.max(1.35, riderHost.meta.halfExtents.y * 0.92) * riderHost.meta.scale;
          riderGroup.position.set(hostPos.x + ox, baseSeatY + bounceY, hostPos.z + oz);
          riderGroup.rotation.y = hostRotY;
          partyHatGroup.visible = Boolean(cur.birthdaySettings?.active);
          const waveSpeed = excited ? 13.5 : 5.5;
          leftArmPivot.rotation.z = 0.55 + Math.sin(clockElapsed * waveSpeed) * (excited ? 0.72 : 0.42);
          rightArmPivot.rotation.z = -0.55 - Math.cos(clockElapsed * waveSpeed) * (excited ? 0.72 : 0.42);
          riderHead.rotation.z = Math.sin(clockElapsed * (excited ? 8 : 3)) * 0.12;
        }

        // Process queued multi-wave 3D sky fireworks
        for (let i = queuedFireworks.length - 1; i >= 0; i--) {
          queuedFireworks[i].delay -= dt;
          if (queuedFireworks[i].delay <= 0) {
            const q = queuedFireworks.splice(i, 1)[0];
            launchFireworkBurst(q.origin, q.color);
          }
        }
        for (const p of fireworks) {
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            p.mesh.visible = false;
            continue;
          }
          p.vel.y -= 9.8 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          const s = Math.max(0.08, (1 - p.life / p.maxLife) * 1.35);
          p.mesh.scale.setScalar(s);
        }

        // #30 Instant Weather & Theme Trigger + Automatic Snow for Salju biome
        const autoSnowBiome = getBiomeVisualConfig(cur.terrain.presetId).autoSnow;
        const wEffect: SceneThemeEffect =
          cur.themeEffect && cur.themeEffect !== 'none'
            ? cur.themeEffect
            : autoSnowBiome
              ? 'snow'
              : 'none';
        const wCfg = getThemeEffectConfig(wEffect);
        if (wEffect !== appliedWeatherMode) {
          appliedWeatherMode = wEffect;
          if (wCfg.skyTint) {
            scene.background = new THREE.Color(wCfg.skyTint);
            scene.fog = new THREE.Fog(wCfg.fogTint ?? wCfg.skyTint, 30, Math.max(120, cur.visual.fogDistance * 0.85));
          } else {
            syncVisual(cur.visual, cur.terrain.presetId);
          }
          const colAttr = weatherGeo.getAttribute('color') as THREE.BufferAttribute;
          const rbCols = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
          const tmpC = new THREE.Color();
          for (let i = 0; i < WEATHER_COUNT; i++) {
            if (wEffect === 'snow') {
              tmpC.set('#ffffff');
            } else if (wEffect === 'storm') {
              tmpC.set('#bae6fd');
            } else if (wEffect === 'rainbow_rain' || wEffect === 'neon_party') {
              tmpC.set(rbCols[i % rbCols.length]);
            } else {
              tmpC.set('#ffffff');
            }
            colAttr.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
          }
          colAttr.needsUpdate = true;
          weatherMat.map =
            wEffect === 'storm' || wEffect === 'rainbow_rain'
              ? rainStreakTex
              : wEffect === 'snow'
                ? softSnowTex
                : null;
          weatherMat.alphaTest = 0;
          weatherMat.size = wEffect === 'snow' ? 0.62 : wEffect === 'storm' ? 1.85 : wEffect === 'rainbow_rain' ? 1.35 : 0.85;
          weatherMat.opacity = wEffect === 'storm' ? 0.72 : 0.88;
          weatherMat.needsUpdate = true;
          weatherPoints.visible = wEffect !== 'none';
          neonStageLight.intensity = wEffect === 'neon_party' ? 3.5 : 0;
          if (wEffect === 'neon_party') {
            sun.intensity = Math.min(sun.intensity, 0.55);
            hemi.intensity = 0.35;
          } else if (wEffect === 'storm') {
            sun.intensity = 0.55;
            hemi.intensity = 0.48;
          }
        }
        neonPlanks.updateChannelName(cur.brandingSettings?.channelName);
        neonPlanks.updateDomainPlank(
          cur.brandingSettings?.domainText,
          cur.brandingSettings?.domainGlowColor,
          cur.brandingSettings?.neonGlowEnabled !== false,
        );
        neonPlanks.updatePulse(clockElapsed);
        syncAdBillboards(false, spellingLayout);
        const adNightFactor = cur.visual.timeOfDay === 'malam' ? 1 : cur.visual.timeOfDay === 'senja' ? 0.55 : 0.08;
        adBillboardEntries.forEach((entry) => {
          entry.rig.setLitBoost(adNightFactor);
        });
        if (wEffect !== 'none') {
          const pAttr = weatherGeo.getAttribute('position') as THREE.BufferAttribute;
          const fallMul = wEffect === 'storm' ? 3.8 : wEffect === 'rainbow_rain' ? 2.8 : wEffect === 'snow' ? 0.65 : -0.35;
          for (let i = 0; i < WEATHER_COUNT; i++) {
            let py = pAttr.getY(i) - weatherSpeeds[i] * fallMul * dt;
            let px = pAttr.getX(i) + (wEffect === 'snow' ? Math.sin(clockElapsed + i) * 0.7 * dt : wEffect === 'storm' ? -2.2 * dt : 0);
            if (py < 0) {
              py = 36;
              px = (Math.random() - 0.5) * 95;
            } else if (py > 38) {
              py = 1;
            }
            pAttr.setXY(i, px, py);
          }
          pAttr.needsUpdate = true;
          if (wEffect === 'neon_party') {
            const hue = (clockElapsed * 0.25) % 1;
            neonStageLight.color.setHSL(hue, 0.9, 0.6);
            neonStageLight.position.set(Math.sin(clockElapsed * 0.8) * 18, 16, Math.cos(clockElapsed * 0.8) * 18);
          }
        }
        // Dynamic storm lightning flash + thunder rumble
        lightningState = stepLightningState(lightningState, clockElapsed, dt, wEffect === 'storm');
        if (wEffect === 'storm') {
          if (lightningState.justStruck) {
            cur.audioEngine.playThunder();
          }
          const baseBg = new THREE.Color('#334155');
          const flashCol = new THREE.Color('#e2e8f0');
          scene.background = baseBg.lerp(flashCol, lightningState.flashIntensity * 0.75);
          hemi.intensity = 0.48 + lightningState.flashIntensity * 1.9;
        }

        // Keep shadow frustum anchored near active object / camera target
        const focus = cur.mode === 'play' && activeEntry ? activeEntry.rig.root.position : controls.target;
        sun.target.position.set(focus.x, 0, focus.z);

        renderer.render(scene, camera);

        // Blit to offscreen record canvas using exact cover-crop so 9:16 NEVER squishes!
        if (mediaRecorder && mediaRecorder.state === 'recording' && recordCtx && recordCanvas) {
          const crop = computeCoverCrop(canvas.width, canvas.height, recordCanvas.width, recordCanvas.height);
          recordCtx.drawImage(canvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, recordCanvas.width, recordCanvas.height);
          drawAllRecordOverlays(recordCtx, recordCanvas.width, recordCanvas.height);
        }

        // Throttled HUD telemetry (~10Hz)
        if (now - lastHudEmit > 100) {
          lastHudEmit = now;
          const actDyn = activeEntry ? dynMap.get(activeEntry.meta.id) : undefined;
          const speedMs = actDyn?.speed ?? 0;
          const groundH = activeEntry
            ? sampleWorldGround(cur.terrain, objs, activeEntry.rig.root.position.x, activeEntry.rig.root.position.z)
            : 0;
          const alt = activeEntry ? Math.max(0, activeEntry.rig.root.position.y - groundH) : 0;
          const destructibleTotal = objs.filter((o) => o.interaction === 'destructible').length;

          cur.onTelemetry({
            speedKmh: Math.round(Math.abs(speedMs) * 3.6),
            altitudeM: Math.round(alt),
            gear: speedMs < -0.5 ? 'R' : Math.abs(speedMs) < 0.3 ? 'N' : `${Math.min(6, Math.max(1, Math.ceil(Math.abs(speedMs) / 6)))}`,
            headingDeg: normalizeAngleDeg(-(activeEntry?.rig.root.rotation.y ?? 0)),
            activeObjectName: activeEntry?.meta.name ?? '-',
            activeCategory: activeEntry?.meta.category ?? 'none',
            isAircraft: activeEntry?.meta.interaction === 'aircraft',
            isCharacter: activeEntry?.meta.interaction === 'character',
            isVehicle: activeEntry?.meta.interaction === 'vehicle',
            canEnterVehicle: canEnterName,
            canExitVehicle: canExitName,
            isRidingVehicle: Boolean(driverCharacterId),
            canHitchTrailer: canHitch,
            isHitched,
            hoverActive: cur.hoverActive,
            lightMode: cur.lightMode,
            turnSignal: cur.turnSignal,
            brokenCount: brokenSet.size,
            destructibleTotal,
            gateCount,
            damagePct: Math.round(((activeEntry ? damageMap.get(activeEntry.meta.id) : 0) ?? 0) * 100),
            dirtPct: Math.round(((activeEntry ? vehicleDirtMap.get(activeEntry.meta.id) : 0) ?? 0) * 100),
            playerPos: activeEntry
              ? {
                  x: activeEntry.rig.root.position.x,
                  y: activeEntry.rig.root.position.y,
                  z: activeEntry.rig.root.position.z,
                }
              : { x: 0, y: 0, z: 0 },
            playerRotY: activeEntry?.rig.root.rotation.y ?? 0,
            fps: currentFps,
            activeAssetId: activeEntry?.meta.assetId,
            activeWeaponId: activeEntry ? getWeaponForObject(activeEntry.meta).weaponId : undefined,
            activeWeaponName: activeEntry ? getWeaponForObject(activeEntry.meta).weaponName : undefined,
            activeWeaponKey: WEAPON_HOTKEY,
            activeWeaponReadyPct: activeEntry
              ? Math.round(
                  getWeaponCooldownRatio(
                    weaponCooldownMap.get(activeEntry.meta.id) ?? -99,
                    clockElapsed,
                    getWeaponForObject(activeEntry.meta),
                  ) * 100,
                )
              : 100,
            activeWeaponColor: activeEntry ? getWeaponForObject(activeEntry.meta).color : undefined,
          });
        }

        afterDraw(tick);
      };

      afterDraw(tick);

      // ResizeObserver for crisp container fit
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.max(1, entry.contentRect.width);
          const h = Math.max(1, entry.contentRect.height);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
      ro.observe(container);

      const onContextLost = (e: Event) => { e.preventDefault(); };
      canvas.addEventListener('webglcontextlost', onContextLost);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        ro.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', clearInputs);
        document.removeEventListener('visibilitychange', clearInputs);
        controls.dispose();
        terrainGeo.dispose();
        terrainMat.dispose();
        terrainTex.map.dispose();
        terrainTex.bumpMap.dispose();
        contactShadowTex.dispose();
        realisticVfx.dispose();
        weaponFx.dispose();
        sniperSightGeo.dispose();
        sniperSightMat.dispose();
        scorchTex.dispose();
        skidTex.dispose();
        shockwaveTex.dispose();
        rainStreakTex.dispose();
        softSnowTex.dispose();
        neonPlanks.dispose();
        clearAdBillboards();
        renderer.dispose();
      };
    }, []);

    return (
      <div
        ref={mountRef}
        className="w-full h-full absolute inset-0 overflow-hidden bg-[#0b1017]"
        aria-label="Kanvas 3D FLOW-ANIMATION"
      />
    );
  },
);
