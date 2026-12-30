import type * as THREE from 'three';
import { getPreset } from '../../sim/catalog.ts';
import { sampleTerrainHeight, type VehicleDynState } from '../../sim/physics.ts';
import type { TerrainState } from '../../sim/types.ts';
import { updateRigColor } from '../models.ts';
import type { NeonPlanksRig } from '../neonPlanks.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { PerimeterTreesHandle } from './perimeterTrees.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface WorldResetDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  brokenSet: Set<string>;
  brokenAtMap: Map<string, number>;
  smashFlyMap: Map<string, { homeX: number; homeY: number; homeZ: number; homeRotY: number; homeScale: number }>;
  brokenHomeMap: Map<string, { x: number; y: number; z: number; rotY: number; scale: number }>;
  treeToppleMap: Map<string, { homeScale: number }>;
  dominoFallMap: Map<string, unknown>;
  wobbleBridgeMap: Map<string, unknown>;
  swingGateMap: Map<string, unknown>;
  trampolineBounceMap: Map<string, unknown>;
  actorAirHopMap: Map<string, unknown>;
  fireStateMap: Map<string, unknown>;
  damageMap: Map<string, unknown>;
  vehicleDirtMap: Map<string, unknown>;
  lastPaintedDirtMap: Map<string, unknown>;
  carWashStateMap: Map<string, unknown>;
  activeWashBayIds: Set<string>;
  vehiclePairCrashCooldown: Map<string, unknown>;
  battleAgentMap: Map<string, unknown>;
  runDistMap: Map<string, number>;
  trafficAgentMap: Map<string, unknown>;
  shockwaveMesh: THREE.Mesh;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  scorchPool: { life: number; mesh: THREE.Mesh }[];
  skidPool: { life: number; mesh: THREE.Mesh }[];
  debrisPool: { life: number; mesh: THREE.Mesh }[];
  perimeterTrees: PerimeterTreesHandle;
  worldBillboardSmash: Map<'domain' | 'cta', unknown>;
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', unknown>;
  neonPlanks: NeonPlanksRig;
  resetAdBillboardPoses: () => void;
  getTerrainBaseHeights: () => number[];
  getTerrainBasePaint: () => number[];
  syncTerrain: (t: TerrainState) => void;
  onResetRuntimeScalars: () => void;
  getProps: () => SimulatorViewportProps;
}

export function resetWorldDestructibles(deps: WorldResetDeps): void {
  const {
    rigMap, brokenSet, brokenAtMap, smashFlyMap, brokenHomeMap, treeToppleMap,
    dominoFallMap, wobbleBridgeMap, swingGateMap, trampolineBounceMap, actorAirHopMap,
    fireStateMap, damageMap, vehicleDirtMap, lastPaintedDirtMap, carWashStateMap,
    activeWashBayIds, vehiclePairCrashCooldown, battleAgentMap, shockwaveMesh,
    realisticVfx, weaponFx, scorchPool, skidPool, debrisPool, perimeterTrees,
    worldBillboardSmash, studioPropSmash, neonPlanks, resetAdBillboardPoses,
    getTerrainBaseHeights, getTerrainBasePaint, syncTerrain, onResetRuntimeScalars, getProps,
  } = deps;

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
  shockwaveMesh.visible = false;
  realisticVfx.clear();
  weaponFx.clear();
  onResetRuntimeScalars();
  scorchPool.forEach((s) => { s.life = 0; s.mesh.visible = false; });
  skidPool.forEach((s) => { s.life = 0; s.mesh.visible = false; });
  debrisPool.forEach((d) => { d.life = 0; d.mesh.visible = false; });

  for (const bt of perimeterTrees.getBorderTrees()) {
    if (bt.hitAt !== null) {
      bt.hitAt = null;
      bt.regrowBurstDone = false;
      perimeterTrees.applyBorderTreeInstance(bt, 0);
    }
  }
  if (perimeterTrees.isDirty()) {
    perimeterTrees.borderTrunks.instanceMatrix.needsUpdate = true;
    perimeterTrees.borderCrowns.instanceMatrix.needsUpdate = true;
    perimeterTrees.clearDirty();
  }
  worldBillboardSmash.clear();
  studioPropSmash.clear();
  resetAdBillboardPoses();
  neonPlanks.domainPlank.visible = true;
  neonPlanks.ctaPlank.visible = true;

  const resetCur = getProps();
  const resetEffWater =
    resetCur.terrain.customMapWaterLevel !== undefined
      ? resetCur.terrain.customMapWaterLevel
      : getPreset(resetCur.terrain.presetId).waterLevel;
  neonPlanks.updatePlacement(resetCur.terrain.size, (px, pz) => {
    const gy = sampleTerrainHeight(resetCur.terrain, px, pz);
    return resetEffWater !== null ? Math.max(resetEffWater + 0.4, gy) : gy;
  });

  const baseH = getTerrainBaseHeights();
  const baseP = getTerrainBasePaint();
  if (baseH.length === resetCur.terrain.heights.length) {
    for (let i = 0; i < baseH.length; i++) {
      resetCur.terrain.heights[i] = baseH[i];
      resetCur.terrain.paint[i] = baseP[i];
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
  resetCur.onToast('Semua objek hancur, pohon batasan, plang, dan kawah tanah dipulihkan.');
}

export function resetRunVehiclesState(
  deps: Pick<
    WorldResetDeps,
    | 'rigMap'
    | 'dynMap'
    | 'runDistMap'
    | 'trafficAgentMap'
    | 'fireStateMap'
    | 'damageMap'
    | 'vehicleDirtMap'
    | 'lastPaintedDirtMap'
    | 'carWashStateMap'
    | 'activeWashBayIds'
    | 'getProps'
  >,
): void {
  const props = deps.getProps();
  deps.runDistMap.clear();
  deps.trafficAgentMap.clear();
  deps.fireStateMap.clear();
  deps.damageMap.clear();
  deps.vehicleDirtMap.clear();
  deps.lastPaintedDirtMap.clear();
  deps.carWashStateMap.clear();
  deps.activeWashBayIds.clear();
  deps.rigMap.forEach((e, id) => {
    e.rig.bodyGroup.scale.set(1, 1, 1);
    e.rig.bodyGroup.rotation.set(0, 0, 0);
    updateRigColor(e.rig, e.meta.color);
    if (e.meta.waypoints.length > 0) {
      const first = e.meta.waypoints[0];
      const gy = sampleTerrainHeight(props.terrain, first.x, first.z);
      const s = deps.dynMap.get(id);
      if (s) {
        s.position = { x: first.x, y: gy, z: first.z };
        s.speed = 0;
      }
      e.rig.root.position.set(first.x, gy, first.z);
    }
  });
  props.onToast('Kendaraan RUN disusun ulang ke titik awal.');
}
