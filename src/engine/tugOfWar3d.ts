import * as THREE from 'three';
import type { AdBillboardItem } from '../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type { TugContenderSpec, TugEvent, TugPlan, TugState } from '../sim/tugOfWar/index.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildTugArena, type BuiltTugArena } from './tugArenaBuilder.ts';

interface RigBounds {
  minLocalY: number;
  centerY: number;
  halfW: number;
  halfH: number;
  halfL: number;
}

function measureRigBounds(root: THREE.Object3D): RigBounds {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return { minLocalY: 0, centerY: 0.8, halfW: 1, halfH: 0.8, halfL: 2 };
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  return {
    minLocalY: box.min.y,
    centerY: center.y,
    halfW: Math.max(0.4, size.x * 0.5),
    halfH: Math.max(0.4, size.y * 0.5),
    halfL: Math.max(0.8, size.z * 0.5),
  };
}

function clearanceLift(b: RigBounds, pitchRad: number, rollRad: number): number {
  const projHalfH =
    Math.abs(Math.cos(pitchRad) * Math.cos(rollRad)) * b.halfH +
    Math.abs(Math.sin(rollRad)) * b.halfW +
    Math.abs(Math.sin(pitchRad)) * b.halfL;
  return Math.max(-b.minLocalY, -(b.centerY - projHalfH));
}

export function createTugOfWarStage() {
  const root = new THREE.Group();
  root.name = 'tug_of_war_stage';
  const arenaGroup = new THREE.Group();
  const contendersGroup = new THREE.Group();
  root.add(arenaGroup, contendersGroup);

  const fx = createCrashRaceFxPool(root);
  let arena: BuiltTugArena | null = null;
  let baseGroundY = 0;
  let activePlan: TugPlan | null = null;
  let boundLeftIdx = -1;
  let boundRightIdx = -1;
  let leftRig: ModelRig | null = null;
  let rightRig: ModelRig | null = null;
  let leftBounds: RigBounds | null = null;
  let rightBounds: RigBounds | null = null;

  const spawnContender = (spec: TugContenderSpec): { rig: ModelRig; bounds: RigBounds } => {
    const obj = createSceneObjectFromCatalog(spec.assetId, { x: 0, y: 0, z: 0 }, { visible: true, color: spec.colorHex });
    const rig = buildSceneObjectRig(obj);
    rig.root.position.set(0, 0, 0);
    rig.root.rotation.set(0, 0, 0);
    rig.root.scale.setScalar(obj.scale || 1);
    const bounds = measureRigBounds(rig.root);
    contendersGroup.add(rig.root);
    return { rig, bounds };
  };

  const clearRigs = () => {
    while (contendersGroup.children.length > 0) contendersGroup.remove(contendersGroup.children[0]);
    leftRig = null;
    rightRig = null;
    leftBounds = null;
    rightBounds = null;
    boundLeftIdx = -1;
    boundRightIdx = -1;
  };

  function ensurePair(plan: TugPlan, lIdx: number, rIdx: number): void {
    if (lIdx === boundLeftIdx && rIdx === boundRightIdx && leftRig && rightRig) return;
    clearRigs();
    const lSpec = plan.contenders[lIdx] ?? plan.contenders[0];
    const rSpec = plan.contenders[rIdx] ?? plan.contenders[1];
    const l = spawnContender(lSpec);
    const r = spawnContender(rSpec);
    leftRig = l.rig;
    leftBounds = l.bounds;
    rightRig = r.rig;
    rightBounds = r.bounds;
    boundLeftIdx = lIdx;
    boundRightIdx = rIdx;

    if (arena) {
      (arena.leftLight.material as THREE.MeshStandardMaterial).color.set(lSpec.colorHex);
      (arena.leftLight.material as THREE.MeshStandardMaterial).emissive.set(lSpec.colorHex);
      (arena.rightLight.material as THREE.MeshStandardMaterial).color.set(rSpec.colorHex);
      (arena.rightLight.material as THREE.MeshStandardMaterial).emissive.set(rSpec.colorHex);
    }
  }

  function populate(plan: TugPlan, groundY: number, adItems: readonly AdBillboardItem[] = []): void {
    activePlan = plan;
    baseGroundY = groundY;
    fx.clear();
    arena?.dispose();
    arena = null;
    clearRigs();
    while (arenaGroup.children.length > 0) arenaGroup.remove(arenaGroup.children[0]);
    arena = buildTugArena(arenaGroup, plan, groundY, adItems);
    const first = plan.matches[0];
    ensurePair(plan, first.leftIdx, first.rightIdx);
  }

  function applyState(state: TugState, events: TugEvent[], dt: number): { x: number; y: number; z: number } {
    const plan = activePlan;
    if (!plan) return { x: 0, y: baseGroundY + 1.5, z: 0 };
    ensurePair(plan, state.left.contenderIdx, state.right.contenderIdx);

    // Catalog rigs face -Z by default:
    // - Tug: left pulls toward -Z (yaw 0), right pulls toward +Z (yaw PI)
    // - Push: left faces +Z (yaw PI), right faces -Z (yaw 0)
    const leftYaw = plan.clashStyle === 'tug' ? 0 : Math.PI;
    const rightYaw = plan.clashStyle === 'tug' ? Math.PI : 0;

    if (leftRig && leftBounds) {
      const lift = state.left.falling ? leftBounds.halfH * 0.25 : clearanceLift(leftBounds, state.left.pitchRad, state.left.rollRad);
      leftRig.root.position.set(0, baseGroundY + lift + state.left.y, state.left.z);
      leftRig.root.rotation.set(state.left.pitchRad, leftYaw, state.left.rollRad);
    }
    if (rightRig && rightBounds) {
      const lift = state.right.falling ? rightBounds.halfH * 0.25 : clearanceLift(rightBounds, state.right.pitchRad, state.right.rollRad);
      rightRig.root.position.set(0, baseGroundY + lift + state.right.y, state.right.z);
      rightRig.root.rotation.set(state.right.pitchRad, rightYaw, state.right.rollRad);
    }

    if (arena) {
      const ropeY = baseGroundY + 0.9;
      const span = Math.max(0.5, state.right.z - state.left.z);
      arena.cableMesh.visible = plan.clashStyle === 'tug';
      arena.cableMesh.scale.set(1, 1, span);
      arena.cableMesh.position.set(0, ropeY, (state.left.z + state.right.z) * 0.5);
      arena.markerGroup.position.set(0, baseGroundY, state.markerZ);
      arena.markerGroup.rotation.y = Math.sin(state.elapsedSec * 9) * 0.14;
      arena.pushBarMesh.visible = plan.clashStyle === 'push';
      arena.pushBarMesh.position.set(0, baseGroundY + 1.0, state.markerZ);
    }

    for (const ev of events) {
      if (ev.type === 'match_ko') {
        const loserZ = ev.winnerSide === 'left' ? state.right.z : state.left.z;
        fx.emitBurst(0, baseGroundY + 1.6, loserZ, 26);
      } else if (ev.type === 'cliff_drop') {
        const sideSt = ev.side === 'left' ? state.left : state.right;
        fx.emitBurst(0, baseGroundY + 0.8, sideSt.z, 22);
      } else if (ev.type === 'cliff_splash') {
        const sideSt = ev.side === 'left' ? state.left : state.right;
        fx.emitBurst(0, baseGroundY + sideSt.y + 1.2, sideSt.z, 34);
      } else if (ev.type === 'power_surge') {
        const sz = ev.side === 'left' ? state.left.z : state.right.z;
        fx.emitBurst(0, baseGroundY + 0.8, sz, 10);
      } else if (ev.type === 'champion_crowned') {
        fx.emitBurst(0, baseGroundY + 3.2, state.markerZ, 30);
      }
    }

    if (state.phase === 'clashing' && Math.random() < 0.45) {
      fx.emitSmoke((Math.random() - 0.5) * 2.2, baseGroundY + 0.3, state.left.z, false);
      fx.emitSmoke((Math.random() - 0.5) * 2.2, baseGroundY + 0.3, state.right.z, false);
    }
    fx.step(dt, () => baseGroundY - 36);

    const fallingSide = state.left.falling ? state.left : state.right.falling ? state.right : null;
    const focusY = fallingSide
      ? baseGroundY + 1.6 + Math.max(-9.5, fallingSide.y * 0.36)
      : baseGroundY + 1.6;
    const focusZ = fallingSide
      ? state.markerZ * 0.55 + fallingSide.z * 0.45
      : state.markerZ;
    return { x: 0, y: focusY, z: focusZ };
  }

  function dispose(): void {
    arena?.dispose();
    arena = null;
    fx.clear();
    clearRigs();
    while (arenaGroup.children.length > 0) arenaGroup.remove(arenaGroup.children[0]);
    activePlan = null;
  }

  return { root, populate, applyState, dispose };
}

export type TugOfWarStage = ReturnType<typeof createTugOfWarStage>;
