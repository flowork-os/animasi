import type * as THREE from 'three';
import { computeCirclePush, type VehicleDynState } from '../../sim/physics.ts';
import { computeBounceSpeed, isHeavyStructure, isSolidObstacle } from '../../sim/pluggable.ts';
import { shouldTriggerCameraShake, shouldTriggerEduTts } from '../../sim/traffic.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface PlayerSolidCollisionDeps {
  dynMap: Map<string, VehicleDynState>;
  realisticVfx: RealisticVfxSystem;
  triggerSmashLaunch: (oid: string, nx: number, nz: number, speed: number, isHeavy: boolean, speakEdu: boolean) => void;
  applyVehicleFireDamage: (vid: string, deltaDmg: number) => void;
}

export interface PlayerSolidCollisionState {
  cameraShake: number;
  lastSolidBounceAt: number;
}

export function stepPlayerSolidCollision(
  deps: PlayerSolidCollisionDeps,
  state: PlayerSolidCollisionState,
  cur: SimulatorViewportProps,
  activeEntry: SceneRigEntry,
  other: SceneRigEntry,
  oid: string,
  nextState: VehicleDynState,
  punchReach: number,
  isRoblox: boolean,
  isVehicle: boolean,
  primaryVehicleId: string | null,
  clockElapsed: number,
  triggerRobloxPunch: (targetPos: THREE.Vector3, oid: string) => boolean,
): void {
  const obsRad =
    other.meta.assetId === 'street_lamp'
      ? 0.65 * other.meta.scale
      : Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.78 * other.meta.scale;
  const hit = computeCirclePush(nextState.position, punchReach, other.rig.root.position, obsRad);
  if (!hit.colliding) return;
  const impactSpd = isRoblox ? 16 : Math.abs(nextState.speed);

  if (other.meta.interaction === 'vehicle') {
    if (isRoblox) {
      if (triggerRobloxPunch(other.rig.root.position, oid)) {
        const otherDyn = deps.dynMap.get(oid);
        if (otherDyn) {
          otherDyn.position.x += hit.nx * 1.4;
          otherDyn.position.z += hit.nz * 1.4;
          otherDyn.speed = Math.max(otherDyn.speed, 9);
          other.rig.root.position.set(otherDyn.position.x, otherDyn.position.y, otherDyn.position.z);
        } else {
          other.rig.root.position.x += hit.nx * 1.4;
          other.rig.root.position.z += hit.nz * 1.4;
        }
        deps.realisticVfx.emitSparks(other.rig.root.position, 14, 1.1);
        deps.applyVehicleFireDamage(oid, 0.22);
      }
      return;
    }
    nextState.position.x -= hit.nx * (hit.overlap + 0.08);
    nextState.position.z -= hit.nz * (hit.overlap + 0.08);
    const otherDyn = deps.dynMap.get(oid);
    if (otherDyn) {
      otherDyn.position.x += hit.nx * (hit.overlap + 0.35);
      otherDyn.position.z += hit.nz * (hit.overlap + 0.35);
      otherDyn.speed = Math.max(otherDyn.speed, impactSpd * 0.55);
      other.rig.root.position.set(otherDyn.position.x, otherDyn.position.y, otherDyn.position.z);
    } else {
      other.rig.root.position.x += hit.nx * (hit.overlap + 0.8);
      other.rig.root.position.z += hit.nz * (hit.overlap + 0.8);
    }
    if (impactSpd > 1.8 && clockElapsed - state.lastSolidBounceAt > 0.14) {
      state.lastSolidBounceAt = clockElapsed;
      nextState.speed = computeBounceSpeed(nextState.speed, 0.42);
      if (shouldTriggerCameraShake([activeEntry.meta.id, oid], primaryVehicleId)) {
        state.cameraShake = Math.min(0.85, (impactSpd / 20) * 0.7);
      }
      deps.realisticVfx.emitSparks(other.rig.root.position, 18, 1.3);
      deps.realisticVfx.emitSmoke(other.rig.root.position, '#475569', 2, 0.9, 0.48);
      cur.audioEngine.playCrash(Math.min(1, impactSpd / 18));
      if (impactSpd >= 11) {
        cur.audioEngine.playVocalReaction(Math.random() < 0.5 ? 'yelp' : 'groan', { distanceScale: 0.78 });
      }
      if (isVehicle) {
        deps.applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.32, (impactSpd / 32) * 0.28));
        deps.applyVehicleFireDamage(oid, 0.26);
      }
    }
    deps.dynMap.set(activeEntry.meta.id, nextState);
    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
    return;
  }

  if (isSolidObstacle(other.meta) && nextState.position.y > other.rig.root.position.y + other.meta.halfExtents.y * 2 * other.meta.scale + 0.15) {
    return;
  }
  if (isRoblox || impactSpd > 2.0) {
    const isHeavy = isHeavyStructure(other.meta.assetId);
    if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
    deps.triggerSmashLaunch(oid, hit.nx, hit.nz, impactSpd, isHeavy, shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId));
    if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
      state.cameraShake = Math.min(0.95, (impactSpd / 18) * (isHeavy ? 0.85 : 0.45) * (isRoblox ? 0.35 : 1));
    }
    if (!isRoblox && isHeavy) {
      nextState.position.x -= hit.nx * (hit.overlap + 0.08);
      nextState.position.z -= hit.nz * (hit.overlap + 0.08);
      nextState.speed *= 0.45;
      deps.dynMap.set(activeEntry.meta.id, nextState);
      activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
      if (isVehicle) deps.applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.32, (impactSpd / 32) * 0.28));
    }
  } else {
    nextState.position.x -= hit.nx * (hit.overlap + 0.06);
    nextState.position.z -= hit.nz * (hit.overlap + 0.06);
    nextState.speed *= 0.25;
    deps.dynMap.set(activeEntry.meta.id, nextState);
    activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
  }
}
