import * as THREE from 'three';
import { sampleTerrainHeight } from '../../sim/physics/terrain.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import {
  classifyVClipMapObject,
  getColorGradeSpec,
  hashMapSpotKey,
  type VClipColorGrade,
  type VClipResolvedSpot,
} from '../../sim/vclip/index.ts';
import { buildSceneObjectRig } from '../../engine/models.ts';
import { PAINT_COLORS } from '../../engine/viewport/types.ts';
import { buildRealMapMotionMarkers, type BuiltRealMapMotion } from './realMapMotion.ts';
import { createAsphaltRoadTexture } from './surfaceTextures.ts';

export const REAL_MAP_PATCH_SIZE = 240; // radius 120m for deep midground + horizon
const PATCH_SEGS = 48;
const MAX_MID_PROPS = 22;
const MAX_FAR_PROPS = 14;
const MAX_FAR_VEHS = 2;

export interface BuiltRealMapContent {
  group: THREE.Group;
  skyMesh: THREE.Mesh;
  skyTex: THREE.CanvasTexture;
  waterMesh: THREE.Mesh | null;
  waterBaseY: number;
  propsToBob: { obj: THREE.Object3D; baseY: number; phase: number }[];
  motion: BuiltRealMapMotion;
}

function makeSkyGradientTex(topHex: string, midHex: string, horizonHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 192;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0, topHex);
  g.addColorStop(0.55, midHex);
  g.addColorStop(1, horizonHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 192);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds rotated terrain patch (radius 120m), sky dome, optional water plane,
 * midground scenic props (9–58m), distant horizon props/silhouettes (58–120m),
 * and a road strip ONLY when `resolvedSpot.showRoadStrip` is true.
 */
export function buildRealMapContent(params: {
  worldMapId: string;
  terrain: TerrainState;
  objects: readonly SceneObject[];
  groundTint: string;
  skyTop: string;
  skyHorizon: string;
  gradeId: VClipColorGrade;
  resolvedSpot: VClipResolvedSpot;
  seed: number;
}): BuiltRealMapContent {
  const { worldMapId, terrain, objects, groundTint, skyTop, skyHorizon, gradeId, resolvedSpot, seed } = params;
  const group = new THREE.Group();
  const grade = getColorGradeSpec(gradeId);
  const isDark = grade.isNight;

  const halfBound = Math.max(12, terrain.size * 0.48);
  const ox = Math.max(-halfBound, Math.min(halfBound, resolvedSpot.spot.x + resolvedSpot.localOffsetX));
  const oz = Math.max(-halfBound, Math.min(halfBound, resolvedSpot.spot.z + resolvedSpot.localOffsetZ));
  const originGroundY = sampleTerrainHeight(terrain, ox, oz);
  const yaw = resolvedSpot.headingRotY;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  // Sky dome large enough to enclose 120m distant horizon props without clipping
  const skyTex = makeSkyGradientTex(
    gradeId === 'clean_daylight' ? skyTop : grade.skyHex,
    grade.fogHex,
    gradeId === 'warm_sunset' ? '#f59e6c' : gradeId === 'cyber_neon' ? '#a855f7' : skyHorizon,
  );
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(168, 22, 14),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  group.add(skyMesh);

  // Rotated 240x240m terrain patch centered on selected spot with gentle center flattening
  const geo = new THREE.PlaneGeometry(REAL_MAP_PATCH_SIZE, REAL_MAP_PATCH_SIZE, PATCH_SEGS, PATCH_SEGS);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const baseCol = new THREE.Color(groundTint);
  const gradeTint = new THREE.Color(grade.groundTint);
  const tmp = new THREE.Color();
  const res = terrain.res;
  const half = terrain.size * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = ox + lx * cosY + lz * sinY;
    const wz = oz - lx * sinY + lz * cosY;
    const rawH = sampleTerrainHeight(terrain, wx, wz) - originGroundY;
    const dist = Math.hypot(lx, lz);
    const flatten = dist < 6.0 ? 0 : dist < 14.5 ? (dist - 6.0) / 8.5 : 1;
    const h = rawH * flatten - 0.02;
    pos.setY(i, h);

    const ix = Math.max(0, Math.min(res - 1, Math.round(((wx + half) / terrain.size) * (res - 1))));
    const iz = Math.max(0, Math.min(res - 1, Math.round(((wz + half) / terrain.size) * (res - 1))));
    const pCode = terrain.paint[iz * res + ix] ?? 0;
    tmp.copy(pCode === 0 ? baseCol : (PAINT_COLORS[pCode] ?? baseCol));
    tmp.lerp(gradeTint, isDark ? 0.34 : 0.14);
    const shade = Math.max(0.8, Math.min(1.14, 0.96 + h * 0.012));
    cols[i * 3] = tmp.r * shade;
    cols[i * 3 + 1] = tmp.g * shade;
    cols[i * 3 + 2] = tmp.b * shade;
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.94, metalness: 0.02 }),
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  let waterMesh: THREE.Mesh | null = null;
  let waterBaseY = 0;
  if (terrain.waterLevel !== null && Number.isFinite(terrain.waterLevel)) {
    waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(REAL_MAP_PATCH_SIZE * 1.25, REAL_MAP_PATCH_SIZE * 1.25),
      new THREE.MeshPhysicalMaterial({ color: isDark ? '#1a364d' : '#2c7da0', roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.8 }),
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterBaseY = terrain.waterLevel - originGroundY;
    waterMesh.position.y = waterBaseY;
    group.add(waterMesh);
  }

  // Classify & transform objects into rotated spot-local coordinates (9–120m depth layers)
  const classified = objects
    .map((obj) => {
      const dx = obj.position.x - ox;
      const dz = obj.position.z - oz;
      return {
        obj,
        role: classifyVClipMapObject(obj, params.worldMapId),
        lx: dx * cosY - dz * sinY,
        lz: dx * sinY + dz * cosY,
        dist: Math.hypot(dx, dz),
      };
    })
    .sort((a, b) => a.dist - b.dist);

  const midProps = classified.filter((e) => e.role === 'scenic' && e.dist > 9 && e.dist < 58).slice(0, MAX_MID_PROPS);
  const farProps = classified.filter((e) => e.role === 'scenic' && e.dist >= 58 && e.dist < 120).slice(0, MAX_FAR_PROPS);
  const farVehs = classified.filter((e) => e.role === 'distant_vehicle' && e.dist >= 22 && e.dist < 110).slice(0, MAX_FAR_VEHS);

  const propsToBob: { obj: THREE.Object3D; baseY: number; phase: number }[] = [];
  const scrollingProps: BuiltRealMapMotion['scrollingProps'] = [];
  const mountProp = (c: (typeof classified)[number], idx: number, allowBob: boolean, scrollMul = 0, wrapHalf = 48) => {
    try {
      const rig = buildSceneObjectRig(c.obj);
      const y = sampleTerrainHeight(terrain, c.obj.position.x, c.obj.position.z) - originGroundY;
      rig.root.position.set(c.lx, y, c.lz);
      rig.root.rotation.y = (c.obj.rotationY ?? 0) - yaw;
      rig.root.scale.setScalar(c.obj.scale ?? 1);
      group.add(rig.root);
      if (scrollMul > 0 && Math.abs(c.lx) > (scrollMul >= 0.9 ? 3.6 : 6.0)) {
        scrollingProps.push({ obj: rig.root, baseZ: c.lz, halfSpan: wrapHalf, speedMul: scrollMul });
      }
      if (allowBob && (c.obj.assetId.includes('lantern') || c.obj.assetId.includes('lamp'))) {
        propsToBob.push({ obj: rig.root, baseY: y, phase: idx * 0.9 });
      }
    } catch {
      // Ignore exotic prop failures so the map stays visible
    }
  };

  midProps.forEach((c, idx) => mountProp(c, idx, true, 1.0, 48));
  farProps.forEach((c, idx) => mountProp(c, idx + 100, false, 0.38, 96));
  farVehs.forEach((c, idx) => mountProp(c, idx + 200, false, 0.5, 88));

  // Add subtle distant silhouette mounds (85–118m) when far props are sparse so facing changes visibly alter the skyline
  if (farProps.length < 6) {
    const silCol = new THREE.Color(groundTint).lerp(new THREE.Color(grade.fogHex), 0.52);
    const silMat = new THREE.MeshStandardMaterial({ color: silCol, roughness: 0.98, metalness: 0 });
    for (let i = 0; i < 8; i++) {
      const h = hashMapSpotKey(seed, i, worldMapId, 503);
      const ang = (i / 8) * Math.PI * 2 + ((h % 100) / 100) * 0.42 - yaw;
      const rad = 86 + (h % 32);
      const moundR = 14 + (h % 14);
      const moundH = 6 + ((h >>> 5) % 13);
      const mound = new THREE.Mesh(new THREE.ConeGeometry(moundR, moundH, 7), silMat);
      const mx = Math.cos(ang) * rad;
      const mz = Math.sin(ang) * rad;
      mound.position.set(mx, moundH * 0.42 - 1.2, mz);
      mound.scale.set(1.5, 1, 0.9);
      group.add(mound);
      if (Math.abs(mx) > 10) scrollingProps.push({ obj: mound, baseZ: mz, halfSpan: 112, speedMul: 0.22 });
    }
  }

  // Show asphalt road strip ONLY on car scenes or explicit lane filter (zero grey road on nature/emotional spots)
  const laneW = Math.min(11, Math.max(6.2, resolvedSpot.spot.laneWidthM ?? 8));
  let laneTex: THREE.CanvasTexture | null = null;
  if (resolvedSpot.showRoadStrip) {
    laneTex = createAsphaltRoadTexture(isDark, Math.round((REAL_MAP_PATCH_SIZE * 0.85) / 6.0));
    const laneMat = new THREE.MeshStandardMaterial({ map: laneTex, color: '#ffffff', roughness: 0.72, metalness: 0.08 });
    const laneStrip = new THREE.Mesh(new THREE.PlaneGeometry(laneW, REAL_MAP_PATCH_SIZE * 0.85), laneMat);
    laneStrip.rotation.x = -Math.PI / 2;
    laneStrip.position.set(-0.6, 0.015, 0);
    laneStrip.receiveShadow = true;
    group.add(laneStrip);
  }
  const markers = buildRealMapMotionMarkers(group, resolvedSpot.showRoadStrip, laneW, isDark);
  const motion: BuiltRealMapMotion = { scrollingProps, ...markers, laneTex };

  return { group, skyMesh, skyTex, waterMesh, waterBaseY, propsToBob, motion };
}
