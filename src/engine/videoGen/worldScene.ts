import * as THREE from 'three';
import { buildPresetObjects, getPreset } from '../../sim/catalog.ts';
import { createTerrainForPreset, sampleSurfaceHeight, sampleTerrainHeight } from '../../sim/physics.ts';
import { getBiomeVisualConfig } from '../../sim/traffic.ts';
import type { MapPresetId, SceneObject, TerrainState } from '../../sim/types.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';
import { createTerrainDetailTexture } from '../proceduralTextures.ts';
import { createPerimeterTrees } from '../viewport/perimeterTrees.ts';
import { createSkyAtmosphere } from '../viewport/skyAtmosphere.ts';
import { PAINT_COLORS } from '../viewport/types.ts';

export interface OfflineWorldBundle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  terrain: TerrainState;
  objects: SceneObject[];
  rigMap: Map<string, ModelRig>;
  waterMesh: THREE.Mesh;
  cloudDeckGroup: THREE.Group;
  auroraGroup: THREE.Group;
  fireflyPoints: THREE.Points;
  sampleGround: (x: number, z: number) => number;
  dispose: () => void;
}

function disposeObjectTree(root: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (seenMat.has(m)) continue;
      seenMat.add(m);
      const sm = m as THREE.MeshStandardMaterial;
      sm.map?.dispose?.();
      sm.bumpMap?.dispose?.();
      m.dispose();
    }
  });
}

/**
 * Builds a completely isolated offscreen Three.js world at exact output pixels
 * (`width x height`) so generating desktop 16:9 or Shorts 9:16 never touches the live viewport.
 */
export function createOfflineWorld(
  presetId: MapPresetId,
  width: number,
  height: number,
): OfflineWorldBundle {
  const glCanvas = document.createElement('canvas');
  glCanvas.width = width;
  glCanvas.height = height;

  const isUltraRes = Math.max(width, height) > 3840;
  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: !isUltraRes,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  const gl = renderer.getContext();
  const maxRenderbuffer = Number(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)) || 4096;
  const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | number[] | null;
  const maxDim = maxViewport
    ? Math.min(maxRenderbuffer, Number(maxViewport[0]) || maxRenderbuffer, Number(maxViewport[1]) || maxRenderbuffer)
    : maxRenderbuffer;
  if (width > maxDim || height > maxDim) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error(
      `GPU perangkat ini mendukung kanvas maks ${maxDim}px, sehingga tidak cukup untuk render ${width}×${height}. Coba turunkan resolusi ke 4K atau 2K.`,
    );
  }
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const terrain = createTerrainForPreset(presetId);
  const preset = getPreset(terrain.presetId);
  const biomeCfg = getBiomeVisualConfig(preset.id);
  const objects = buildPresetObjects(presetId);

  const scene = new THREE.Scene();
  const isNight = presetId === 'teluk_aurora' || presetId === 'kota_cyberpunk' || presetId === 'festival_lampion' || presetId === 'hutan_kunang';
  scene.background = new THREE.Color(isNight ? '#0f172a' : '#9ec9ea');
  scene.fog = new THREE.FogExp2(isNight ? '#162038' : '#c5e0f4', 0.0046);

  const camera = new THREE.PerspectiveCamera(width < height ? 62 : 52, width / height, 0.3, Math.max(1200, terrain.size * 3.5));
  camera.position.set(16, 11, 24);

  const hemi = new THREE.HemisphereLight(isNight ? '#60a5fa' : '#d6ebff', isNight ? '#1e293b' : '#6d624c', isNight ? 0.65 : 0.92);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(isNight ? '#a5b4fc' : '#fff3d6', isNight ? 1.15 : 2.1);
  sun.position.set(42, 58, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const d = 52;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 200;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(sun.target);
  const fillLight = new THREE.DirectionalLight('#b4d4f8', 0.45);
  fillLight.position.set(-30, 22, -25);
  scene.add(fillLight);

  const sky = createSkyAtmosphere(scene);
  sky.nightSkyGroup.visible = isNight;
  sky.cloudDeckGroup.visible = Boolean(biomeCfg.hasFloatingClouds);
  sky.auroraGroup.visible = presetId === 'teluk_aurora';
  if (presetId === 'festival_lampion') {
    sky.fireflyPoints.visible = true;
    sky.fireflyMat.color.set('#fbbf24');
  } else if (presetId === 'hutan_kunang') {
    sky.fireflyPoints.visible = true;
    sky.fireflyMat.color.set('#5eead4');
  }

  const terrainTex = createTerrainDetailTexture(1);
  const rep = Math.max(22, terrain.size / 7.5);
  terrainTex.map.repeat.set(rep, rep);
  terrainTex.bumpMap.repeat.set(rep, rep);

  const terrainGeo = new THREE.PlaneGeometry(terrain.size, terrain.size, terrain.res - 1, terrain.res - 1);
  terrainGeo.rotateX(-Math.PI / 2);
  const needed = terrain.res * terrain.res;
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(needed * 3);
  const baseCol = new THREE.Color(terrain.groundTint || preset.groundTint);
  const tmp = new THREE.Color();
  for (let i = 0; i < needed; i++) {
    const h = terrain.heights[i] ?? 0;
    posAttr.setY(i, h);
    const pCode = terrain.paint[i] ?? 0;
    tmp.copy(pCode === 0 ? baseCol : (PAINT_COLORS[pCode] ?? baseCol));
    const shade = Math.max(0.84, Math.min(1.12, 0.96 + h * 0.015));
    colors[i * 3] = tmp.r * shade;
    colors[i * 3 + 1] = tmp.g * shade;
    colors[i * 3 + 2] = tmp.b * shade;
  }
  posAttr.needsUpdate = true;
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffffff, map: terrainTex.map, bumpMap: terrainTex.bumpMap,
      bumpScale: 0.14, vertexColors: true, roughness: 0.92, metalness: 0.02,
    }),
  );
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  const horizonApron = new THREE.Mesh(
    new THREE.RingGeometry(terrain.size * 0.48, terrain.size * 3.0, 40),
    new THREE.MeshStandardMaterial({ color: biomeCfg.apronColor ?? '#618253', roughness: 0.96 }),
  );
  horizonApron.rotation.x = -Math.PI / 2;
  horizonApron.position.y = -0.22;
  scene.add(horizonApron);

  const waterMat = new THREE.MeshStandardMaterial({
    color: biomeCfg.waterColor ?? '#257da8',
    roughness: 0.18,
    metalness: 0.18,
    transparent: true,
    opacity: biomeCfg.waterOpacity ?? 0.82,
    ...(biomeCfg.waterEmissive
      ? { emissive: new THREE.Color(biomeCfg.waterEmissive), emissiveIntensity: biomeCfg.waterEmissiveIntensity ?? 0.65 }
      : {}),
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(terrain.size * 3.2, terrain.size * 3.2), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  const effWater = terrain.customMapWaterLevel !== undefined ? terrain.customMapWaterLevel : preset.waterLevel;
  if (effWater !== null) {
    waterMesh.visible = true;
    waterMesh.position.y = effWater;
  } else {
    waterMesh.visible = false;
  }
  scene.add(waterMesh);

  const perimeter = createPerimeterTrees(scene, terrain);
  const showTrees = !biomeCfg.hideBorderTrees;
  perimeter.borderTrunks.visible = showTrees;
  perimeter.borderCrowns.visible = showTrees;
  if (biomeCfg.borderTrunkColor) (perimeter.borderTrunks.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderTrunkColor);
  if (biomeCfg.borderCrownColor) (perimeter.borderCrowns.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderCrownColor);

  const rigMap = new Map<string, ModelRig>();
  for (const obj of objects) {
    if (!obj.visible) continue;
    const rig = buildSceneObjectRig(obj);
    const gy = sampleTerrainHeight(terrain, obj.position.x, obj.position.z);
    const py = effWater !== null ? Math.max(effWater + 0.1, gy) : gy;
    rig.root.position.set(obj.position.x, obj.position.y || py, obj.position.z);
    rig.root.rotation.y = obj.rotationY;
    rig.root.scale.setScalar(obj.scale || 1);
    scene.add(rig.root);
    rigMap.set(obj.id, rig);
  }

  const sampleGround = (x: number, z: number): number => sampleSurfaceHeight(terrain, objects, x, z);

  const dispose = () => {
    disposeObjectTree(scene);
    terrainTex.map.dispose();
    terrainTex.bumpMap.dispose();
    sky.glowPointTex.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return {
    renderer,
    scene,
    camera,
    terrain,
    objects,
    rigMap,
    waterMesh,
    cloudDeckGroup: sky.cloudDeckGroup,
    auroraGroup: sky.auroraGroup,
    fireflyPoints: sky.fireflyPoints,
    sampleGround,
    dispose,
  };
}
