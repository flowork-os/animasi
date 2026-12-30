import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AppMode,
  RecordFormat,
  RecordResolution,
  RecordedFrame,
  RecordedLayer,
  SceneObject,
  SpellingSettings,
  TerrainState,
  VisualSettings,
} from '../sim/types.ts';
import {
  type SpellingLayout,
  type SpellingRouteArchetype,
} from '../sim/spelling.ts';
import {
  computeCoverCrop,
  computeVehicleDent,
  pickAutoCameraShot,
} from '../sim/pluggable.ts';
import {
  getEcoConfig,
  pickSpellingCameraShot,
} from '../sim/edu.ts';
import {
  type SceneThemeEffect,
} from '../sim/studioPro.ts';
import {
  type CarWashState,
} from '../sim/carwash.ts';
import {
  applyDamageTick,
  isAutonomousTrafficEligible,
  type TrafficAgentState,
  type VehicleFireState,
} from '../sim/traffic.ts';
import {
  stepSlowMoState,
  type LightningState,
  type SlowMoState,
} from '../sim/realism.ts';
import { createRealisticVfxSystem } from './realisticFx.ts';
import {
  SNIPER_WEAPON,
  canFireWeapon,
  computeWeaponSpawn,
  findWeaponTargetInCone,
  getWeaponById,
  getWeaponForAsset,
  getWeaponForObject,
  type WeaponSpec,
} from '../sim/weapons.ts';
import { getWeaponFireProfile } from '../sim/weaponVisuals.ts';
import {
  BATTLE_BOSS_MAX_HP_SCALE,
  BATTLE_GANK_MAX_HP_SCALE,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_MONSTER_MAX_HP_SCALE,
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
  computeAimPitch,
  computeBattleArenaLimit,
  computeBattleMovement,
  computeChaseWaypoints,
  computeShortsFocusCamera,
  computeSniperAimPoint,
  canBeBattleHero,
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
  isNinjaAsset,
  isRoboCopAsset,
  isSuperheroAsset,
  nextNinjaComboStep,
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
  type BattleMoveMode,
  type BattleTargetCandidate,
} from '../sim/battle.ts';
import {
  computeMonsterStompPose,
  pickFallbackMainActor,
  pickPlayMainCharacter,
  resolveActorSurfaceY,
  resolveTourMainActor,
} from '../sim/actorModes.ts';
import {
  type LivingWanderState,
} from '../sim/livingWorld.ts';
import {
  createNaturalMotionState,
} from '../sim/naturalMotion.ts';
import { createWeaponVisualSystem } from './weaponFx.ts';
import type { BattleCanvasHudData } from './recordOverlays.ts';
import {
  computeCompassHeading,
  formatWeaponCooldownPct,
  getEnglishWeaponHudInfo,
  projectMinimapBlip,
  pruneKillFeed,
  type BattleEventBadge,
  type BattleKillFeedEntry,
  type BattleMinimapBlip,
  type BattleStreakState,
} from '../sim/battleHud.ts';
import {
  createHeroEvolutionState,
  createKothZoneState,
  stepHeroEvolution,
  type BossTelegraphAttack,
  type DestructibleCoverState,
  type HeroEvolutionState,
  type KothZoneState,
} from '../sim/battleV4.ts';
import {
  sampleSurfaceHeight,
  sampleTerrainNormal,
  stepAircraftKinematics,
  stepGroundJump,
  stepVehicleKinematics,
  VEHICLE_JUMP_IMPULSE,
  type VehicleDynState,
} from '../sim/physics.ts';
import {
  createVehicleChassisState,
  stepVehicleChassis,
  type VehicleChassisState,
} from '../sim/vehicleDynamics.ts';
import {
  computeAircraftMotion,
  computeBoatMotion,
} from '../sim/craftMotion.ts';
import {
  updateRigColor,
  type ModelRig,
} from './models.ts';
import {
  parsePaintTunnelSpec,
  type BoothCycleState,
} from '../sim/colorTunnel.ts';
import { createTerrainDetailTexture } from './proceduralTextures.ts';
import {
  resolveActiveEngineAudio,
  type EngineAudioCandidate,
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
  type AutoEduMachineState,
} from '../sim/eduPhaseMachine.ts';
import {
  type WorldPropSmashState,
} from '../sim/worldColliders.ts';
import {
  type AdEffectiveVideoFormat,
  type AdModeKey,
} from '../sim/adPlatform.ts';
import {
  createProofOfPlayStore,
  loadProofOfPlayEntries,
} from '../sim/adProofOfPlay.ts';
import {
  createAdZoomState,
} from '../sim/adZoomDirector.ts';

import {
  detectSoftwareWebGL,
  type SimulatorViewportHandle,
  type SimulatorViewportProps,
} from './viewport/types.ts';
import { createSkyAtmosphere } from './viewport/skyAtmosphere.ts';
import { createVfxPools } from './viewport/vfxPools.ts';
import { createEduStageProps } from './viewport/eduStageProps.ts';
import { createBirthdayCakeRig } from './viewport/birthdayCakeRig.ts';
import { createMascotAndFireworks } from './viewport/mascotAndFireworks.ts';
import { createBattleArenaProps } from './viewport/battleArenaProps.ts';
import { createPerimeterTrees } from './viewport/perimeterTrees.ts';
import { createSelectionAndQuizRings } from './viewport/selectionAndQuizRings.ts';
import { createWeatherAndNeonSetup } from './viewport/weatherAndNeonSetup.ts';
import { createWaypointTextureCache } from './viewport/waypointTexture.ts';
import { createRecordOverlayHost } from './viewport/recordOverlayHost.ts';
import { rebuildTracksGroup } from './viewport/trackBuilder.ts';
import { applyVisualSettings } from './viewport/visualSync.ts';
import { applyTerrainSync, type TerrainSyncState } from './viewport/terrainSync.ts';
import { applyObjectsSync, type SceneRigEntry } from './viewport/objectSync.ts';
import { createKeyboardController } from './viewport/keyboardController.ts';
import { createPointerController } from './viewport/pointerController.ts';
import {
  createRecordingController,
  type RecordingControllerHandle,
} from './viewport/recordingController.ts';
import { createVehicleInteraction } from './viewport/vehicleInteraction.ts';
import { createCameraAndCaptureApi } from './viewport/cameraAndCaptureApi.ts';
import {
  buildSpellingLaneScene,
  clearSpellingLaneScene,
} from './viewport/spellingLaneBuilder.ts';
import {
  resetRunVehiclesState,
  resetWorldDestructibles,
} from './viewport/worldResetApi.ts';
import {
  clearAdBillboardEntries,
  resetAdBillboardEntryPoses,
  syncAdBillboardEntries,
  type AdBillboardEntry,
} from './viewport/adBillboardsSync.ts';
import { createDestructibleTriggers, type TreeToppleState } from './viewport/destructibleTriggers.ts';
import { createWorldPropCollision } from './viewport/worldPropCollision.ts';
import { triggerSmashLaunchImpl, type SmashFlyState } from './viewport/smashLaunchTrigger.ts';
import { createPlaygroundTriggers } from './viewport/playgroundTriggers.ts';
import {
  applyVehicleFireDamageTick,
  spawnCrashDebrisPool,
} from './viewport/fireAndCrashFx.ts';
import { stepSmashedPropsAndTrees } from './viewport/smashedPropsStep.ts';
import { stepAdProofOfPlaySampler, type AdProofOfPlayState } from './viewport/adProofOfPlayStep.ts';
import { stepFrameOverlays } from './viewport/frameOverlaysStep.ts';
import { stepAmbientSkyAndRoles } from './viewport/ambientSkyAndRolesStep.ts';
import { stepPlaygroundPhysics } from './viewport/playgroundPhysicsStep.ts';
import { stepVehicleDamageAndPools } from './viewport/vehicleDamageAndPoolsStep.ts';
import { stepCartoonEyesAndSquash } from './viewport/cartoonEyesAndSquashStep.ts';
import { stepEduStages } from './viewport/eduStagesStep.ts';
import { stepGuessSoundStage } from './viewport/guessSoundStageStep.ts';
import { stepBirthdayMascotAndFireworks } from './viewport/birthdayAndMascotStep.ts';
import { stepWeatherAndNeon } from './viewport/weatherAndNeonStep.ts';
import { stepAmbientObjects, type NaturalAnimEntry } from './viewport/ambientObjectsStep.ts';
import { stepPlayOrEditorCamera, type ActiveBoothCameraInfo } from './viewport/playCameraStep.ts';
import { stepAdZoomPass } from './viewport/adZoomStep.ts';
import { stepProjectiles } from './viewport/projectileStep.ts';
import { stepEmergencyVehicles } from './viewport/emergencyVehiclesStep.ts';
import { stepPaintTunnels, type PaintTunnelEntry } from './viewport/paintTunnelStep.ts';
import { stepMudAndCarWash, type FacilityEntry } from './viewport/mudAndCarWashStep.ts';
import { stepAutonomousTrafficMove } from './viewport/trafficMoveStep.ts';
import { stepTrafficPropCollision, stepTrafficVehiclePairCollisions } from './viewport/trafficCollisionsStep.ts';
import { stepLivingWorldRoam } from './viewport/livingWorldRoamStep.ts';
import { stepAntiStuckAndDayNight } from './viewport/antiStuckAndDayNightStep.ts';
import { stepTrailersAndPrompts } from './viewport/trailerAndPromptsStep.ts';
import { emitHudTelemetry } from './viewport/hudTelemetryStep.ts';
import { stepBattleHookAuraAndAirDrop } from './viewport/battleHookAndAuraStep.ts';
import { stepBattleAirstrikes } from './viewport/battleAirstrikeStep.ts';
import { stepRobloxWalkPose } from './viewport/robloxWalkPoseStep.ts';
import { stepSpellingTrack } from './viewport/spellingTrackStep.ts';
import { stepQuizAutoSeekFrame } from './viewport/quizAutoSeekStep.ts';
import { stepRunWaypoints } from './viewport/runWaypointStep.ts';
import { stepRunCollisions } from './viewport/runCollisionsStep.ts';
import { stepBossTelegraphs } from './viewport/battleBossTelegraphStep.ts';
import { stepBattleDerbyAndDuel } from './viewport/battleDerbyAndDuelStep.ts';
import { stepBattleKoth } from './viewport/battleKothStep.ts';
import { stepPlayerCharacter } from './viewport/playerCharacterStep.ts';
import { stepPlayerVehiclePoseLightsAndFx } from './viewport/playerVehiclePoseStep.ts';
import { stepPlayerCollisions } from './viewport/playerCollisionsCore.ts';
import { applyArenaCoverDamage, recordBattleKoEvent } from './viewport/battleKoAndCover.ts';
import { detonateBattleExplosiveBarrel } from './viewport/battleBarrelExplosion.ts';

export type { SimulatorViewportHandle, SimulatorViewportProps };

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
      const perimeterTrees = createPerimeterTrees(scene, initT);
      const { borderTrunks, borderCrowns, applyBorderTreeInstance, layoutPerimeterTrees } = perimeterTrees;

      // Base height/paint snapshots so explosive terrain craters cap cleanly and reset on demand
      let terrainBaseHeights: number[] = initT.heights.slice();
      let terrainBasePaint: number[] = initT.paint.slice();
      let lastTerrainPresetKey = `${initT.presetId}:${initT.size}:${initT.res}`;

      // Smash state for hardcoded world props: floworkos.com plank, SUBSCRIBE plank, counting tower, birthday cake
      const worldBillboardSmash = new Map<'domain' | 'cta', WorldPropSmashState>();
      const studioPropSmash = new Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>();

      // Soft contact shadow texture, selection/role rings, and Quiz beacon
      const {
        contactShadowTex, selectionRing, primaryRoleRing, secondaryRoleRing,
        quizBeaconGroup, quizBeam, quizRing, quizDiamond,
      } = createSelectionAndQuizRings(scene);

      const {
        cloudDeckGroup, cloudMat, glowPointTex, nightSkyGroup, starPoints, starMat, moonMesh, moonHalo,
        auroraGroup, auroraMats, fireflyCount, fireflyBase, fireflyPos, fireflyGeo, fireflyMat, fireflyPoints,
      } = createSkyAtmosphere(scene);

      // Realistic volumetric VFX system (additive fire/sparks, billowing smoke/steam/mist, continuous pressurized water jet)
      const realisticVfx = createRealisticVfxSystem(scene);
      const weaponFx = createWeaponVisualSystem(scene);
      const weaponCooldownMap = new Map<string, number>();
      let manualWaterJetUntil = 0;
      let manualWaterJetOrigin = new THREE.Vector3();
      let manualWaterJetTarget = new THREE.Vector3();
      const {
        scorchTex, skidTex, shockwaveTex, rainStreakTex, softSnowTex,
        shockwaveMat, shockwaveMesh, fireLights, scorchPool, skidPool, debrisPool,
        brushRing, tracksGroup, ghostsGroup, particles, spawnBurst,
        rainbowGroup, rainbowMats, bubbles, partyState, triggerPartyEffects,
      } = createVfxPools(scene, () => ({ ecoMode: Boolean(propsRef.current.ecoMode), quality: propsRef.current.quality }));

      // #13 "Find It!" Quiz beacon is initialized above via createSelectionAndQuizRings

      const tunnelCooldownMap = new Map<string, number>();
      const paintTunnelStateMap = new Map<string, BoothCycleState>();
      const boothCooldownMap = new Map<string, number>();
      const runSmoothSpeedMap = new Map<string, number>();
      const runSmoothYawMap = new Map<string, number>();
      const _smoothedLookTarget = new THREE.Vector3();
      let smoothedLookReady = false;
      const activePaintTunnelIds = new Set<string>();
      let lastPaintAmbientAt = -10;
      let activeBoothCameraInfo: ActiveBoothCameraInfo | null = null;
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
      const {
        eyeRigMap, attachCartoonEyes, towerBaseMeta, countingTowerGroup, countingBalls,
        initialCountingState, rescueGroup, strandedRig, rescuerRig, rescueBeacon, winchGeo, winchLine,
      } = createEduStageProps(scene, isSoftwareGl, () => Boolean(propsRef.current.cartoonEyes));
      let countingState = initialCountingState;
      let rescueElapsed = 0;
      let lastRescueAct: -1 | 0 | 1 | 2 = -1;
      const { birthdayGroup, cakeRig, topperGroup, redrawBirthdayCakeText, partyBalloons } = createBirthdayCakeRig(scene, towerBaseMeta);
      let lastCakeTextKey = '';
      let lastCakeColor = '';

      // Tebak Suara! 3-Gate Mystery Stage (100% Auto Edu Mode #1)
      const guessSoundStage = createGuessSoundStage();
      scene.add(guessSoundStage.root);
      let guessSoundMachine: AutoEduMachineState | null = null;
      let guessSoundBoundSeq = -1;
      let guessSoundLastHudPushAt = 0;
      let guessSoundCountdownVal: 0 | 1 | 2 | 3 = 0;
      const gsCamPosTarget = new THREE.Vector3();
      const gsCamLookTarget = new THREE.Vector3();

      // #30 Weather & Theme Particle Pool + mandatory glowing 3D neon planks
      const {
        WEATHER_COUNT, weatherPositions, weatherColors, weatherSpeeds,
        weatherGeo, weatherMat, weatherPoints, neonStageLight, neonPlanks,
      } = createWeatherAndNeonSetup(scene, propsRef.current.brandingSettings);
      let appliedWeatherMode: SceneThemeEffect = 'none';

      // Custom Business Ad Billboards ("Reklame Bisnis") — global across ALL maps & ALL modes
      const adBillboardsGroup = new THREE.Group();
      adBillboardsGroup.name = 'custom_ad_billboards';
      scene.add(adBillboardsGroup);
      const adBillboardEntries = new Map<string, AdBillboardEntry>();
      let lastAdBillboardSig = '';
      let activeAdModeKey: AdModeKey = 'manual';
      let activeAdVideoFormat: AdEffectiveVideoFormat = '16:9';
      const proofStore = createProofOfPlayStore(loadProofOfPlayEntries());
      const adProofState: AdProofOfPlayState = { lastProofSampleAt: -1, lastProofSaveAt: 0, proofDirty: false };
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
      const clearAdBillboards = () => clearAdBillboardEntries(adBillboardsGroup, adBillboardEntries);
      const resetAdBillboardPoses = () => resetAdBillboardEntryPoses(adBillboardEntries);
      const syncAdBillboards = (force = false, activeSpellingLayout: SpellingLayout | null = null) => {
        const res = syncAdBillboardEntries(
          { adBillboardsGroup, adBillboardEntries, getProps: () => propsRef.current },
          { lastSig: lastAdBillboardSig, activeAdModeKey, activeAdVideoFormat },
          force,
          activeSpellingLayout,
        );
        lastAdBillboardSig = res.sig;
        activeAdModeKey = res.activeAdModeKey;
        activeAdVideoFormat = res.activeAdVideoFormat;
      };

      let recordingController: RecordingControllerHandle | null = null;
      const isShortRecording = () => {
        const rs = recordingController?.getState();
        return Boolean(rs?.mediaRecorder && rs.mediaRecorder.state === 'recording' && rs.recordAspect === '9:16');
      };
      const {
        riderGroup, riderHead, partyHatGroup, leftArmPivot, rightArmPivot,
        fireworks, queuedFireworks, launchFireworkBurst, triggerGrandFireworks,
      } = createMascotAndFireworks(scene, {
        onPlayFireworkBurst: () => propsRef.current.audioEngine.playFireworkBurst(),
        isShortAspect: () => propsRef.current.recordAspect === '9:16' || recordingController?.getState().recordAspect === '9:16',
      });
      let riderCelebrateTimer = 0;

      // Object rig map + runtime physics map
      const rigMap = new Map<string, SceneRigEntry>();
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
      const smashFlyMap = new Map<string, SmashFlyState>();
      const brokenHomeMap = new Map<string, { x: number; y: number; z: number; rotY: number; scale: number }>();
      const treeToppleMap = new Map<string, TreeToppleState>();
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
      const waypointTexCache = createWaypointTextureCache();
      const getWaypointNumberTex = waypointTexCache.getWaypointNumberTex;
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

      const {
        heroAuraMat, heroAuraRing, airDropGroup, adCrate, adCrateMat, adCanopy, adBeaconRing, adBeaconMat, airstrikes,
        teleRingMesh, teleRingMat, teleFillMesh, teleFillMat, teleLaneMesh, teleLaneMat,
        derbyRingMesh, derbyRingMat, derbyWallMesh, derbyWallMat,
        kothGroup, kothMat, kothDiscMat, kothBeamMat,
      } = createBattleArenaProps(scene);
      let activeAirDrop: { x: number; y: number; z: number; groundY: number; landed: boolean; color: string; spawnedAt: number } | null = null;
      let heroEvo: HeroEvolutionState = createHeroEvolutionState();
      const coverStateMap = new Map<string, DestructibleCoverState>();
      let battleLastTelegraphAt = -99;
      let activeBossTelegraph: BossTelegraphAttack | null = null;
      let derbyRingRadiusLive = 64;
      let derbyAnchor = { x: 0, z: 0 };
      let kothNeedsAnchor = true;
      let kothZone: KothZoneState = createKothZoneState(0, 0, 13);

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
        clearSpellingLaneScene({
          rigMap, brokenSet, spellingHiddenIds, spellingRocketFiredSet,
          spellingBlastedSet, spellingGroup, spellingGuideArrows, spellingLetterRigs,
        });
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
        const built = buildSpellingLaneScene(
          {
            camera, waterMesh, spellingGroup, spellingGuideArrows, spellingLetterRigs,
            spellingHiddenIds, spellingRocketFiredSet, spellingBlastedSet, spellingCamLook,
            rigMap, brokenSet, livingAgentMap, trafficAgentMap, activeControlId,
            activeBiomeWaterBaseY, hashPhaseSeed, sampleWorldGround,
          },
          cfg,
          terrainState,
          objs,
          spellingLastArchetype,
        );
        if (!built) return;
        spellingLayout = built.layout;
        spellingLastArchetype = built.lastArchetype;
        spellingTargetRing = built.targetRing;
        spellingWordsCount = built.wordsCount;
        spellingWordIdx = built.wordIdx;
        spellingSmoothYaw = built.smoothYaw;
        spellingYawInit = built.yawInit;
        spellingCamInit = built.camInit;
        spellingBuildKey = built.buildKey;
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
      const { drawAllRecordOverlays } = createRecordOverlayHost(
        () => propsRef.current,
        () => latestBattleOverlayHud,
      );
      recordingController = createRecordingController({
        renderer,
        scene,
        camera,
        canvas,
        isSoftwareGl,
        getProps: () => propsRef.current,
        drawAllRecordOverlays,
        onBattleHookRearm: () => {
          if (propsRef.current.battleSettings?.active && propsRef.current.battleSettings.openingHook !== false) {
            battleHookDone = false;
            battleHookTriggerAt = clockElapsed - battleStartElapsed + 0.25;
          }
        },
      });

      // Keyboard state
      const keyboardCtrl = createKeyboardController({
        getProps: () => propsRef.current,
        getApi: () => sceneApiRef.current,
        getActiveControlId: () => activeControlId,
        rigMap,
      });
      const { keys, clearInputs } = keyboardCtrl;

      // Sync terrain geometry + vertex colors
      const syncTerrain = (t: TerrainState) => {
        const ts: TerrainSyncState = {
          currentTerrainSize,
          currentTerrainRes,
          loadedCustomMapKey,
          customMapGroup,
          activeBiomeWaveAmp,
          activeBiomeWaterBaseY,
          lastTerrainPresetKey,
          terrainBaseHeights,
          terrainBasePaint,
        };
        applyTerrainSync(
          {
            scene, camera, controls, terrainMesh, terrainTex, horizonApron, waterMesh, waterMat,
            borderTrunks, borderCrowns, cloudDeckGroup, auroraGroup, fireflyPoints, fireflyMat,
            neonPlanks, worldBillboardSmash, studioPropSmash, layoutPerimeterTrees,
            onPresetChanged: () => {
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
            },
          },
          ts,
          t,
        );
        currentTerrainSize = ts.currentTerrainSize;
        currentTerrainRes = ts.currentTerrainRes;
        loadedCustomMapKey = ts.loadedCustomMapKey;
        customMapGroup = ts.customMapGroup as THREE.Group | null;
        activeBiomeWaveAmp = ts.activeBiomeWaveAmp;
        activeBiomeWaterBaseY = ts.activeBiomeWaterBaseY;
        lastTerrainPresetKey = ts.lastTerrainPresetKey;
        terrainBaseHeights = ts.terrainBaseHeights;
        terrainBasePaint = ts.terrainBasePaint;
      };

      // Sync visual lighting / atmosphere
      const syncVisual = (v: VisualSettings, presetId: TerrainState['presetId']) => {
        applyVisualSettings({ renderer, canvas, scene, sun, hemi, nightSkyGroup, rigMap }, v, presetId);
      };

      // Sync track waypoint visualizers
      const rebuildTracks = (objs: SceneObject[], selectedId: string | null) => {
        rebuildTracksGroup(
          {
            tracksGroup,
            terrain: propsRef.current.terrain,
            loop: propsRef.current.runSettings.loop,
            getWaypointNumberTex,
          },
          objs,
          selectedId,
        );
      };

      // Sync scene objects
      const syncObjects = (objs: SceneObject[], selectedId: string | null) => {
        applyObjectsSync(
          {
            scene, rigMap, dynMap, runDistMap, runSmoothSpeedMap, runSmoothYawMap,
            brokenSet, sandboxHiddenIds, actorAirHopMap, knockbackMap, contactShadowTex,
            selectionRing, waterMesh,
            getActiveBiomeWaterBaseY: () => activeBiomeWaterBaseY,
            getActiveControlId: () => activeControlId,
            setActiveControlId: (id) => { activeControlId = id; },
            getDriverCharacterId: () => driverCharacterId,
            getProps: () => propsRef.current,
            rebuildTracks,
          },
          objs,
          selectedId,
        );
      };

      // Raycasting & pointer interaction (select / drag / sculpt / paint / draw track)
      const pointerCtrl = createPointerController({
        canvas, camera, controls, terrainMesh, brushRing, selectionRing,
        rigMap, runDistMap,
        getActiveControlId: () => activeControlId,
        getProps: () => propsRef.current,
        getApi: () => sceneApiRef.current,
      });

      const cameraCaptureApi = createCameraAndCaptureApi({
        container, renderer, scene, camera, controls, canvas, waterMesh,
        rigMap, dynMap, actorAirHopMap,
        getActiveBiomeWaterBaseY: () => activeBiomeWaterBaseY,
        sampleWorldGround,
        flushPendingSyncs: () => {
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
        },
        getProps: () => propsRef.current,
      });

      const vehicleInteraction = createVehicleInteraction({
        rigMap, dynMap, battleAgentMap, damageMap, fireStateMap,
        vehicleDirtMap, lastPaintedDirtMap, carWashStateMap, realisticVfx,
        getClockElapsed: () => clockElapsed,
        getActiveControlId: () => activeControlId,
        setActiveControlId: (id) => { activeControlId = id; },
        getDriverCharacterId: () => driverCharacterId,
        setDriverCharacterId: (id) => { driverCharacterId = id; },
        setBoardedVehicleId: (id) => { boardedVehicleId = id; },
        getProps: () => propsRef.current,
      });

      // Expose imperative API
      sceneApiRef.current = {
        ...cameraCaptureApi,
        resetDestructibles: () => {
          resetWorldDestructibles({
            rigMap, dynMap, brokenSet, brokenAtMap, smashFlyMap, brokenHomeMap,
            treeToppleMap, dominoFallMap, wobbleBridgeMap, swingGateMap,
            trampolineBounceMap, actorAirHopMap, fireStateMap, damageMap,
            vehicleDirtMap, lastPaintedDirtMap, carWashStateMap, activeWashBayIds,
            vehiclePairCrashCooldown, battleAgentMap, runDistMap, trafficAgentMap,
            shockwaveMesh, realisticVfx, weaponFx, scorchPool, skidPool, debrisPool,
            perimeterTrees, worldBillboardSmash, studioPropSmash, neonPlanks,
            resetAdBillboardPoses,
            getTerrainBaseHeights: () => terrainBaseHeights,
            getTerrainBasePaint: () => terrainBasePaint,
            syncTerrain,
            onResetRuntimeScalars: () => {
              shockwaveTimer = 0;
              manualWaterJetUntil = 0;
              slowMoState = { remainingSec: 0, durationSec: 1.25, timeScale: 1, targetPos: null };
              lastCrashSpot = null;
            },
            getProps: () => propsRef.current,
          });
        },
        resetRunVehicles: () => {
          resetRunVehiclesState({
            rigMap, dynMap, runDistMap, trafficAgentMap, fireStateMap, damageMap,
            vehicleDirtMap, lastPaintedDirtMap, carWashStateMap, activeWashBayIds,
            getProps: () => propsRef.current,
          });
        },
        repairActiveVehicle: vehicleInteraction.repairActiveVehicle,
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
        switchActiveVehicle: vehicleInteraction.switchActiveVehicle,
        enterOrExitVehicle: vehicleInteraction.enterOrExitVehicle,
        toggleTrailerHitch: vehicleInteraction.toggleTrailerHitch,
        startVideoRecording: (aspect, resolution = '1080p', customName, preferredFormat = 'mp4') =>
          recordingController ? recordingController.startVideoRecording(aspect, resolution, customName, preferredFormat) : false,
        stopVideoRecording: () => {
          recordingController?.stopVideoRecording();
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

        stepAmbientObjects(
          { rigMap, dynMap, waterMesh, hashPhaseSeed, sampleWorldGround, getNaturalAnimEntry },
          cur, objs, activeControlId, activeBiomeWaterBaseY, naturalFrameTick, dt, clockElapsed,
        );

        const {
          triggerTreeTopple,
          triggerBorderTreeTopple,
          triggerWorldBillboardSmash,
          triggerAdBillboardSmash,
          triggerStudioPropSmash,
          applyTerrainCraterAt,
        } = createDestructibleTriggers({
          rigMap, treeToppleMap, worldBillboardSmash, studioPropSmash, neonPlanks,
          countingTowerGroup, birthdayGroup, terrainMesh,
          hasCustomMap: () => Boolean(customMapGroup),
          getTerrainBaseHeights: () => terrainBaseHeights,
          getActiveAdModeKey: () => activeAdModeKey,
          getClockElapsed: () => clockElapsed,
          getProps: () => propsRef.current,
          spawnBurst, realisticVfx, weaponFx,
        });

        const { collideActorWithWorldProps, blastWorldProps } = createWorldPropCollision({
          borderTrunks,
          getBorderTrees: () => perimeterTrees.getBorderTrees(),
          neonPlanks, worldBillboardSmash, adBillboardEntries,
          countingTowerGroup, birthdayGroup, studioPropSmash,
          rescueGroup, strandedRig, rescuerRig,
          triggerBorderTreeTopple, triggerWorldBillboardSmash, triggerAdBillboardSmash, triggerStudioPropSmash,
        });

        const triggerSmashLaunch = (
          oid: string,
          nx: number,
          nz: number,
          impactSpd: number,
          isHeavy: boolean,
          triggerEdu = false,
        ) =>
          triggerSmashLaunchImpl(
            {
              rigMap, smashFlyMap, brokenSet,
              getClockElapsed: () => clockElapsed,
              getProps: () => propsRef.current,
              sampleWorldGround, spawnBurst, triggerPartyEffects, realisticVfx,
            },
            objs, oid, nx, nz, impactSpd, isHeavy, triggerEdu,
          );

        const {
          handleColorTunnelPass,
          handleColorGaragePass,
          triggerDominoHit,
          handlePlaygroundInteraction,
        } = createPlaygroundTriggers({
          tunnelCooldownMap, garageCooldownMap, trampolineCooldownMap,
          wobbleBridgeMap, swingGateMap, trampolineBounceMap,
          actorAirHopMap, dominoFallMap, squashMap,
          getClockElapsed: () => clockElapsed,
          getProps: () => propsRef.current,
          spawnBurst, triggerPartyEffects,
        });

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
          stepRobloxWalkPose(
            {
              rigMap, robloxWalkPhaseMap, robloxRecoilUntilMap, robloxPunchUntilMap,
              ninjaSlashMap, ninjaLeapMap, getNaturalAnimEntry,
            },
            rig, id, speedAbs, celebrating, isNinjaPose, naturalFrameTick, dt, clockElapsed,
          );
        };

        const spState = {
          spellingElapsed, spellingSmoothYaw, spellingYawInit, spellingLastTrailDust,
          spellingLastHitCount, spellingCelebrated, spellingLastHudEmit, riderCelebrateTimer,
          cameraShake, spellingActiveNow: false, spellingZoomFactor: 0,
          spellingFocusEntry: null as { rig: ModelRig; meta: SceneObject } | null,
          spellingEngineCandidate: null as EngineAudioCandidate | null,
        };
        stepSpellingTrack(
          {
            rigMap, dynMap, waterMesh, spellingGuideArrows, spellingLetterRigs, spellingBlastedSet,
            birthdayGroup, hashPhaseSeed, sampleWorldGround, animateRobloxWalkPose, spawnBurst,
            getSpellingTargetRing: () => spellingTargetRing,
            getSpellingLayout: () => spellingLayout,
            getSpellingBuildKey: () => spellingBuildKey,
            getSpellingWordIdx: () => spellingWordIdx,
            getSpellingWordsCount: () => spellingWordsCount,
            getLatestProps: () => propsRef.current,
            rebuildSpellingLane, clearSpellingScene, triggerPartyEffects, triggerGrandFireworks,
          },
          spState, cur, objs, activeModeProfile.id, activeControlId, activeBiomeWaterBaseY, dt, clockElapsed,
        );
        spellingElapsed = spState.spellingElapsed;
        spellingSmoothYaw = spState.spellingSmoothYaw;
        spellingYawInit = spState.spellingYawInit;
        spellingLastTrailDust = spState.spellingLastTrailDust;
        spellingLastHitCount = spState.spellingLastHitCount;
        spellingCelebrated = spState.spellingCelebrated;
        spellingLastHudEmit = spState.spellingLastHudEmit;
        riderCelebrateTimer = spState.riderCelebrateTimer;
        cameraShake = spState.cameraShake;
        const spellingZoomFactor = spState.spellingZoomFactor;
        const spellingActiveNow = spState.spellingActiveNow;
        const spellingFocusEntry: { rig: ModelRig; meta: SceneObject } | null = spState.spellingFocusEntry;
        const spellingEngineCandidate = spState.spellingEngineCandidate;
        const autoRunEngineMovers: EngineAudioCandidate[] = [];
        let manualEngineCandidate: EngineAudioCandidate | null = null;

        // Reset RUN path distance whenever RUN transitions from stopped -> active so it ALWAYS starts at Waypoint #1!
        if (cur.runSettings.active && !prevRunActive) {
          runDistMap.clear();
          const tourObj = resolveTourMainActor(cur.objects, cur.spelling?.tourActorId);
          if (tourObj && rigMap.has(tourObj.id) && cur.spelling?.tourActorId) {
            activeControlId = tourObj.id;
          }
        }
        prevRunActive = cur.runSettings.active;

        const qState = { activeControlId, quizHitSentForId };
        const quizAutoActiveNow = stepQuizAutoSeekFrame(
          {
            rigMap, dynMap, knockbackMap, waterMesh, hashPhaseSeed, sampleWorldGround,
            getChassisState, animateRobloxWalkPose, triggerSmashLaunch, spawnBurst, triggerPartyEffects,
          },
          qState, cur, objs, activeModeProfile.id, spellingActiveNow, activeBiomeWaterBaseY,
          boundsHalf, dt, clockElapsed, autoRunEngineMovers,
        );
        activeControlId = qState.activeControlId;
        quizHitSentForId = qState.quizHitSentForId;

        if (!spellingActiveNow && !quizAutoActiveNow && cur.runSettings.active && !cur.runSettings.paused) {
          stepRunWaypoints(
            {
              rigMap, dynMap, paintTunnelStateMap, runSmoothSpeedMap, runSmoothYawMap, runDistMap,
              brokenSet, smashFlyMap, weaponCooldownMap, robloxRunTargetCooldownMap, robloxRecoilUntilMap,
              ninjaSlashMap, waterMesh, weaponFx, realisticVfx, hashPhaseSeed, sampleWorldGround,
              getChassisState, animateRobloxWalkPose, triggerSmashLaunch,
            },
            cur, objs, activeBiomeWaterBaseY, dt, clockElapsed, autoRunEngineMovers,
          );
          const rcState = { gateCount };
          stepRunCollisions(
            {
              rigMap, brokenSet, smashFlyMap, treeToppleMap, gateCooldownMap, ballVelMap,
              ballVoiceCooldownMap, knockbackMap, realisticVfx, weaponFx, handleColorTunnelPass,
              handleColorGaragePass, handlePlaygroundInteraction, triggerTreeTopple,
              triggerSmashLaunch, collideActorWithWorldProps, spawnBurst, triggerPartyEffects,
            },
            rcState, cur, clockElapsed,
          );
          gateCount = rcState.gateCount;
        }

        // Main vehicle ID used to restrict camera shake strictly to main vehicle crashes
        const primaryVehicleId =
          cur.objects.find((o) => o.isMainVehicle)?.id ?? null;

        const applyVehicleFireDamage = (vid: string, deltaDmg: number) => {
          const fcState = { scorchIdx, debrisIdx, lastCrashSpot, shockwaveTimer, cameraShake, slowMoState };
          applyVehicleFireDamageTick(
            {
              rigMap, dynMap, fireStateMap, damageMap, actorAirHopMap,
              scorchPool, debrisPool, shockwaveMesh, camera, realisticVfx,
              sampleWorldGround,
              getClockElapsed: () => clockElapsed,
              getProps: () => propsRef.current,
            },
            fcState, objs, primaryVehicleId, vid, deltaDmg,
          );
          scorchIdx = fcState.scorchIdx;
          debrisIdx = fcState.debrisIdx;
          lastCrashSpot = fcState.lastCrashSpot;
          shockwaveTimer = fcState.shockwaveTimer;
          cameraShake = fcState.cameraShake;
          slowMoState = fcState.slowMoState;
        };

        const spawnCrashDebris = (pos: THREE.Vector3, count: number, colorHex: string) => {
          const dState = { debrisIdx };
          spawnCrashDebrisPool(debrisPool, dState, pos, count, colorHex);
          debrisIdx = dState.debrisIdx;
        };

        stepAmbientSkyAndRoles(
          {
            waterMesh, cloudDeckGroup, nightSkyGroup, starPoints,
            auroraGroup, auroraMats, fireflyPoints, fireflyGeo,
            fireflyCount, fireflyBase, primaryRoleRing, secondaryRoleRing, rigMap,
          },
          cur.mode, cur.objects, activeBiomeWaterBaseY, activeBiomeWaveAmp, clockElapsed,
        );

        // Autonomous All-Vehicle Traffic Loop — STRICTLY gated by active JSON ModeProfile!
        const otherVehiclesMovePref = cur.runSettings.autoTraffic ?? true;
        const autoTrafficEnabled =
          activeModeProfile.world.autoTraffic &&
          otherVehiclesMovePref &&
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
          const tcDeps = {
            rigMap, dynMap, trafficAgentMap, brokenSet, smashFlyMap, treeToppleMap,
            ballVelMap, vehiclePairCrashCooldown, realisticVfx,
            handlePlaygroundInteraction, triggerTreeTopple, triggerSmashLaunch,
            collideActorWithWorldProps, spawnCrashDebris, applyVehicleFireDamage,
          };
          stepAutonomousTrafficMove(
            {
              rigMap, dynMap, trafficAgentMap, fireStateMap, damageMap,
              spellingHiddenIds, waterMesh, hashPhaseSeed, sampleWorldGround,
              getChassisState, animateRobloxWalkPose,
              onTrafficEntryMoved: spellingActiveNow
                ? undefined
                : (entry, id, prevDyn, speed) => stepTrafficPropCollision(tcDeps, entry, id, prevDyn, speed),
            },
            cur, objs, spellingActiveNow, spellingLayout, spellingFocusEntry,
            activeControlId, activeBiomeWaterBaseY, lastCrashSpot, boundsHalf, dt, clockElapsed,
          );
          if (!spellingActiveNow) {
            const tcState = { lastCrashSpot, cameraShake, slowMoState };
            stepTrafficVehiclePairCollisions(tcDeps, tcState, cur, primaryVehicleId, clockElapsed);
            lastCrashSpot = tcState.lastCrashSpot;
            cameraShake = tcState.cameraShake;
            slowMoState = tcState.slowMoState;
          }
        }

        stepLivingWorldRoam(
          {
            rigMap, dynMap, livingAgentMap, knockbackMap, smashFlyMap,
            spellingHiddenIds, brokenSet, waterMesh, hashPhaseSeed,
            sampleWorldGround, animateRobloxWalkPose,
          },
          cur, objs, spellingActiveNow, spellingLayout, spellingFocusEntry,
          activeControlId, activeBiomeWaterBaseY, boundsHalf, dt, clockElapsed,
        );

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

          const koDeps = {
            rigMap, battleRagdollMap, coverStateMap, brokenSet, weaponFx, realisticVfx, emitHitMarker,
          };
          const recordBattleKo = (
            targetMeta: SceneObject,
            targetId: string,
            shooterId: string,
            shooterName: string,
            koPos?: THREE.Vector3,
            wasSniperShot = false,
          ) => {
            const koState = {
              battleStats, battleKillSeq, battleKillFeed, battleLastKoAt, battleStreak,
              slowMoState, cameraShake, heroEvo,
            };
            recordBattleKoEvent(
              koDeps, koState, cur, battleCfg, heroId, battleHeroEntry, battleHeroWeaponId,
              battleStartElapsed, targetMeta, targetId, shooterId, shooterName, koPos, wasSniperShot, clockElapsed,
            );
            battleKillSeq = koState.battleKillSeq;
            battleKillFeed = koState.battleKillFeed;
            battleLastKoAt = koState.battleLastKoAt;
            battleStreak = koState.battleStreak;
            slowMoState = koState.slowMoState;
            cameraShake = koState.cameraShake;
            heroEvo = koState.heroEvo;
          };

          const damageArenaCover = (coverId: string, amount: number, shooterId: string) => {
            const koState = {
              battleStats, battleKillSeq, battleKillFeed, battleLastKoAt, battleStreak,
              slowMoState, cameraShake, heroEvo,
            };
            applyArenaCoverDamage(koDeps, koState, cur, battleCfg, heroId, coverId, amount, shooterId);
            heroEvo = koState.heroEvo;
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
            const bxState = { cameraShake };
            detonateBattleExplosiveBarrel(
              {
                rigMap, battleAgentMap, detonatedBarrelIds, brokenSet, camera, realisticVfx, weaponFx,
                getHpScale, recordBattleKo, emitHitMarker, damageArenaCover, applyVehicleFireDamage,
              },
              bxState, cur, heroId, barrelId, shooterId, clockElapsed, depth,
            );
            cameraShake = bxState.cameraShake;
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

          const bhaState = { battleHookDone, cameraShake, activeAirDrop, battleNextAirDropAt };
          stepBattleHookAuraAndAirDrop(
            {
              heroAuraMat, heroAuraRing, airDropGroup, adCrate, adCrateMat,
              adCanopy, adBeaconRing, adBeaconMat, battleAgentMap,
              realisticVfx, weaponFx, sampleWorldGround, emitHitMarker,
            },
            bhaState, cur, objs, battleCfg, battleHeroEntry, heroId, heroEvo,
            battleEffectiveCamPreset, battleStartElapsed, battleHookTriggerAt, arenaLimit, dt, clockElapsed,
          );
          battleHookDone = bhaState.battleHookDone;
          cameraShake = bhaState.cameraShake;
          activeAirDrop = bhaState.activeAirDrop;
          battleNextAirDropAt = bhaState.battleNextAirDropAt;

          const asState = { battleNextAirstrikeAt, cameraShake, scorchIdx };
          stepBattleAirstrikes(
            {
              airstrikes, rigMap, battleAgentMap, detonatedBarrelIds, scorchPool,
              camera, realisticVfx, weaponFx, sampleWorldGround, applyTerrainCraterAt,
              blastWorldProps, detonateExplosiveBarrel, getHpScale, recordBattleKo,
              triggerTreeTopple, triggerSmashLaunch,
            },
            asState, cur, objs, battleCfg, combatantEntries, battleHeroEntry, heroId, arenaLimit, dt, clockElapsed,
          );
          battleNextAirstrikeAt = asState.battleNextAirstrikeAt;
          cameraShake = asState.cameraShake;
          scorchIdx = asState.scorchIdx;

          // Battle v4: Decay combo timer safely without dropping weapon evolution level
          if (battleCfg.comboEvolution !== false) {
            heroEvo = stepHeroEvolution(heroEvo, dt);
          }

          const btState = { activeBossTelegraph, battleLastTelegraphAt, cameraShake };
          stepBossTelegraphs(
            {
              rigMap, battleAgentMap, bossSummonedIds, detonatedBarrelIds,
              teleRingMesh, teleRingMat, teleFillMesh, teleFillMat, teleLaneMesh, teleLaneMat,
              weaponFx, realisticVfx, sampleWorldGround, damageArenaCover, detonateExplosiveBarrel,
              getHpScale, recordBattleKo,
            },
            btState, cur, objs, battleCfg, combatantEntries, battleHeroEntry, heroId, battleStartElapsed, clockElapsed,
          );
          activeBossTelegraph = btState.activeBossTelegraph;
          battleLastTelegraphAt = btState.battleLastTelegraphAt;
          cameraShake = btState.cameraShake;

          const ddState = { derbyRingRadiusLive, lastRamHighlightAt, lastMeleeParryAt, slowMoState, cameraShake };
          stepBattleDerbyAndDuel(
            {
              derbyRingMesh, derbyRingMat, derbyWallMesh, derbyAnchor, dynMap, battleAgentMap,
              ninjaSlashMap, ninjaLeapMap, realisticVfx, weaponFx, sampleWorldGround, getHpScale, recordBattleKo,
            },
            ddState, cur, objs, battleCfg, combatantEntries, heroId, battleStartElapsed, arenaLimit, dt, clockElapsed,
          );
          derbyRingRadiusLive = ddState.derbyRingRadiusLive;
          lastRamHighlightAt = ddState.lastRamHighlightAt;
          lastMeleeParryAt = ddState.lastMeleeParryAt;
          slowMoState = ddState.slowMoState;
          cameraShake = ddState.cameraShake;

          const kothState = { kothNeedsAnchor, kothZone, heroEvo };
          stepBattleKoth(
            {
              kothGroup, kothMat, kothDiscMat, kothBeamMat, battleAgentMap, battleStats,
              weaponFx, realisticVfx, sampleWorldGround,
            },
            kothState, cur, objs, battleCfg, combatantEntries, battleHeroEntry, heroId, arenaLimit, dt, clockElapsed,
          );
          kothNeedsAnchor = kothState.kothNeedsAnchor;
          kothZone = kothState.kothZone;
          heroEvo = kothState.heroEvo;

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

        stepAntiStuckAndDayNight(
          { scene, sun, hemi, rigMap, dynMap, stuckTimerMap, runDistMap, sampleWorldGround },
          cur, objs, boundsHalf, dt, clockElapsed,
        );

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
              const pcState = { cameraShake };
              nextState = stepPlayerCharacter(
                {
                  rigMap, dynMap, damageMap, ninjaLeapMap, knockbackMap, ballVelMap,
                  realisticVfx, weaponFx, keys,
                  consumePendingSpaceJump: () => keyboardCtrl.consumePendingSpaceJump(),
                  hashPhaseSeed, sampleWorldGround, animateRobloxWalkPose, spawnBurst,
                  triggerTreeTopple, triggerSmashLaunch, blastWorldProps,
                },
                pcState, cur, objs, activeEntry, ds, input, boundsHalf, dt, clockElapsed,
              );
              cameraShake = pcState.cameraShake;
            } else {
              nextState = stepVehicleKinematics(ds, input, activeEntry.meta.maxSpeed, dt, boundsHalf);
              const nyRaw = sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
              const isBoatOnWater =
                activeEntry.meta.assetId === 'kapal_laut' &&
                waterMesh.visible &&
                nyRaw < activeBiomeWaterBaseY;
              const targetGroundY = isBoatOnWater ? activeBiomeWaterBaseY - 0.12 : nyRaw;
              const wantVehJump = keyboardCtrl.consumePendingSpaceJump() || keys.has('Space');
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
            const pvState = {
              tireBurstTickAt, skidTickAt, skidIdx, lastSampleRecord,
              activeBasePitch, activeBaseRoll, manualEngineCandidate,
            };
            stepPlayerVehiclePoseLightsAndFx(
              { damageMap, waterMesh, skidPool, realisticVfx, hashPhaseSeed, sampleWorldGround, getChassisState },
              pvState, cur, objs, activeEntry, nextState, input, isAircraft, isVehicle, isCharacter,
              isRecordingLayer, layerStartElapsed, layerFrames, dt, clockElapsed,
            );
            tireBurstTickAt = pvState.tireBurstTickAt;
            skidTickAt = pvState.skidTickAt;
            skidIdx = pvState.skidIdx;
            lastSampleRecord = pvState.lastSampleRecord;
            activeBasePitch = pvState.activeBasePitch;
            activeBaseRoll = pvState.activeBaseRoll;
            manualEngineCandidate = pvState.manualEngineCandidate;

            const pColState = { gateCount, cameraShake, lastSolidBounceAt };
            stepPlayerCollisions(
              {
                rigMap, dynMap, brokenSet, smashFlyMap, treeToppleMap, gateCooldownMap,
                robloxPunchCooldownMap, robloxPunchUntilMap, ballVelMap, ballVoiceCooldownMap,
                knockbackMap, realisticVfx, handleColorTunnelPass, handleColorGaragePass,
                handlePlaygroundInteraction, triggerTreeTopple, triggerSmashLaunch,
                applyVehicleFireDamage, collideActorWithWorldProps, spawnBurst, triggerPartyEffects,
              },
              pColState, cur, activeEntry, nextState, primaryVehicleId, isAircraft, isVehicle, clockElapsed,
            );
            gateCount = pColState.gateCount;
            cameraShake = pColState.cameraShake;
            lastSolidBounceAt = pColState.lastSolidBounceAt;
          }

          const tpRes = stepTrailersAndPrompts(
            { rigMap, dynMap, hashPhaseSeed, getChassisState },
            cur, activeEntry, isCharacter, isVehicle, isAircraft, driverCharacterId, dt, clockElapsed,
          );
          canEnterName = tpRes.canEnterName;
          canExitName = tpRes.canExitName;
          canHitch = tpRes.canHitch;
          isHitched = tpRes.isHitched;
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
          const isShortFrame = cur.recordAspect === '9:16' || isShortRecording();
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
          const isShortFrame = cur.recordAspect === '9:16' || isShortRecording();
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
            const isShortLive = cur.recordAspect === '9:16' || isShortRecording();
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
        } else {
          const pcState = {
            smoothedLookReady,
            topFogBoosted,
            cockpitHiddenId,
            frameAdZoomBlocked: _frameAdZoomBlocked,
            frameBaseLookReady: _frameBaseLookReady,
          };
          stepPlayOrEditorCamera(
            {
              scene, camera, controls, sniperSightLine,
              fwdVec: _fwd, rightVec: _right, camDesired: _camDesired,
              lookTarget: _lookTarget, smoothedLookTarget: _smoothedLookTarget,
              frameBaseLook: _frameBaseLook, restoreCockpitHidden,
              sampleWorldGround, isShortRecording,
            },
            pcState, cur, objs, activeEntry, activeBoothCameraInfo,
            adZoomOrbitDragging, pointerCtrl.isDraggingObject() || pointerCtrl.isBrushingTerrain(),
            dt, clockElapsed,
          );
          smoothedLookReady = pcState.smoothedLookReady;
          topFogBoosted = pcState.topFogBoosted;
          cockpitHiddenId = pcState.cockpitHiddenId;
          _frameAdZoomBlocked = pcState.frameAdZoomBlocked;
          _frameBaseLookReady = pcState.frameBaseLookReady;
        }

        const azState = { adZoomState, adZoomSavedFov, adZoomApplied };
        stepAdZoomPass(
          {
            camera, adBillboardEntries, frameBaseLook: _frameBaseLook,
            adZoomCamPos: _adZoomCamPos, adZoomLookAt: _adZoomLookAt,
            adZoomSavedPos, adZoomSavedLook, adZoomBlendedLook: _adZoomBlendedLook,
            sampleWorldGround, isShortRecording,
          },
          azState, cur, objs, battleActiveNow, battleHeroEntry, activeEntry,
          _frameAdZoomBlocked, _frameBaseLookReady, clockElapsed,
        );
        adZoomState = azState.adZoomState;
        adZoomSavedFov = azState.adZoomSavedFov;
        adZoomApplied = azState.adZoomApplied;

        stepSmashedPropsAndTrees(
          {
            rigMap, ballVelMap, smashFlyMap, brokenHomeMap, brokenSet, brokenAtMap,
            treeToppleMap, worldBillboardSmash, studioPropSmash, adBillboardEntries,
            neonPlanks, countingTowerGroup, birthdayGroup, borderTrunks, borderCrowns,
            getBorderTrees: () => perimeterTrees.getBorderTrees(),
            isBorderDirty: () => perimeterTrees.isDirty(),
            clearBorderDirty: () => perimeterTrees.clearDirty(),
            applyBorderTreeInstance,
            sampleWorldGround,
            spawnBurst,
            onPlayPop: () => cur.audioEngine.playPop(),
          },
          cur.terrain, objs, boundsHalf, dt, clockElapsed,
          activeModeProfile.id === 'edu_counting_drop',
          Boolean(cur.birthdaySettings?.active),
        );

        stepAdProofOfPlaySampler(
          adBillboardEntries, camera, cur.terrain, activeAdModeKey,
          activeAdVideoFormat, proofStore, _proofCorner, adProofState, clockElapsed,
        );

        const pgState = { lastWashAmbientAt, lastPaintAmbientAt };
        stepPlaygroundPhysics(
          {
            rigMap, dynMap, actorAirHopMap, squashMap, wobbleBridgeMap, swingGateMap,
            trampolineBounceMap, dominoFallMap, activeWashBayIds, activePaintTunnelIds,
            waterMesh, camera, realisticVfx, sampleWorldGround, spawnBurst, triggerDominoHit,
          },
          pgState, cur.terrain, objs, activeBiomeWaterBaseY, dt, clockElapsed,
        );
        lastWashAmbientAt = pgState.lastWashAmbientAt;
        lastPaintAmbientAt = pgState.lastPaintAmbientAt;

        const vdState = { fireFlameTickAt, fireCrackleAt, shockwaveTimer };
        stepVehicleDamageAndPools(
          {
            rigMap, dynMap, knockbackMap, fireStateMap, damageMap, actorAirHopMap,
            waterMesh, fireLights, shockwaveMesh, shockwaveMat,
            scorchPool, skidPool, debrisPool, realisticVfx, weaponFx,
            sampleWorldGround,
            onPlayFireCrackle: () => cur.audioEngine.playFireCrackle(),
          },
          vdState, cur.terrain, objs, activeBiomeWaterBaseY, boundsHalf, dt, clockElapsed,
        );
        fireFlameTickAt = vdState.fireFlameTickAt;
        fireCrackleAt = vdState.fireCrackleAt;
        shockwaveTimer = vdState.shockwaveTimer;

        const projState = {
          scorchIdx, battleLastKoAt, battleLastHitMarkerAt, slowMoState, cameraShake, heroEvo,
        };
        stepProjectiles(
          {
            rigMap, dynMap, battleAgentMap, battleStats, detonatedBarrelIds, brokenSet,
            coverStateMap, fireStateMap, ballVelMap, knockbackMap, smashFlyMap,
            borderTrunks, getBorderTrees: () => perimeterTrees.getBorderTrees(),
            worldBillboardSmash, neonPlanks, adBillboardEntries, countingTowerGroup,
            birthdayGroup, studioPropSmash, scorchPool, camera, realisticVfx, weaponFx,
            sampleWorldGround, spawnBurst, applyVehicleFireDamage, triggerTreeTopple,
            triggerBorderTreeTopple, triggerWorldBillboardSmash, triggerAdBillboardSmash,
            triggerStudioPropSmash, triggerSmashLaunch, applyTerrainCraterAt, blastWorldProps,
          },
          projState, cur, objs, primaryVehicleId, battleHeroId, battleActiveNow, battleCfg, dt, clockElapsed,
        );
        scorchIdx = projState.scorchIdx;
        battleLastKoAt = projState.battleLastKoAt;
        battleLastHitMarkerAt = projState.battleLastHitMarkerAt;
        slowMoState = projState.slowMoState;
        cameraShake = projState.cameraShake;
        heroEvo = projState.heroEvo;

        const emRes = stepEmergencyVehicles(
          {
            rigMap, dynMap, damageMap, fireStateMap, realisticVfx,
            manualWaterJetOrigin, manualWaterJetTarget,
          },
          cur, activeModeProfile, activeControlId, lastCrashSpot,
          manualWaterJetUntil, waterSprayTickAt, dt, clockElapsed,
        );
        let anyWaterJetActive = emRes.anyWaterJetActive;
        waterSprayTickAt = emRes.waterSprayTickAt;

        activeWashBayIds.clear();
        activePaintTunnelIds.clear();
        const mudPuddles: FacilityEntry[] = [];
        const washBays: FacilityEntry[] = [];
        const paintTunnels: PaintTunnelEntry[] = [];
        rigMap.forEach((e, oid) => {
          if (!e.rig.root.visible || brokenSet.has(oid)) return;
          if (e.meta.assetId === 'mud_puddle') mudPuddles.push({ id: oid, entry: e });
          else if (e.meta.assetId === 'foam_car_wash') washBays.push({ id: oid, entry: e });
          else if (e.meta.assetId === 'color_tunnel') {
            const spec = parsePaintTunnelSpec(e.meta.decalText);
            if (spec) paintTunnels.push({ id: oid, spec, entry: e });
          }
        });

        activeBoothCameraInfo = stepPaintTunnels(
          {
            rigMap, brokenSet, paintTunnelStateMap, boothCooldownMap,
            activePaintTunnelIds, squashMap, realisticVfx, spawnBurst,
          },
          cur, paintTunnels, dt, clockElapsed,
        );

        const mcwState = { lastWashFxAt, lastMudSplashAt, lastWashSoundAt, anyWaterJetActive };
        stepMudAndCarWash(
          {
            rigMap, dynMap, brokenSet, damageMap, fireStateMap, carWashStateMap,
            vehicleDirtMap, lastPaintedDirtMap, activeWashBayIds, squashMap, realisticVfx,
          },
          mcwState, cur, mudPuddles, washBays, dt, clockElapsed,
        );
        lastWashFxAt = mcwState.lastWashFxAt;
        lastMudSplashAt = mcwState.lastMudSplashAt;
        lastWashSoundAt = mcwState.lastWashSoundAt;
        anyWaterJetActive = mcwState.anyWaterJetActive;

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

        layerReplayElapsed = stepFrameOverlays(
          {
            ghostsGroup, ghostRigs, particles, bubbles, partyState,
            rainbowMats, rainbowGroup, rigMap, quizBeaconGroup, quizRing, quizDiamond,
          },
          cur.recordedLayers, cur.mode, cur.quizTargetId, layerReplayElapsed, dt, clockElapsed,
        );

        stepCartoonEyesAndSquash(
          rigMap, eyeRigMap, attachCartoonEyes, squashMap, damageMap,
          Boolean(cur.cartoonEyes), Boolean(cur.hornPressed), activeControlId, dt, clockElapsed,
        );

        const wantCount = activeModeProfile.id === 'edu_counting_drop';
        const wantRescue = activeModeProfile.id === 'edu_rescue';
        const eduSt = { countingState, rescueElapsed, lastRescueAct };
        stepEduStages(
          {
            countingTowerGroup, countingBalls, studioPropSmash,
            rescueGroup, strandedRig, rescuerRig, rescueBeacon, winchLine,
            sampleWorldGround, triggerPartyEffects,
          },
          eduSt, cur, objs, wantCount, wantRescue, dt, clockElapsed,
        );
        countingState = eduSt.countingState;
        rescueElapsed = eduSt.rescueElapsed;
        lastRescueAct = eduSt.lastRescueAct;

        const gsPlan = activeModeProfile.id === 'edu_guess_sound' ? (cur.guessSoundPlan ?? null) : null;
        const gsSt = {
          machine: guessSoundMachine,
          boundSeq: guessSoundBoundSeq,
          lastHudPushAt: guessSoundLastHudPushAt,
          countdownVal: guessSoundCountdownVal,
        };
        stepGuessSoundStage(
          {
            stage: guessSoundStage, camera, controls,
            camPosTarget: gsCamPosTarget, camLookTarget: gsCamLookTarget,
            syncAdBillboards: (f) => syncAdBillboards(f),
            triggerPartyEffects,
          },
          gsSt, cur, gsPlan, dt, clockElapsed,
        );
        guessSoundMachine = gsSt.machine;
        guessSoundBoundSeq = gsSt.boundSeq;
        guessSoundLastHudPushAt = gsSt.lastHudPushAt;
        guessSoundCountdownVal = gsSt.countdownVal;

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

        const bmState = { lastCakeTextKey, lastCakeColor, riderCelebrateTimer };
        stepBirthdayMascotAndFireworks(
          {
            birthdayGroup, cakeRig, topperGroup, redrawBirthdayCakeText, partyBalloons,
            studioPropSmash, camera, riderGroup, riderHead, partyHatGroup,
            leftArmPivot, rightArmPivot, fireworks, queuedFireworks, launchFireworkBurst,
            sampleWorldGround,
          },
          bmState, cur, objs, spellingLayout, spellingFocusEntry ?? activeEntry, dt, clockElapsed,
        );
        lastCakeTextKey = bmState.lastCakeTextKey;
        lastCakeColor = bmState.lastCakeColor;
        riderCelebrateTimer = bmState.riderCelebrateTimer;

        const wnState = { appliedWeatherMode, lightningState };
        stepWeatherAndNeon(
          {
            scene, sun, hemi,
            weatherCount: WEATHER_COUNT, weatherSpeeds, weatherGeo, weatherMat, weatherPoints,
            rainStreakTex, softSnowTex, neonStageLight, neonPlanks, adBillboardEntries,
            syncVisual, syncAdBillboards,
          },
          wnState, cur, spellingLayout, dt, clockElapsed,
        );
        appliedWeatherMode = wnState.appliedWeatherMode;
        lightningState = wnState.lightningState;

        // Keep shadow frustum anchored near active object / camera target
        const focus = cur.mode === 'play' && activeEntry ? activeEntry.rig.root.position : controls.target;
        sun.target.position.set(focus.x, 0, focus.z);

        renderer.render(scene, camera);

        // Blit to offscreen record canvas using exact cover-crop so 9:16 NEVER squishes!
        const recState = recordingController?.getState();
        if (recState?.mediaRecorder && recState.mediaRecorder.state === 'recording' && recState.recordCtx && recState.recordCanvas) {
          const crop = computeCoverCrop(canvas.width, canvas.height, recState.recordCanvas.width, recState.recordCanvas.height);
          recState.recordCtx.drawImage(canvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, recState.recordCanvas.width, recState.recordCanvas.height);
          drawAllRecordOverlays(recState.recordCtx, recState.recordCanvas.width, recState.recordCanvas.height);
        }

        // Throttled HUD telemetry (~10Hz)
        if (now - lastHudEmit > 100) {
          lastHudEmit = now;
          emitHudTelemetry(
            { dynMap, brokenSet, damageMap, vehicleDirtMap, weaponCooldownMap, sampleWorldGround },
            cur, objs,
            { activeEntry, canEnterName, canExitName, driverCharacterId, canHitch, isHitched, gateCount, currentFps, clockElapsed },
          );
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
        pointerCtrl.dispose();
        canvas.removeEventListener('webglcontextlost', onContextLost);
        keyboardCtrl.dispose();
        controls.dispose();
        terrainGeo.dispose();
        terrainMat.dispose();
        terrainTex.map.dispose();
        terrainTex.bumpMap.dispose();
        contactShadowTex.dispose();
        waypointTexCache.dispose();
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
