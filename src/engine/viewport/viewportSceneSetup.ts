import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createColorTunnelStage } from '../colorTunnel3d.ts';
import { createGarageMatchStage } from '../garageMatch3d.ts';
import { createConvoyOrderStage } from '../convoyOrder3d.ts';
import { createTourMomentsStage } from '../tourMoments3d.ts';
import { createGuessSoundStage } from '../guessSound3d.ts';
import { createShadowQuizStage } from '../shadowQuiz3d.ts';
import { createCrashRaceStage } from '../crashRace3d.ts';
import { createEscapeRunStage } from '../escapeRun3d.ts';
import { createTugOfWarStage } from '../tugOfWar3d.ts';
import { createDominoChainStage } from '../dominoChain3d.ts';
import { createSqueezeGateStage } from '../squeezeGate3d.ts';
import { createFragileBridgeStage } from '../fragileBridge3d.ts';
import { createRescueTeamStage } from '../rescueTeam3d.ts';
import { createTerrainDetailTexture } from '../proceduralTextures.ts';
import { createRealisticVfxSystem } from '../realisticFx.ts';
import { createWeaponVisualSystem } from '../weaponFx.ts';
import { createBattleArenaProps } from './battleArenaProps.ts';
import { createBirthdayCakeRig } from './birthdayCakeRig.ts';
import { createEduStageProps } from './eduStageProps.ts';
import { createMascotAndFireworks } from './mascotAndFireworks.ts';
import { createPerimeterTrees } from './perimeterTrees.ts';
import type { RecordingControllerHandle } from './recordingController.ts';
import { createSelectionAndQuizRings } from './selectionAndQuizRings.ts';
import { createSkyAtmosphere } from './skyAtmosphere.ts';
import { detectSoftwareWebGL, type SimulatorViewportProps } from './types.ts';
import { createVfxPools } from './vfxPools.ts';
import { createWaypointTextureCache } from './waypointTexture.ts';
import { createWeatherAndNeonSetup } from './weatherAndNeonSetup.ts';

export function createViewportScene(
  container: HTMLDivElement,
  getProps: () => SimulatorViewportProps,
  getRecordingController: () => RecordingControllerHandle | null,
) {
  const initProps = getProps();
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
  } catch {
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
        preserveDrawingBuffer: true,
      });
    } catch (err) {
      throw new Error(
        `Browser atau GPU tidak mendukung WebGL (${err instanceof Error ? err.message : 'context gagal dibuat'}).`,
      );
    }
  }
  const isSoftwareGl = detectSoftwareWebGL(renderer);
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, initProps.quality === 'high' ? 2 : 1.5),
  );
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = initProps.visual.exposure;
  renderer.shadowMap.enabled = !isSoftwareGl && initProps.quality !== 'low';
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

  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmrem.dispose();
  } catch (err) {
    console.warn('[Viewport] PMREM environment skipped:', err);
  }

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

  const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const terrainTex = createTerrainDetailTexture(maxAniso);
  const initT = initProps.terrain;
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

  const horizonApron = new THREE.Mesh(
    new THREE.RingGeometry(initT.size * 0.48, initT.size * 3.0, 48),
    new THREE.MeshStandardMaterial({ color: '#618253', roughness: 0.96, metalness: 0 }),
  );
  horizonApron.rotation.x = -Math.PI / 2;
  horizonApron.position.y = -0.22;
  scene.add(horizonApron);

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

  const perimeterTrees = createPerimeterTrees(scene, initT);
  const selectionRings = createSelectionAndQuizRings(scene);
  const sky = createSkyAtmosphere(scene);
  const realisticVfx = createRealisticVfxSystem(scene);
  const weaponFx = createWeaponVisualSystem(scene);
  const vfxPools = createVfxPools(scene, () => ({ ecoMode: Boolean(getProps().ecoMode), quality: getProps().quality }));
  const eduStage = createEduStageProps(scene, isSoftwareGl, () => Boolean(getProps().cartoonEyes));
  const birthday = createBirthdayCakeRig(scene, eduStage.towerBaseMeta);

  const guessSoundStage = createGuessSoundStage();
  scene.add(guessSoundStage.root);

  const colorTunnelStage = createColorTunnelStage();
  scene.add(colorTunnelStage.root);

  const garageMatchStage = createGarageMatchStage();
  scene.add(garageMatchStage.root);

  const convoyOrderStage = createConvoyOrderStage();
  scene.add(convoyOrderStage.root);

  const tourMomentsStage = createTourMomentsStage();
  scene.add(tourMomentsStage.root);

  const shadowQuizStage = createShadowQuizStage();
  scene.add(shadowQuizStage.root);

  const crashRaceStage = createCrashRaceStage();
  crashRaceStage.root.visible = false;
  scene.add(crashRaceStage.root);

  const escapeRunStage = createEscapeRunStage();
  escapeRunStage.root.visible = false;
  scene.add(escapeRunStage.root);

  const tugOfWarStage = createTugOfWarStage();
  tugOfWarStage.root.visible = false;
  scene.add(tugOfWarStage.root);

  const dominoChainStage = createDominoChainStage();
  dominoChainStage.root.visible = false;
  scene.add(dominoChainStage.root);

  const squeezeGateStage = createSqueezeGateStage();
  squeezeGateStage.root.visible = false;
  scene.add(squeezeGateStage.root);

  const fragileBridgeStage = createFragileBridgeStage();
  fragileBridgeStage.root.visible = false;
  scene.add(fragileBridgeStage.root);

  const rescueTeamStage = createRescueTeamStage();
  rescueTeamStage.root.visible = false;
  scene.add(rescueTeamStage.root);

  const weatherNeon = createWeatherAndNeonSetup(scene, initProps.brandingSettings);

  const adBillboardsGroup = new THREE.Group();
  adBillboardsGroup.name = 'custom_ad_billboards';
  scene.add(adBillboardsGroup);

  const mascot = createMascotAndFireworks(scene, {
    onPlayFireworkBurst: () => getProps().audioEngine.playFireworkBurst(),
    isShortAspect: () => getProps().recordAspect === '9:16' || getRecordingController()?.getState().recordAspect === '9:16',
  });

  const waypointTexCache = createWaypointTextureCache();

  const spellingGroup = new THREE.Group();
  scene.add(spellingGroup);

  const battleArena = createBattleArenaProps(scene);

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

  return {
    renderer, isSoftwareGl, canvas, scene, camera, controls, hemi, sun, fillLight,
    terrainTex, terrainGeo, terrainMat, terrainMesh, horizonApron, waterMat, waterMesh,
    perimeterTrees, selectionRings, sky, realisticVfx, weaponFx, vfxPools, eduStage,
    birthday, guessSoundStage, colorTunnelStage, garageMatchStage, convoyOrderStage, tourMomentsStage, shadowQuizStage, crashRaceStage, escapeRunStage, tugOfWarStage, dominoChainStage, squeezeGateStage, fragileBridgeStage, rescueTeamStage, weatherNeon, adBillboardsGroup, mascot, waypointTexCache,
    spellingGroup, battleArena, sniperSightGeo, sniperSightMat, sniperSightLine,
  };
}

export type ViewportSceneBundle = ReturnType<typeof createViewportScene>;
