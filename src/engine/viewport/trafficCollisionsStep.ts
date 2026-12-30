import * as THREE from 'three';
import { computeCirclePush, type VehicleDynState } from '../../sim/physics.ts';
import { isHeavyStructure, isSolidObstacle, isTreeAsset } from '../../sim/pluggable.ts';
import { triggerSlowMo, type SlowMoState } from '../../sim/realism.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import {
  isAutonomousTrafficEligible,
  shouldTriggerCameraShake,
  type TrafficAgentState,
} from '../../sim/traffic.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { TreeToppleState } from './destructibleTriggers.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface TrafficCollisionsState {
  lastCrashSpot: { x: number; z: number; at: number } | null;
  cameraShake: number;
  slowMoState: SlowMoState;
}

export interface TrafficCollisionsDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  trafficAgentMap: Map<string, TrafficAgentState>;
  brokenSet: Set<string>;
  smashFlyMap: Map<string, unknown>;
  treeToppleMap: Map<string, TreeToppleState>;
  ballVelMap: Map<string, { vx: number; vy: number; vz: number; yOff: number }>;
  vehiclePairCrashCooldown: Map<string, number>;
  realisticVfx: RealisticVfxSystem;
  camera?: THREE.PerspectiveCamera;
  handlePlaygroundInteraction: (entry: SceneRigEntry, other: SceneRigEntry, speed: number) => void;
  triggerTreeTopple: (id: string, dx: number, dz: number, force: number) => void;
  triggerSmashLaunch: (id: string, dx: number, dz: number, force: number, isHeavy: boolean, speakEdu: boolean) => void;
  collideActorWithWorldProps: (
    pos: THREE.Vector3,
    rad: number,
    speedAbs: number,
    isPlayer: boolean,
    pushFn: (dx: number, dz: number) => void,
    onBounce: (isHeavy: boolean) => void,
  ) => void;
  spawnCrashDebris: (pos: THREE.Vector3, count: number, colorHex: string) => void;
  applyVehicleFireDamage: (vid: string, deltaDmg: number) => void;
}

export function stepTrafficPropCollision(
  deps: TrafficCollisionsDeps,
  entry: SceneRigEntry,
  id: string,
  prevDyn: VehicleDynState,
  speed: number,
): void {
  const tRad = Math.max(entry.meta.halfExtents.x, entry.meta.halfExtents.z) * 0.74 * entry.meta.scale;
  deps.rigMap.forEach((other, oid) => {
    if (oid === id || deps.brokenSet.has(oid) || deps.smashFlyMap.has(oid) || !other.rig.root.visible) return;
    if (
      other.meta.assetId === 'trampoline' ||
      other.meta.assetId === 'domino_block' ||
      other.meta.assetId === 'swing_gate' ||
      other.meta.assetId === 'foam_car_wash' ||
      other.meta.assetId === 'wobble_bridge'
    ) {
      deps.handlePlaygroundInteraction(entry, other, speed);
      return;
    }
    if (isTreeAsset(other.meta.assetId)) {
      if (deps.treeToppleMap.has(oid)) return;
      const hit = computeCirclePush(entry.rig.root.position, tRad, other.rig.root.position, 1.05 * other.meta.scale);
      if (hit.colliding) {
        deps.triggerTreeTopple(oid, hit.nx, hit.nz, Math.max(10, Math.abs(speed)));
        prevDyn.speed *= 0.65;
        entry.rig.root.position.x -= hit.nx * (hit.overlap + 0.08);
        entry.rig.root.position.z -= hit.nz * (hit.overlap + 0.08);
        prevDyn.position.x = entry.rig.root.position.x;
        prevDyn.position.z = entry.rig.root.position.z;
      }
    } else if (other.meta.interaction === 'destructible') {
      const hit = computeCirclePush(
        entry.rig.root.position, tRad, other.rig.root.position,
        Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
      );
      if (hit.colliding) {
        deps.triggerSmashLaunch(oid, hit.nx, hit.nz, Math.max(9, Math.abs(speed)), false, false);
      }
    } else if (other.meta.interaction === 'dynamic') {
      const hit = computeCirclePush(entry.rig.root.position, tRad, other.rig.root.position, other.meta.halfExtents.x * other.meta.scale);
      if (hit.colliding) {
        const imp = Math.max(9, Math.abs(speed) * 1.6);
        deps.ballVelMap.set(oid, { vx: hit.nx * imp, vy: 6.8, vz: hit.nz * imp, yOff: deps.ballVelMap.get(oid)?.yOff ?? 0 });
        other.rig.root.position.x += hit.nx * (hit.overlap + 0.12);
        other.rig.root.position.z += hit.nz * (hit.overlap + 0.12);
      }
    } else if (isSolidObstacle(other.meta) || (other.meta.interaction === 'trailer' && other.meta.hitchedToId !== id)) {
      const obsRad =
        other.meta.assetId === 'street_lamp'
          ? 0.65 * other.meta.scale
          : Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.78 * other.meta.scale;
      const hit = computeCirclePush(entry.rig.root.position, tRad, other.rig.root.position, obsRad);
      if (hit.colliding) {
        const isHeavy = isHeavyStructure(other.meta.assetId);
        entry.rig.root.position.x -= hit.nx * (hit.overlap + 0.1);
        entry.rig.root.position.z -= hit.nz * (hit.overlap + 0.1);
        prevDyn.position.x = entry.rig.root.position.x;
        prevDyn.position.z = entry.rig.root.position.z;
        if (Math.abs(speed) > 2.2) {
          deps.triggerSmashLaunch(oid, hit.nx, hit.nz, Math.max(10, Math.abs(speed)), isHeavy, false);
          prevDyn.speed *= isHeavy ? -0.35 : 0.72;
        } else {
          prevDyn.speed *= -0.4;
        }
        deps.trafficAgentMap.delete(id);
      }
    }
  });
  deps.collideActorWithWorldProps(
    entry.rig.root.position, tRad, Math.abs(prevDyn.speed), false,
    (dx, dz) => {
      entry.rig.root.position.x += dx;
      entry.rig.root.position.z += dz;
      prevDyn.position.x = entry.rig.root.position.x;
      prevDyn.position.z = entry.rig.root.position.z;
    },
    (isHeavy) => {
      prevDyn.speed *= isHeavy ? -0.35 : 0.68;
      deps.trafficAgentMap.delete(id);
    },
  );
}

export function stepTrafficVehiclePairCollisions(
  deps: TrafficCollisionsDeps,
  state: TrafficCollisionsState,
  cur: SimulatorViewportProps,
  primaryVehicleId: string | null,
  clockElapsed: number,
): void {
  const movers = Array.from(deps.rigMap.entries()).filter(([, e]) => isAutonomousTrafficEligible(e.meta));
  for (let i = 0; i < movers.length; i++) {
    const [aid, a] = movers[i];
    const aRad = Math.max(a.meta.halfExtents.x, a.meta.halfExtents.z) * 0.74 * a.meta.scale;
    for (let j = i + 1; j < movers.length; j++) {
      const [bid, b] = movers[j];
      if (Math.abs(a.rig.root.position.y - b.rig.root.position.y) > 4.5) continue;
      const bRad = Math.max(b.meta.halfExtents.x, b.meta.halfExtents.z) * 0.74 * b.meta.scale;
      const hit = computeCirclePush(a.rig.root.position, aRad, b.rig.root.position, bRad);
      if (!hit.colliding) continue;

      const pairKey = aid < bid ? `${aid}|${bid}` : `${bid}|${aid}`;
      const lastHit = deps.vehiclePairCrashCooldown.get(pairKey) ?? -99;
      const push = hit.overlap * 0.52 + 0.12;
      a.rig.root.position.x -= hit.nx * push;
      a.rig.root.position.z -= hit.nz * push;
      b.rig.root.position.x += hit.nx * push;
      b.rig.root.position.z += hit.nz * push;

      const aDyn = deps.dynMap.get(aid);
      const bDyn = deps.dynMap.get(bid);
      if (aDyn) { aDyn.position.x = a.rig.root.position.x; aDyn.position.z = a.rig.root.position.z; }
      if (bDyn) { bDyn.position.x = b.rig.root.position.x; bDyn.position.z = b.rig.root.position.z; }

      if (clockElapsed - lastHit > 0.65) {
        deps.vehiclePairCrashCooldown.set(pairKey, clockElapsed);
        const impact = Math.max(6, Math.abs(aDyn?.speed ?? 8) + Math.abs(bDyn?.speed ?? 8));
        deps.trafficAgentMap.delete(aid);
        deps.trafficAgentMap.delete(bid);
        if (aDyn) aDyn.speed *= -0.4;
        if (bDyn) bDyn.speed *= -0.4;

        const midPos = new THREE.Vector3(
          (a.rig.root.position.x + b.rig.root.position.x) * 0.5,
          (a.rig.root.position.y + b.rig.root.position.y) * 0.5 + 1.0,
          (a.rig.root.position.z + b.rig.root.position.z) * 0.5,
        );
        deps.realisticVfx.emitSparks(midPos, 16, 1.2);
        deps.realisticVfx.emitSmoke(midPos, '#475569', 2, 0.85, 0.45);
        if (impact > 12) deps.spawnCrashDebris(midPos, 5, a.meta.color);
        state.lastCrashSpot = { x: midPos.x, z: midPos.z, at: clockElapsed };
        const crashGain = deps.camera ? computeSpatialGain(deps.camera.position, midPos, 'crash') : 1;
        if (crashGain > 0.02) cur.audioEngine.playCrash(Math.min(1, impact / 22), crashGain);
        if (shouldTriggerCameraShake([aid, bid], primaryVehicleId)) {
          state.cameraShake = Math.max(state.cameraShake, Math.min(0.45, impact / 45));
          if (impact > 15 && (cur.runSettings.crashSlowMo ?? true)) {
            state.slowMoState = triggerSlowMo(midPos, 1.15);
          }
        }
        const dmgAmount = Math.min(0.38, 0.16 + impact / 110);
        deps.applyVehicleFireDamage(aid, dmgAmount);
        deps.applyVehicleFireDamage(bid, dmgAmount);
      }
    }
  }
}
