import * as THREE from 'three';
import { computeMonsterStompPose } from '../../sim/actorModes.ts';
import {
  computeNinjaJumpSlashFrame,
  isHeroCharacter,
  isMonsterAsset,
  isNinjaAsset,
} from '../../sim/battle.ts';
import {
  CHARACTER_JUMP_IMPULSE,
  stepGroundJump,
  type VehicleDynState,
} from '../../sim/physics.ts';
import { isHeavyStructure, isSolidObstacle, isTreeAsset } from '../../sim/pluggable.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { getWeaponForObject } from '../../sim/weapons.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { NinjaLeapState } from './robloxWalkPoseStep.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface PlayerCharacterDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  damageMap: Map<string, number>;
  ninjaLeapMap: Map<string, NinjaLeapState>;
  knockbackMap: Map<
    string,
    { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; recoverAt: number; cooldownUntil: number }
  >;
  ballVelMap: Map<string, { vx: number; vy: number; vz: number; yOff: number }>;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  keys: Set<string>;
  consumePendingSpaceJump: () => boolean;
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  animateRobloxWalkPose: (rig: ModelRig, id: string, speed: number, celebrating: boolean, isNinja: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  triggerTreeTopple: (oid: string, nx: number, nz: number, speed: number) => void;
  triggerSmashLaunch: (oid: string, nx: number, nz: number, speed: number, isHeavy: boolean, speakEdu: boolean) => void;
  blastWorldProps: (origin: { x: number; y: number; z: number }, radius: number, force: number) => void;
}

export function stepPlayerCharacter(
  deps: PlayerCharacterDeps,
  state: { cameraShake: number },
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activeEntry: SceneRigEntry,
  ds: VehicleDynState,
  input: { throttle: number; steer: number },
  boundsHalf: number,
  dt: number,
  clockElapsed: number,
): VehicleDynState {
  const charSpeed = input.throttle * activeEntry.meta.maxSpeed;
  const nextRot = ds.rotationY + input.steer * 2.8 * dt;
  let nx = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, ds.position.x - Math.sin(nextRot) * charSpeed * dt));
  let nz = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, ds.position.z - Math.cos(nextRot) * charSpeed * dt));
  const manualLeap = isNinjaAsset(activeEntry.meta) ? deps.ninjaLeapMap.get(activeEntry.meta.id) : undefined;
  let manualLeapY = 0;

  if (manualLeap && clockElapsed - manualLeap.startedAt < manualLeap.duration) {
    const lp = (clockElapsed - manualLeap.startedAt) / manualLeap.duration;
    const jFrame = computeNinjaJumpSlashFrame(lp, manualLeap.peak, manualLeap.comboStep);
    manualLeapY = jFrame.yOffset;
    nx = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, nx + manualLeap.dirX * manualLeap.dashSpeed * jFrame.forwardBurst * dt));
    nz = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, nz + manualLeap.dirZ * manualLeap.dashSpeed * jFrame.forwardBurst * dt));
    if (jFrame.shouldTriggerTrail && Math.random() < 0.55) {
      deps.realisticVfx.emitMist(
        new THREE.Vector3(nx, deps.sampleWorldGround(cur.terrain, objs, nx, nz) + manualLeapY + 1.0, nz),
        manualLeap.comboStep === 2 ? '#e0f2fe' : '#38bdf8',
        2,
        0.75,
      );
    }
    if (jFrame.shouldTriggerImpact && !manualLeap.impactDone) {
      manualLeap.impactDone = true;
      const isFinisher = manualLeap.comboStep === 2;
      const spec = getWeaponForObject(activeEntry.meta);
      const groundAt = deps.sampleWorldGround(cur.terrain, objs, nx, nz);
      deps.weaponFx.spawnCrossSlash(
        new THREE.Vector3(nx, groundAt + 0.55, nz), nextRot,
        isFinisher ? 6.4 : 5.0, isFinisher ? '#fef08a' : '#ff4d00',
        isFinisher ? 0.54 : 0.46, isFinisher,
      );
      deps.weaponFx.spawnWave(
        new THREE.Vector3(nx, groundAt, nz),
        isFinisher ? 13 : 8.5, isFinisher ? 0.5 : 0.38,
        isFinisher ? '#ff6a00' : '#ff4500',
      );
      deps.realisticVfx.emitFireExplosion(
        new THREE.Vector3(nx + manualLeap.dirX * 1.9, groundAt + 1.0, nz + manualLeap.dirZ * 1.9),
        isFinisher ? 1.55 : 1.15, isFinisher ? 30 : 20, '#ff4d00',
      );
      cur.audioEngine.playWeaponFire('katana_slash', { priority: true, distanceScale: 1 });
      state.cameraShake = Math.max(state.cameraShake, isFinisher ? 0.38 : 0.25);
      const hitReach = spec.blastRadius + (isFinisher ? 3.5 : 2.2);
      deps.rigMap.forEach((o, oid) => {
        if (oid === activeEntry.meta.id || !o.rig.root.visible) return;
        const dx = o.rig.root.position.x - nx;
        const dz = o.rig.root.position.z - nz;
        const d = Math.hypot(dx, dz);
        if (d > hitReach) return;
        const len = d || 1;
        if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
          const od = deps.dynMap.get(oid);
          if (od) {
            od.position.x += (dx / len) * (isFinisher ? 5.8 : 3.8);
            od.position.z += (dz / len) * (isFinisher ? 5.8 : 3.8);
            od.speed = -spec.knockback * (isFinisher ? 0.65 : 0.45);
            o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
          }
          deps.damageMap.set(oid, Math.min(1, (deps.damageMap.get(oid) ?? 0) + Math.max(0.22, spec.damage * (isFinisher ? 0.85 : 0.6))));
          deps.realisticVfx.emitSparks(o.rig.root.position, 16, 1.1);
        } else if (o.meta.interaction === 'character') {
          o.rig.root.position.x += (dx / len) * (isFinisher ? 6.4 : 4.4);
          o.rig.root.position.z += (dz / len) * (isFinisher ? 6.4 : 4.4);
          deps.realisticVfx.emitSparks(o.rig.root.position, 16, 1.1);
          cur.audioEngine.playVocalReaction(Math.random() < 0.6 ? 'yelp' : 'scream', { distanceScale: 0.75 });
        } else if (o.meta.interaction === 'animal') {
          const kick = isFinisher ? 15 : 11;
          deps.knockbackMap.set(oid, {
            vx: (dx / len) * kick, vy: 10.5, vz: (dz / len) * kick, yOff: 0,
            spinX: 7.5, spinZ: 4.5, recoverAt: clockElapsed + 2.2, cooldownUntil: clockElapsed + 2.8,
          });
          deps.realisticVfx.emitSparks(o.rig.root.position, 14, 1.0);
        } else if (o.meta.interaction === 'dynamic') {
          deps.ballVelMap.set(oid, { vx: (dx / len) * 18, vy: 8.5, vz: (dz / len) * 18, yOff: deps.ballVelMap.get(oid)?.yOff ?? 0 });
          deps.spawnBurst(o.rig.root.position, o.meta.color, 8);
        } else if (isTreeAsset(o.meta.assetId)) {
          deps.triggerTreeTopple(oid, dx / len, dz / len, isFinisher ? 22 : 16);
        } else if (o.meta.interaction === 'destructible' || o.meta.assetId === 'domino_block' || isSolidObstacle(o.meta)) {
          deps.triggerSmashLaunch(oid, dx / len, dz / len, isFinisher ? 22 : 16, isHeavyStructure(o.meta.assetId), true);
        }
      });
      deps.blastWorldProps({ x: nx, y: groundAt, z: nz }, hitReach, isFinisher ? 22 : 16);
    }
    if (jFrame.phase === 'recover' && !manualLeap.landingDone) {
      manualLeap.landingDone = true;
      const groundAt = deps.sampleWorldGround(cur.terrain, objs, nx, nz);
      deps.realisticVfx.emitSmoke(new THREE.Vector3(nx, groundAt + 0.25, nz), '#cbd5e1', 5, 1.1, 0.42);
    }
  }

  const ny = deps.sampleWorldGround(cur.terrain, objs, nx, nz);
  const wantCharJump = (deps.consumePendingSpaceJump() || deps.keys.has('Space')) && manualLeapY <= 0.01;
  const charJump = stepGroundJump(
    Math.max(ny, ds.position.y - (manualLeapY > 0 ? manualLeapY : 0)),
    ny, ds.verticalVel, wantCharJump, dt, CHARACTER_JUMP_IMPULSE,
  );
  if (charJump.justJumped) {
    cur.audioEngine.playBoing();
    deps.realisticVfx.emitSmoke(new THREE.Vector3(nx, ny + 0.2, nz), '#cbd5e1', 4, 0.8, 0.35);
  } else if (charJump.justLanded) {
    deps.realisticVfx.emitSmoke(new THREE.Vector3(nx, ny + 0.2, nz), '#cbd5e1', 5, 0.95, 0.38);
  }
  const totalCharAir = charJump.heightAboveGround + manualLeapY;
  activeEntry.shadowDisc.scale.setScalar(totalCharAir > 0.15 ? Math.max(0.42, 1 - totalCharAir * 0.085) : 1);

  if (isHeroCharacter(activeEntry.meta)) {
    deps.animateRobloxWalkPose(activeEntry.rig, activeEntry.meta.id, Math.abs(charSpeed), totalCharAir > 0.25, isNinjaAsset(activeEntry.meta));
  } else if (isMonsterAsset(activeEntry.meta)) {
    const mp = computeMonsterStompPose(clockElapsed, Math.abs(charSpeed), deps.hashPhaseSeed(activeEntry.meta.id), null);
    if (activeEntry.rig.limbs.length >= 4) {
      activeEntry.rig.limbs[0].rotation.x = mp.legLX;
      activeEntry.rig.limbs[1].rotation.x = mp.legRX;
      activeEntry.rig.limbs[2].rotation.x = mp.armLX;
      activeEntry.rig.limbs[3].rotation.x = mp.armRX;
    }
    activeEntry.rig.bodyGroup.position.y = mp.bodyY;
    activeEntry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
  } else {
    activeEntry.rig.limbs.forEach((l, i) => {
      l.rotation.x = Math.sin(clockElapsed * 8 + i * Math.PI) * (Math.abs(charSpeed) > 0.2 ? 0.55 : 0.05);
    });
  }

  return {
    ...ds,
    position: { x: nx, y: charJump.y + manualLeapY, z: nz },
    rotationY: nextRot,
    speed: charSpeed,
    verticalVel: charJump.verticalVel,
  };
}
