import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getPreset } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import { getBiomeVisualConfig } from '../../sim/traffic.ts';
import type { TerrainState } from '../../sim/types.ts';
import { getCachedCustomModel } from '../modelLoader.ts';
import type { NeonPlanksRig } from '../neonPlanks.ts';
import { PAINT_COLORS } from './types.ts';

export interface TerrainSyncState {
  currentTerrainSize: number;
  currentTerrainRes: number;
  loadedCustomMapKey: string | null;
  customMapGroup: THREE.Object3D | null;
  activeBiomeWaveAmp: number;
  activeBiomeWaterBaseY: number;
  lastTerrainPresetKey: string;
  terrainBaseHeights: Float32Array | number[];
  terrainBasePaint: Uint8Array | number[];
}

export interface TerrainSyncDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  terrainMesh: THREE.Mesh;
  terrainTex: { map: THREE.Texture; bumpMap: THREE.Texture };
  horizonApron: THREE.Mesh;
  waterMesh: THREE.Mesh;
  waterMat: THREE.MeshStandardMaterial;
  borderTrunks: THREE.InstancedMesh;
  borderCrowns: THREE.InstancedMesh;
  cloudDeckGroup: THREE.Group;
  auroraGroup: THREE.Group;
  fireflyPoints: THREE.Points;
  fireflyMat: THREE.PointsMaterial;
  neonPlanks: NeonPlanksRig;
  worldBillboardSmash: Map<'domain' | 'cta', unknown>;
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', unknown>;
  layoutPerimeterTrees: (t: TerrainState) => void;
  onPresetChanged: () => void;
}

export function applyTerrainSync(
  deps: TerrainSyncDeps,
  state: TerrainSyncState,
  t: TerrainState,
): void {
  const {
    scene, camera, controls, terrainMesh, terrainTex, horizonApron, waterMesh, waterMat,
    borderTrunks, borderCrowns, cloudDeckGroup, auroraGroup, fireflyPoints, fireflyMat,
    neonPlanks, worldBillboardSmash, studioPropSmash, layoutPerimeterTrees, onPresetChanged,
  } = deps;

  const preset = getPreset(t.presetId);
  const needed = t.res * t.res;
  let geoToUse = terrainMesh.geometry as THREE.PlaneGeometry;
  const sizeChanged = state.currentTerrainSize !== t.size;
  const resChanged = state.currentTerrainRes !== t.res;

  if (sizeChanged || resChanged) {
    const next = new THREE.PlaneGeometry(t.size, t.size, t.res - 1, t.res - 1);
    next.rotateX(-Math.PI / 2);
    terrainMesh.geometry.dispose();
    terrainMesh.geometry = next;
    geoToUse = next;
    state.currentTerrainSize = t.size;
    state.currentTerrainRes = t.res;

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
    if (pCode === 0) tmp.copy(baseCol);
    else tmp.copy(PAINT_COLORS[pCode] ?? baseCol);
    const shade = Math.max(0.84, Math.min(1.12, 0.96 + h * 0.015));
    colors[i * 3] = tmp.r * shade;
    colors[i * 3 + 1] = tmp.g * shade;
    colors[i * 3 + 2] = tmp.b * shade;
  }
  posAttr.needsUpdate = true;
  geoToUse.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geoToUse.computeVertexNormals();
  if (sizeChanged || resChanged) layoutPerimeterTrees(t);

  const desiredMapKey = t.customMapKey ?? null;
  if (desiredMapKey !== state.loadedCustomMapKey || (desiredMapKey && !state.customMapGroup)) {
    if (state.customMapGroup) {
      scene.remove(state.customMapGroup);
      state.customMapGroup = null;
    }
    state.loadedCustomMapKey = desiredMapKey;
    if (desiredMapKey) {
      const mapMesh = getCachedCustomModel(desiredMapKey);
      if (mapMesh) {
        mapMesh.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) c.receiveShadow = true;
        });
        scene.add(mapMesh);
        state.customMapGroup = mapMesh;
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

  const biomeCfg = getBiomeVisualConfig(preset.id);
  state.activeBiomeWaveAmp = Number.isFinite(biomeCfg.waterWaveAmp) ? biomeCfg.waterWaveAmp! : 0.08;
  if (biomeCfg.waterColor) waterMat.color.set(biomeCfg.waterColor);
  if (biomeCfg.waterOpacity !== undefined) waterMat.opacity = biomeCfg.waterOpacity;
  if (biomeCfg.waterEmissive) {
    waterMat.emissive.set(biomeCfg.waterEmissive);
    waterMat.emissiveIntensity = biomeCfg.waterEmissiveIntensity ?? 0.65;
  } else {
    waterMat.emissive.set('#000000');
    waterMat.emissiveIntensity = 0;
  }

  // Three.js checks `object.visible === false` strictly, so `undefined` leaves clouds visible!
  cloudDeckGroup.visible = Boolean(biomeCfg.hasFloatingClouds);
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

  const effWater = t.customMapWaterLevel !== undefined ? t.customMapWaterLevel : preset.waterLevel;
  if (effWater !== null) {
    waterMesh.visible = true;
    state.activeBiomeWaterBaseY = effWater;
    waterMesh.position.y = effWater;
  } else {
    waterMesh.visible = false;
  }

  if (biomeCfg.apronColor) {
    (horizonApron.material as THREE.MeshStandardMaterial).color.set(biomeCfg.apronColor);
  }
  if (!desiredMapKey) {
    const showTrees = !biomeCfg.hideBorderTrees;
    borderTrunks.visible = showTrees;
    borderCrowns.visible = showTrees;
    if (biomeCfg.borderTrunkColor) {
      (borderTrunks.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderTrunkColor);
    }
    if (biomeCfg.borderCrownColor) {
      (borderCrowns.material as THREE.MeshStandardMaterial).color.set(biomeCfg.borderCrownColor);
    }
  }

  const nextPresetKey = `${t.presetId}:${t.size}:${t.res}`;
  if (nextPresetKey !== state.lastTerrainPresetKey || sizeChanged || resChanged) {
    const presetChanged =
      state.lastTerrainPresetKey !== '' && nextPresetKey !== state.lastTerrainPresetKey;
    state.lastTerrainPresetKey = nextPresetKey;
    state.terrainBaseHeights = Array.from(t.heights);
    state.terrainBasePaint = Array.from(t.paint);
    worldBillboardSmash.clear();
    studioPropSmash.clear();
    if (presetChanged) onPresetChanged();
    neonPlanks.domainPlank.visible = true;
    neonPlanks.ctaPlank.visible = true;
    neonPlanks.domainPlank.rotation.set(0, 0, 0);
    neonPlanks.ctaPlank.rotation.set(0, 0, 0);
    layoutPerimeterTrees(t);
  }

  if (!worldBillboardSmash.has('domain') && !worldBillboardSmash.has('cta')) {
    neonPlanks.updatePlacement(t.size, (px, pz) => {
      const gy = sampleTerrainHeight(t, px, pz);
      return effWater !== null ? Math.max(effWater + 0.4, gy) : gy;
    });
  }
}
