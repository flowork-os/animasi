import * as THREE from 'three';
import {
  createAdBillboardSmash,
  shouldProtectAdBillboard,
} from '../../sim/adBillboards.ts';
import type { AdModeKey } from '../../sim/adPlatform.ts';
import { getPreset } from '../../sim/catalog.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import {
  carveTerrainCrater,
  createWorldPropSmash,
  type BorderTreeData,
  type WorldPropSmashState,
} from '../../sim/worldColliders.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';
import type { SceneRigEntry } from './objectSync.ts';
import { PAINT_COLORS, type SimulatorViewportProps } from './types.ts';

export interface TreeToppleState {
  hitAt: number;
  axisX: number;
  axisZ: number;
  homeScale: number;
  regrowBurstDone: boolean;
}

export interface DestructibleTriggersDeps {
  rigMap: Map<string, SceneRigEntry>;
  treeToppleMap: Map<string, TreeToppleState>;
  worldBillboardSmash: Map<'domain' | 'cta', WorldPropSmashState>;
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>;
  neonPlanks: { domainPlank: THREE.Object3D; ctaPlank: THREE.Object3D };
  countingTowerGroup: THREE.Group;
  birthdayGroup: THREE.Group;
  terrainMesh: THREE.Mesh;
  hasCustomMap: () => boolean;
  getTerrainBaseHeights: () => number[];
  getActiveAdModeKey: () => AdModeKey;
  getClockElapsed: () => number;
  getProps: () => SimulatorViewportProps;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  camera?: THREE.PerspectiveCamera;
}

export function createDestructibleTriggers(deps: DestructibleTriggersDeps) {
  const triggerTreeTopple = (oid: string, nx: number, nz: number, impactSpd: number) => {
    if (deps.treeToppleMap.has(oid)) return;
    const entry = deps.rigMap.get(oid);
    if (!entry) return;
    const len = Math.hypot(nx, nz) || 1;
    const ux = nx / len;
    const uz = nz / len;
    const c = Math.cos(-entry.meta.rotationY);
    const s = Math.sin(-entry.meta.rotationY);
    const lx = ux * c - uz * s;
    const lz = ux * s + uz * c;
    deps.treeToppleMap.set(oid, {
      hitAt: deps.getClockElapsed(),
      axisX: lz,
      axisZ: -lx,
      homeScale: entry.meta.scale,
      regrowBurstDone: false,
    });
    deps.spawnBurst(
      new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 3.2 * entry.meta.scale, entry.rig.root.position.z),
      '#4ade80',
      16,
    );
    deps.realisticVfx.emitSmoke(entry.rig.root.position, '#7c5f42', 4, 1.05, 0.48);
    const crashGain = deps.camera ? computeSpatialGain(deps.camera.position, entry.rig.root.position, 'crash') : 1;
    if (crashGain > 0.02) deps.getProps().audioEngine.playCrash(Math.min(0.85, Math.max(0.35, impactSpd / 20)), crashGain);
  };

  const triggerBorderTreeTopple = (tree: BorderTreeData, nx: number, nz: number, impactSpd: number) => {
    if (tree.hitAt !== null) return;
    const len = Math.hypot(nx, nz) || 1;
    const ux = nx / len;
    const uz = nz / len;
    tree.hitAt = deps.getClockElapsed();
    tree.axisX = uz;
    tree.axisZ = -ux;
    tree.regrowBurstDone = false;
    deps.spawnBurst(new THREE.Vector3(tree.x, tree.y + 3.2 * tree.scale, tree.z), '#4ade80', 14);
    deps.realisticVfx.emitSmoke(new THREE.Vector3(tree.x, tree.y + 0.5, tree.z), '#7c5f42', 4, 1.0, 0.45);
    const crashGain = deps.camera ? computeSpatialGain(deps.camera.position, { x: tree.x, y: tree.y, z: tree.z }, 'crash') : 1;
    if (crashGain > 0.02) deps.getProps().audioEngine.playCrash(Math.min(0.85, Math.max(0.35, impactSpd / 20)), crashGain);
  };

  const triggerWorldBillboardSmash = (key: 'domain' | 'cta', _nx: number, _nz: number, _impactSpd: number) => {
    const cur = deps.getProps();
    const plankObj = key === 'domain' ? deps.neonPlanks.domainPlank : deps.neonPlanks.ctaPlank;
    const accentColor = key === 'domain' ? cur.brandingSettings?.domainGlowColor || '#00f0ff' : '#ff2bd6';
    const center = new THREE.Vector3(plankObj.position.x, plankObj.position.y + 4.8, plankObj.position.z);
    deps.spawnBurst(center, accentColor, 8);
    deps.realisticVfx.emitSparks(center, 8, 0.85, accentColor);
  };

  const triggerAdBillboardSmash = (entry: AdBillboardEntry, nx: number, nz: number, impactSpd: number) => {
    if (entry.smash) return;
    const cur = deps.getProps();
    const cfg = cur.adBillboardsConfig;
    const center = new THREE.Vector3(entry.placement.x, entry.placement.y + entry.rig.collider.boardCenterY, entry.placement.z);
    if (cfg && shouldProtectAdBillboard(entry.rig.item, cfg, deps.getActiveAdModeKey())) {
      entry.wobbleTimer = Math.max(entry.wobbleTimer, 0.55);
      deps.spawnBurst(center, entry.placement.item.frameColor || '#fbbf24', 10);
      return;
    }
    const respawnDelay = cfg?.respawnOnHit ? Math.max(3, cfg.respawnDelaySec || 10) : null;
    entry.smash = createAdBillboardSmash(
      { x: entry.placement.x, y: entry.placement.y, z: entry.placement.z },
      entry.placement.rotationY, nx, nz, impactSpd, deps.getClockElapsed(), entry.rig.collider.thickness, respawnDelay,
    );
    deps.spawnBurst(center, entry.placement.item.frameColor || '#f59e0b', 24);
    deps.realisticVfx.emitSparks(center, 22, 1.45);
    deps.realisticVfx.emitSmoke(new THREE.Vector3(entry.placement.x, entry.placement.y + 0.8, entry.placement.z), '#94a3b8', 5, 1.1, 0.55);
    const crashGain = deps.camera ? computeSpatialGain(deps.camera.position, center, 'crash') : 1;
    if (crashGain > 0.02) cur.audioEngine.playCrash(Math.min(0.95, Math.max(0.42, impactSpd / 15)), crashGain);
  };

  const triggerStudioPropSmash = (key: 'counting_tower' | 'birthday_cake', nx: number, nz: number, impactSpd: number) => {
    if (deps.studioPropSmash.has(key)) return;
    const grp = key === 'counting_tower' ? deps.countingTowerGroup : deps.birthdayGroup;
    if (!grp.visible) return;
    deps.studioPropSmash.set(
      key,
      createWorldPropSmash(
        { x: grp.position.x, y: grp.position.y, z: grp.position.z },
        grp.rotation.y, nx, nz, impactSpd, deps.getClockElapsed(), true,
      ),
    );
    const col = key === 'counting_tower' ? '#38bdf8' : '#f472b6';
    deps.spawnBurst(new THREE.Vector3(grp.position.x, grp.position.y + 3.0, grp.position.z), col, 22);
    deps.realisticVfx.emitSparks(grp.position, 18, 1.3);
    const crashGain = deps.camera ? computeSpatialGain(deps.camera.position, grp.position, 'crash') : 1;
    if (crashGain > 0.02) deps.getProps().audioEngine.playCrash(Math.min(0.95, Math.max(0.45, impactSpd / 16)), crashGain);
  };

  const applyTerrainCraterAt = (x: number, z: number, radius: number, depth: number) => {
    if (deps.hasCustomMap()) return;
    const cur = deps.getProps();
    const cr = carveTerrainCrater(cur.terrain, deps.getTerrainBaseHeights(), x, z, radius, depth, 2.6, 2);
    if (!cr.changed) return;
    const geo = deps.terrainMesh.geometry as THREE.PlaneGeometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const colAttr = geo.attributes.color as THREE.BufferAttribute | undefined;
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
          const src = pCode === 2 ? soilCol : pCode === 0 ? baseCol : PAINT_COLORS[pCode] ?? baseCol;
          const shade = Math.max(0.76, Math.min(1.12, 0.96 + h * 0.015));
          colAttr.setXYZ(idx, src.r * shade, src.g * shade, src.b * shade);
        }
      }
    }
    posAttr.needsUpdate = true;
    if (colAttr) colAttr.needsUpdate = true;
    geo.computeVertexNormals();
  };

  return {
    triggerTreeTopple,
    triggerBorderTreeTopple,
    triggerWorldBillboardSmash,
    triggerAdBillboardSmash,
    triggerStudioPropSmash,
    applyTerrainCraterAt,
  };
}
