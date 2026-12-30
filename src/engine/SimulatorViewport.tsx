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
} from '../sim/pluggable.ts';
import {
  getEcoConfig,
} from '../sim/edu.ts';
import {
  type SceneThemeEffect,
} from '../sim/studioPro.ts';
import {
  type CarWashState,
} from '../sim/carwash.ts';
import {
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
  type WeaponSpec,
} from '../sim/weapons.ts';
import {
  BATTLE_BOSS_MAX_HP_SCALE,
  BATTLE_GANK_MAX_HP_SCALE,
  BATTLE_MONSTER_MAX_HP_SCALE,
  computeBattleArenaLimit,
  computeBattleMovement,
  isGankMotorAsset,
  isMonsterAsset,
  type NinjaComboStep,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleDirectorAngle,
  type BattleDirectorState,
} from '../sim/battle.ts';
import {
  pickFallbackMainActor,
  pickPlayMainCharacter,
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
  type BattleKillFeedEntry,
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
  stepAircraftKinematics,
  stepGroundJump,
  stepVehicleKinematics,
  VEHICLE_JUMP_IMPULSE,
  type VehicleDynState,
} from '../sim/physics.ts';
import {
  createVehicleChassisState,
  type VehicleChassisState,
} from '../sim/vehicleDynamics.ts';
import {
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
import { fireActiveWeaponImpl } from './viewport/manualFireCore.ts';
import { fireBattleWeaponImpl } from './viewport/battleFireWeapon.ts';
import { stepBattleNinjaLeapImpact, stepBattleNinjaLeapStart } from './viewport/battleNinjaLeapStep.ts';
import { stepBattleCombatantPoseAndWeapon } from './viewport/battleCombatantPoseStep.ts';
import { emitBattleHudFrame } from './viewport/battleHudStep.ts';
import { resetBattleSessionStart, resetBattleSessionStop } from './viewport/battleSessionReset.ts';
import { stepBattleHeroAndZone } from './viewport/battleZoneAndDirector.ts';
import {
  applyBattleAgentRepelAndGround,
  collectBattleTargetCandidates,
  stepBattleAgentPrep,
} from './viewport/battleCombatantSetup.ts';
import { stepBattleCamera } from './viewport/battleCameraStep.ts';
import { stepLiveAutoCamera, stepSpellingCamera } from './viewport/liveAndSpellingCameraStep.ts';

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
          const mfState = {
            cameraShake,
            manualWaterJetUntil,
            manualWaterJetOrigin,
            manualWaterJetTarget,
            battleHeroLastShotAt,
          };
          fireActiveWeaponImpl(
            {
              camera, rigMap, dynMap, damageMap, fireStateMap, battleAgentMap, trafficAgentMap,
              realisticVfx, weaponFx, battleStats, weaponCooldownMap, robloxRecoilUntilMap,
              monsterSlamUntilMap, ninjaLeapMap, ninjaSlashMap, brokenSet,
            },
            mfState, propsRef.current, activeControlId, battleLockedTargetId, clockElapsed,
          );
          cameraShake = mfState.cameraShake;
          manualWaterJetUntil = mfState.manualWaterJetUntil;
          battleHeroLastShotAt = mfState.battleHeroLastShotAt;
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
        const battleResetDeps = {
          camera, rigMap, battleAgentMap, battleRepelVelMap, battleSmoothYMap, battleRagdollMap,
          monsterSlamUntilMap, bossSummonedIds, detonatedBarrelIds, coverStateMap, airDropGroup,
          heroAuraRing, airstrikes, sniperSightLine, teleRingMesh, teleFillMesh, teleLaneMesh,
          derbyRingMesh, derbyWallMesh, kothGroup, restoreSniperHiddenHero,
        };
        if (battleActiveNow && !battleWasActive) {
          const rs = {
            battleStats, battleHudEmitAt, battleCamInit, battleLastCamPreset, battleLastZoneKey,
            battleZoneCamAngle, battleDirectorStartAt, battleDirectorState, battleLastKoAt,
            battleWaveStartAt, battleWaveClearedPending, battleLastWaveNumber,
            battleActiveDirectorAngle, battleEffectiveCamPreset, battleHookDone,
            battleStartElapsed, battleNextAirDropAt, battleNextAirstrikeAt, battleChaseIdx,
            battleKillFeed, battleKillSeq, battleStreak, battleGhostHpPct, battleHeroWeaponId,
            battleHeroCooldownSec, battleHeroLastShotAt, battleChasePts, activeAirDrop, heroEvo,
            activeBossTelegraph, battleLastTelegraphAt, derbyRingRadiusLive, derbyAnchor,
            kothNeedsAnchor, battleLockedTargetId, battlePrevSniperTargetId,
          };
          resetBattleSessionStart(battleResetDeps, rs, cur, battleCfg, clockElapsed);
          battleHudEmitAt = rs.battleHudEmitAt; battleCamInit = rs.battleCamInit;
          battleLastCamPreset = rs.battleLastCamPreset; battleLastZoneKey = rs.battleLastZoneKey;
          battleZoneCamAngle = rs.battleZoneCamAngle; battleDirectorStartAt = rs.battleDirectorStartAt;
          battleDirectorState = rs.battleDirectorState; battleLastKoAt = rs.battleLastKoAt;
          battleWaveStartAt = rs.battleWaveStartAt; battleWaveClearedPending = rs.battleWaveClearedPending;
          battleLastWaveNumber = rs.battleLastWaveNumber; battleActiveDirectorAngle = rs.battleActiveDirectorAngle;
          battleEffectiveCamPreset = rs.battleEffectiveCamPreset; battleHookDone = rs.battleHookDone;
          battleStartElapsed = rs.battleStartElapsed; battleNextAirDropAt = rs.battleNextAirDropAt;
          battleNextAirstrikeAt = rs.battleNextAirstrikeAt; battleChaseIdx = rs.battleChaseIdx;
          battleKillFeed = rs.battleKillFeed; battleKillSeq = rs.battleKillSeq;
          battleStreak = rs.battleStreak; battleGhostHpPct = rs.battleGhostHpPct;
          battleHeroWeaponId = rs.battleHeroWeaponId; battleHeroCooldownSec = rs.battleHeroCooldownSec;
          battleHeroLastShotAt = rs.battleHeroLastShotAt; battleChasePts = rs.battleChasePts;
          activeAirDrop = rs.activeAirDrop; heroEvo = rs.heroEvo;
          activeBossTelegraph = rs.activeBossTelegraph; battleLastTelegraphAt = rs.battleLastTelegraphAt;
          derbyRingRadiusLive = rs.derbyRingRadiusLive; derbyAnchor = rs.derbyAnchor;
          kothNeedsAnchor = rs.kothNeedsAnchor;
        }
        if (!battleActiveNow && battleWasActive) {
          const rs = {
            battleStats, battleHudEmitAt, battleCamInit, battleLastCamPreset, battleLastZoneKey,
            battleZoneCamAngle, battleDirectorStartAt, battleDirectorState, battleLastKoAt,
            battleWaveStartAt, battleWaveClearedPending, battleLastWaveNumber,
            battleActiveDirectorAngle, battleEffectiveCamPreset, battleHookDone,
            battleStartElapsed, battleNextAirDropAt, battleNextAirstrikeAt, battleChaseIdx,
            battleKillFeed, battleKillSeq, battleStreak, battleGhostHpPct, battleHeroWeaponId,
            battleHeroCooldownSec, battleHeroLastShotAt, battleChasePts, activeAirDrop, heroEvo,
            activeBossTelegraph, battleLastTelegraphAt, derbyRingRadiusLive, derbyAnchor,
            kothNeedsAnchor, battleLockedTargetId, battlePrevSniperTargetId,
          };
          resetBattleSessionStop(battleResetDeps, rs, cur);
          battleCamInit = rs.battleCamInit; battleLastCamPreset = rs.battleLastCamPreset;
          battleLastZoneKey = rs.battleLastZoneKey; activeAirDrop = rs.activeAirDrop;
          battleLockedTargetId = rs.battleLockedTargetId; battlePrevSniperTargetId = rs.battlePrevSniperTargetId;
          activeBossTelegraph = rs.activeBossTelegraph; heroEvo = rs.heroEvo;
        }
        battleWasActive = battleActiveNow;

        let battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let battleHeroTargetEntry: { rig: ModelRig; meta: SceneObject } | null = null;
        let battleHeroId: string | null = null;
        if (battleActiveNow && battleCfg) {
          const arenaLimit = computeBattleArenaLimit(cur.terrain.size, battleCfg.wideSpread ?? true);
          const bzState = {
            activeControlId, boardedVehicleId, driverCharacterId,
            battleLastWaveNumber, battleWaveStartAt, battleWaveClearedPending,
            battleDirectorState, battleActiveDirectorAngle, battleEffectiveCamPreset,
            battleZoneCamAngle, battleLastZoneKey, battleCamInit, derbyAnchor, kothNeedsAnchor, battleStats,
          };
          const { combatantEntries, heroId, heroEntry, heroSniperActive } = stepBattleHeroAndZone(
            { rigMap, dynMap, battleAgentMap, detonatedBarrelIds, sampleWorldGround },
            bzState, cur, objs, battleCfg, battleLockedTargetId, battleDirectorStartAt, battleLastKoAt, dt, clockElapsed,
          );
          activeControlId = bzState.activeControlId; boardedVehicleId = bzState.boardedVehicleId;
          driverCharacterId = bzState.driverCharacterId; battleLastWaveNumber = bzState.battleLastWaveNumber;
          battleWaveStartAt = bzState.battleWaveStartAt; battleWaveClearedPending = bzState.battleWaveClearedPending;
          battleDirectorState = bzState.battleDirectorState; battleActiveDirectorAngle = bzState.battleActiveDirectorAngle;
          battleEffectiveCamPreset = bzState.battleEffectiveCamPreset; battleZoneCamAngle = bzState.battleZoneCamAngle;
          battleLastZoneKey = bzState.battleLastZoneKey; battleCamInit = bzState.battleCamInit;
          derbyAnchor = bzState.derbyAnchor; kothNeedsAnchor = bzState.kothNeedsAnchor;
          battleHeroId = heroId;
          battleHeroEntry = heroEntry;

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
            const bfwState = { cameraShake, manualWaterJetUntil, manualWaterJetOrigin, manualWaterJetTarget };
            fireBattleWeaponImpl(
              {
                camera, rigMap, battleAgentMap, fireStateMap, detonatedBarrelIds, robloxRecoilUntilMap,
                monsterSlamUntilMap, ninjaLeapMap, ninjaSlashMap, realisticVfx, weaponFx, battleStats,
                getHpScale, detonateExplosiveBarrel, recordBattleKo, emitHitMarker, applyVehicleFireDamage,
              },
              bfwState, cur, battleCfg, heroId, heroEvo, battleEffectiveCamPreset, clockElapsed,
              shooterId, shooter, spec, targetEntry, targetId,
            );
            cameraShake = bfwState.cameraShake;
            manualWaterJetUntil = bfwState.manualWaterJetUntil;
          };

          const bSetupDeps = {
            rigMap, battleAgentMap, fireStateMap, battleRagdollMap, battleRepelVelMap, battleSmoothYMap,
            realisticVfx, waterVisible: waterMesh.visible, activeBiomeWaterBaseY, sampleWorldGround, hashPhaseSeed,
          };
          const allCandidates = collectBattleTargetCandidates(bSetupDeps, heroId);
          let heroTargetName: string | null = null;
          const bCounters = { rivalAliveCount: 0, monsterAliveCount: 0, gankAliveCount: 0 };

          for (const [id, entry] of combatantEntries) {
            const bPrepState = { battleChaseIdx, battleHeroWeaponId, battleHeroCooldownSec };
            const prep = stepBattleAgentPrep(
              bSetupDeps, bPrepState, bCounters, cur, objs, battleCfg, allCandidates, battleChasePts,
              heroId, heroSniperActive, battleEffectiveCamPreset, arenaLimit, id, entry, dt, clockElapsed,
            );
            battleChaseIdx = bPrepState.battleChaseIdx;
            battleHeroWeaponId = bPrepState.battleHeroWeaponId;
            battleHeroCooldownSec = bPrepState.battleHeroCooldownSec;
            if (prep.skip || !prep.move) continue;
            const { agent, targetEntry, isHero, isMonster, isGank, isNinjaFighter, isHeroArchetype, shootRange, move } = prep;
            if (isHero && targetEntry) {
              heroTargetName = targetEntry.meta.name;
              battleHeroTargetEntry = targetEntry;
            }

            const ninjaLeapDeps = {
              camera, rigMap, battleAgentMap, ninjaLeapMap, detonatedBarrelIds, realisticVfx, weaponFx,
              getHpScale, recordBattleKo, emitHitMarker, applyVehicleFireDamage, detonateExplosiveBarrel, damageArenaCover,
            };
            const { activeNinjaLeap, ninjaLeapOffsetY, leapDashX, leapDashZ } = isNinjaFighter
              ? stepBattleNinjaLeapStart(ninjaLeapDeps, id, entry, targetEntry, agent.targetId, move.distToTarget, dt, clockElapsed)
              : { activeNinjaLeap: null, ninjaLeapOffsetY: 0, leapDashX: 0, leapDashZ: 0 };

            const { finalX, gy, finalZ, battleElev } = applyBattleAgentRepelAndGround(
              bSetupDeps, cur, objs, combatantEntries, id, entry, isNinjaFighter,
              move, leapDashX, leapDashZ, ninjaLeapOffsetY, arenaLimit, dt, clockElapsed,
            );

            if (isNinjaFighter && activeNinjaLeap) {
              const nliState = { cameraShake };
              stepBattleNinjaLeapImpact(
                ninjaLeapDeps, nliState, cur, battleCfg, combatantEntries, heroId, heroEvo,
                id, entry, isHero, activeNinjaLeap, finalX, gy, finalZ, move.rotationY, clockElapsed,
              );
              cameraShake = nliState.cameraShake;
            }

            const heroWepState = { battleHeroWeaponId, battleHeroCooldownSec, battleHeroLastShotAt };
            stepBattleCombatantPoseAndWeapon(
              { dynMap, monsterSlamUntilMap, realisticVfx, getChassisState, hashPhaseSeed, animateRobloxWalkPose, fireBattleWeapon },
              heroWepState, cur, battleCfg, heroEvo, id, entry, agent, targetEntry,
              isHero, heroSniperActive, isNinjaFighter, isHeroArchetype, isMonster, isGank,
              battleElev.isAirborne, finalX, battleElev.y, gy, finalZ, move, shootRange, dt, clockElapsed,
            );
            battleHeroWeaponId = heroWepState.battleHeroWeaponId;
            battleHeroCooldownSec = heroWepState.battleHeroCooldownSec;
            battleHeroLastShotAt = heroWepState.battleHeroLastShotAt;
          }
          const { rivalAliveCount, monsterAliveCount, gankAliveCount } = bCounters;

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

          const bhudState = { battleGhostHpPct, battleKillFeed, battleHudEmitAt, latestBattleOverlayHud };
          emitBattleHudFrame(
            { battleAgentMap, battleStats, battleStreak, airstrikes },
            bhudState, cur, battleCfg, combatantEntries, battleHeroEntry, battleHeroTargetEntry,
            heroId, heroTargetName, heroSniperActive, battleEffectiveCamPreset,
            battleHeroWeaponId, battleHeroCooldownSec, battleHeroLastShotAt, heroEvo, kothZone,
            activeAirDrop, Boolean(activeBossTelegraph), derbyRingRadiusLive,
            rivalAliveCount, monsterAliveCount, gankAliveCount, arenaLimit, dt, clockElapsed,
          );
          battleGhostHpPct = bhudState.battleGhostHpPct;
          battleKillFeed = bhudState.battleKillFeed;
          battleHudEmitAt = bhudState.battleHudEmitAt;
          latestBattleOverlayHud = bhudState.latestBattleOverlayHud;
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
        const camSharedDeps = {
          camera, controls, rigMap, fwdVec: _fwd, rightVec: _right, camDesired: _camDesired,
          lookTarget: _lookTarget, spellingCamLook, frameBaseLook: _frameBaseLook,
          sampleWorldGround, isShortRecording,
        };
        if (spellingActiveNow && spellingFocusEntry) {
          const scState = { spellingCamInit, frameAdZoomBlocked: _frameAdZoomBlocked };
          stepSpellingCamera(camSharedDeps, scState, cur, objs, spellingFocusEntry, spellingZoomFactor, spellingWordIdx, dt, clockElapsed);
          spellingCamInit = scState.spellingCamInit;
          _frameAdZoomBlocked = scState.frameAdZoomBlocked;
        } else if (battleActiveNow && battleHeroEntry && cur.cameraMode !== 'orbit') {
          const bcState = {
            battleHeroHiddenForSniperId, battlePrevSniperTargetId, battleLockedTargetId,
            battleCamInit, battleLastCamPreset,
            frameBaseLookReady: _frameBaseLookReady, frameAdZoomBlocked: _frameAdZoomBlocked,
          };
          stepBattleCamera(
            { ...camSharedDeps, scene, sniperSightLine, sniperSightGeo, battleCamLook, restoreSniperHiddenHero },
            bcState, cur, objs, battleCfg, battleHeroEntry, battleHeroTargetEntry,
            battleEffectiveCamPreset, battleActiveDirectorAngle, battleZoneCamAngle, dt,
          );
          battleHeroHiddenForSniperId = bcState.battleHeroHiddenForSniperId;
          battlePrevSniperTargetId = bcState.battlePrevSniperTargetId;
          battleLockedTargetId = bcState.battleLockedTargetId;
          battleCamInit = bcState.battleCamInit;
          battleLastCamPreset = bcState.battleLastCamPreset;
          _frameBaseLookReady = bcState.frameBaseLookReady;
          _frameAdZoomBlocked = bcState.frameAdZoomBlocked;
        } else if (live?.active && live.autoCamera) {
          const lcState = { lastAutoFocusId, frameBaseLookReady: _frameBaseLookReady };
          stepLiveAutoCamera(camSharedDeps, lcState, cur, objs, live.camIntervalSec, dt, clockElapsed);
          lastAutoFocusId = lcState.lastAutoFocusId;
          _frameBaseLookReady = lcState.frameBaseLookReady;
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
