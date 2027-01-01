import * as THREE from 'three';
import { getMapAdSlotsFile, getMapLanesFile, getMapManifest } from '../../maps/loader.ts';
import { getKidsMapPlugin, getStandardMapPlugin } from '../../maps/registry.ts';
import { createTerrainForPreset, sampleTerrainHeight } from '../../sim/physics/terrain.ts';
import type { MapPresetId, SceneObject, TerrainState } from '../../sim/types.ts';
import { classifyVClipMapObject, getColorGradeSpec, pickNearbyWorldAdSlots, pickWorldLaneOrigin, type RelativeAdSlot, type VClipColorGrade } from '../../sim/vclip/index.ts';
import { buildSceneObjectRig } from '../../engine/models.ts';
import { PAINT_COLORS } from '../../engine/viewport/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface VClipRealMapHostHandle {
  group: THREE.Group;
  mount: (worldMapId: string, gradeId: VClipColorGrade, variantSeed?: number) => {
    active: boolean;
    adSlots: RelativeAdSlot[];
  };
  clear: () => void;
  update: (timeSec: number, beatPulse01: number) => void;
  setSkyVisible: (visible: boolean) => void;
  dispose: () => void;
}

const PATCH_SIZE = 128;
const PATCH_SEGS = 40;
const MAX_PROPS = 24;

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
 * Mounts any of the 25 real repository maps (`src/maps/<id>/`) around the
 * lane anchor from `lanes.json`, complete with vertex-colored terrain,
 * nearby real SceneObject props, water surface, and `adSlots.json` metadata.
 */
export function createVClipRealMapHost(scene: THREE.Scene): VClipRealMapHostHandle {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  let activeKey = '';
  let contentGroup: THREE.Group | null = null;
  let skyTex: THREE.CanvasTexture | null = null;
  let skyMesh: THREE.Mesh | null = null;
  let cachedAdSlots: RelativeAdSlot[] = [];
  let waterMesh: THREE.Mesh | null = null;
  let waterBaseY = 0;
  const propsToBob: { obj: THREE.Object3D; baseY: number; phase: number }[] = [];

  const clear = () => {
    if (contentGroup) {
      group.remove(contentGroup);
      disposeObject3D(contentGroup);
      contentGroup = null;
    }
    if (skyTex) { skyTex.dispose(); skyTex = null; }
    skyMesh = null;
    waterMesh = null;
    propsToBob.length = 0;
    cachedAdSlots = [];
    activeKey = '';
    group.visible = false;
  };

  const str = (v: unknown, fb: string): string => (typeof v === 'string' && v ? v : fb);

  const resolveMapData = (worldMapId: string): {
    terrain: TerrainState; objects: SceneObject[]; groundTint: string; skyTop: string; skyHorizon: string;
  } | null => {
    const manifest = getMapManifest(worldMapId);
    const std = getStandardMapPlugin(worldMapId);
    if (std) {
      const p = std.preset as unknown as Record<string, unknown>;
      return {
        terrain: createTerrainForPreset(std.id as MapPresetId),
        objects: std.buildObjects(),
        groundTint: str(p.groundTint, '#4c6648'),
        skyTop: str(p.skyColor, '#3b5b8a'),
        skyHorizon: str(p.fogColor, '#9ab4cf'),
      };
    }
    const kids = getKidsMapPlugin(worldMapId);
    if (kids) {
      const built = kids.buildScene((presetId) => createTerrainForPreset(presetId as MapPresetId));
      const v = built.visual as unknown as Record<string, unknown>;
      return {
        terrain: built.terrain, objects: built.objects,
        groundTint: str(built.terrain.groundTint, '#4e6f4a'),
        skyTop: str(v.skyColor, '#3b6ca8'),
        skyHorizon: str(v.fogColor, '#b4d0e6'),
      };
    }
    if (manifest) {
      return { terrain: createTerrainForPreset(manifest.terrainPreset as MapPresetId), objects: [], groundTint: '#4c6648', skyTop: '#3b5b8a', skyHorizon: '#9ab4cf' };
    }
    return null;
  };

  const mount = (worldMapId: string, gradeId: VClipColorGrade, variantSeed = 0) => {
    const key = `${worldMapId}|${gradeId}|${variantSeed}`;
    if (activeKey === key && contentGroup) {
      group.visible = true;
      return { active: true, adSlots: cachedAdSlots };
    }
    clear();
    const data = resolveMapData(worldMapId);
    if (!data) return { active: false, adSlots: [] };

    activeKey = key;
    contentGroup = new THREE.Group();
    group.add(contentGroup);

    const grade = getColorGradeSpec(gradeId);
    const lanesFile = getMapLanesFile(worldMapId);
    const origin = pickWorldLaneOrigin(lanesFile, variantSeed);
    const originGroundY = sampleTerrainHeight(data.terrain, origin.x, origin.z);
    cachedAdSlots = pickNearbyWorldAdSlots(getMapAdSlotsFile(worldMapId), origin, 95, 4);

    // Sky dome blends real map horizon with distinct color grade mood so colors never look uniform
    const isDark = grade.isNight;
    skyTex = makeSkyGradientTex(
      gradeId === 'clean_daylight' ? data.skyTop : grade.skyHex,
      grade.fogHex,
      gradeId === 'warm_sunset' ? '#f59e6c' : gradeId === 'cyber_neon' ? '#a855f7' : data.skyHorizon,
    );
    skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(96, 20, 12),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    contentGroup.add(skyMesh);

    // Focused 40x40 terrain patch centered at the lane origin with gentle center flattening
    const geo = new THREE.PlaneGeometry(PATCH_SIZE, PATCH_SIZE, PATCH_SEGS, PATCH_SEGS);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const baseCol = new THREE.Color(data.groundTint);
    const gradeTint = new THREE.Color(grade.groundTint);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = lx + origin.x;
      const wz = lz + origin.z;
      const rawH = sampleTerrainHeight(data.terrain, wx, wz) - originGroundY;
      const dist = Math.hypot(lx, lz);
      const flatten = dist < 5.5 ? 0 : dist < 13 ? (dist - 5.5) / 7.5 : 1;
      const h = rawH * flatten - 0.02;
      pos.setY(i, h);
      const res = data.terrain.res;
      const half = data.terrain.size * 0.5;
      const ix = Math.max(0, Math.min(res - 1, Math.round(((wx + half) / data.terrain.size) * (res - 1))));
      const iz = Math.max(0, Math.min(res - 1, Math.round(((wz + half) / data.terrain.size) * (res - 1))));
      const pCode = data.terrain.paint[iz * res + ix] ?? 0;
      tmp.copy(pCode === 0 ? baseCol : (PAINT_COLORS[pCode] ?? baseCol));
      tmp.lerp(gradeTint, isDark ? 0.34 : 0.14);
      const shade = Math.max(0.82, Math.min(1.12, 0.96 + h * 0.014));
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
    contentGroup.add(terrainMesh);

    if (data.terrain.waterLevel !== null && Number.isFinite(data.terrain.waterLevel)) {
      const wMat = new THREE.MeshPhysicalMaterial({
        color: isDark ? '#1a364d' : '#2c7da0', roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.8,
      });
      waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(PATCH_SIZE * 1.4, PATCH_SIZE * 1.4), wMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterBaseY = data.terrain.waterLevel - originGroundY;
      waterMesh.position.y = waterBaseY;
      contentGroup.add(waterMesh);
    }

    // Spawn up to 24 real scenic props (trees/lanterns/buildings/decor); strictly exclude NPCs, ABC/123/edu blocks.
    // Vehicles from the map are limited to max 2 far background accents (dist >= 20m).
    const classified = data.objects
      .map((obj) => ({
        obj,
        role: classifyVClipMapObject(obj),
        lx: obj.position.x - origin.x,
        lz: obj.position.z - origin.z,
        dist: Math.hypot(obj.position.x - origin.x, obj.position.z - origin.z),
      }))
      .sort((a, b) => a.dist - b.dist);

    const scenicProps = classified.filter((e) => e.role === 'scenic' && e.dist > 9.0 && e.dist < 64).slice(0, MAX_PROPS - 2);
    const distantVehs = classified.filter((e) => e.role === 'distant_vehicle' && e.dist >= 20 && e.dist < 62).slice(0, 2);
    const candidates = [...scenicProps, ...distantVehs];

    candidates.forEach((c, idx) => {
      try {
        const rig = buildSceneObjectRig(c.obj);
        const y = sampleTerrainHeight(data.terrain, c.obj.position.x, c.obj.position.z) - originGroundY;
        rig.root.position.set(c.lx, y, c.lz);
        rig.root.rotation.y = c.obj.rotationY ?? 0;
        const sc = c.obj.scale ?? 1;
        rig.root.scale.setScalar(sc);
        contentGroup!.add(rig.root);
        if (c.obj.assetId.includes('lantern') || c.obj.assetId.includes('lamp')) {
          propsToBob.push({ obj: rig.root, baseY: y, phase: idx * 0.9 });
        }
      } catch {
        // Ignore individual exotic prop failures so the map still mounts cleanly
      }
    });

    // Subtle ground road ribbon along the actor/vehicle lane
    const laneMat = new THREE.MeshStandardMaterial({ color: isDark ? '#181e28' : '#3a414c', roughness: 0.72, metalness: 0.08 });
    const laneStrip = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(11, Math.max(6.2, origin.laneWidthM)), PATCH_SIZE * 0.85), laneMat);
    laneStrip.rotation.x = -Math.PI / 2;
    laneStrip.position.set(-0.6, 0.015, 0);
    laneStrip.receiveShadow = true;
    contentGroup.add(laneStrip);

    group.visible = true;
    return { active: true, adSlots: cachedAdSlots };
  };

  const update = (timeSec: number, _beatPulse01: number) => {
    if (!group.visible) return;
    if (waterMesh) waterMesh.position.y = waterBaseY + Math.sin(timeSec * 1.4) * 0.025;
    for (const p of propsToBob) {
      p.obj.position.y = p.baseY + Math.sin(timeSec * 1.8 + p.phase) * 0.03;
    }
  };

  const setSkyVisible = (visible: boolean) => { if (skyMesh) skyMesh.visible = visible; };
  return { group, mount, clear, update, setSkyVisible, dispose: () => { clear(); scene.remove(group); } };
}
