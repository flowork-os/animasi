import * as THREE from 'three';
import { isHeroCharacter } from '../../sim/battle.ts';
import { getAnimalEduInfo } from '../../sim/edu.ts';
import { computeCirclePush, type VehicleDynState } from '../../sim/physics.ts';
import { isSolidObstacle, isTreeAsset } from '../../sim/pluggable.ts';
import { shouldTriggerCameraShake, shouldTriggerEduTts } from '../../sim/traffic.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import { stepPlayerSolidCollision } from './playerCollisionsSolid.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface PlayerCollisionsDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  brokenSet: Set<string>;
  smashFlyMap: Map<string, unknown>;
  treeToppleMap: Map<string, unknown>;
  gateCooldownMap: Map<string, number>;
  robloxPunchCooldownMap: Map<string, number>;
  robloxPunchUntilMap: Map<string, number>;
  ballVelMap: Map<string, { vx: number; vy: number; vz: number; yOff: number }>;
  ballVoiceCooldownMap: Map<string, number>;
  knockbackMap: Map<
    string,
    { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; recoverAt: number; cooldownUntil: number }
  >;
  realisticVfx: RealisticVfxSystem;
  handleColorTunnelPass: (actor: SceneRigEntry, other: SceneRigEntry) => void;
  handleColorGaragePass: (actor: SceneRigEntry, other: SceneRigEntry) => void;
  handlePlaygroundInteraction: (actor: SceneRigEntry, other: SceneRigEntry, speed: number) => boolean;
  triggerTreeTopple: (oid: string, nx: number, nz: number, speed: number) => void;
  triggerSmashLaunch: (oid: string, nx: number, nz: number, speed: number, isHeavy: boolean, speakEdu: boolean) => void;
  applyVehicleFireDamage: (vid: string, deltaDmg: number) => void;
  collideActorWithWorldProps: (
    pos: { x: number; y: number; z: number },
    radius: number,
    speed: number,
    isHero: boolean,
    pushFn: (dx: number, dz: number) => void,
    onHit: (isHeavy: boolean) => void,
  ) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
}

export interface PlayerCollisionsState {
  gateCount: number;
  cameraShake: number;
  lastSolidBounceAt: number;
}

export function stepPlayerCollisions(
  deps: PlayerCollisionsDeps,
  state: PlayerCollisionsState,
  cur: SimulatorViewportProps,
  activeEntry: SceneRigEntry,
  nextState: VehicleDynState,
  primaryVehicleId: string | null,
  isAircraft: boolean,
  isVehicle: boolean,
  clockElapsed: number,
): void {
  const isRoblox = isHeroCharacter(activeEntry.meta);
  const pRadius = Math.max(activeEntry.meta.halfExtents.x, activeEntry.meta.halfExtents.z) * 0.72 * activeEntry.meta.scale;
  const punchReach = isRoblox ? pRadius + 1.55 : pRadius;
  const triggerRobloxPunch = (targetPos: THREE.Vector3, oid: string) => {
    const cdKey = `${activeEntry.meta.id}:${oid}`;
    if (clockElapsed - (deps.robloxPunchCooldownMap.get(cdKey) ?? -99) < 0.36) return false;
    deps.robloxPunchCooldownMap.set(cdKey, clockElapsed);
    deps.robloxPunchUntilMap.set(activeEntry.meta.id, clockElapsed + 0.32);
    deps.spawnBurst(new THREE.Vector3(targetPos.x, targetPos.y + 1.35, targetPos.z), '#fef08a', 10);
    cur.audioEngine.playCrash(0.28);
    return true;
  };

  deps.rigMap.forEach((other, oid) => {
    if (oid === activeEntry.meta.id || deps.brokenSet.has(oid) || deps.smashFlyMap.has(oid) || !other.rig.root.visible) return;
    if (other.meta.assetId === 'ring_gate') {
      const cdKey = `${activeEntry.meta.id}:${oid}`;
      if (clockElapsed - (deps.gateCooldownMap.get(cdKey) ?? -99) > 4.0 && activeEntry.rig.root.position.distanceTo(other.rig.root.position) < 4.5 * other.meta.scale) {
        deps.gateCooldownMap.set(cdKey, clockElapsed);
        state.gateCount += 1;
        deps.triggerPartyEffects(other.rig.root.position, true);
        cur.audioEngine.playGateDing();
      }
    } else if (other.meta.assetId === 'color_tunnel') {
      deps.handleColorTunnelPass(activeEntry, other);
    } else if (other.meta.assetId === 'color_garage') {
      deps.handleColorGaragePass(activeEntry, other);
    } else if (deps.handlePlaygroundInteraction(activeEntry, other, nextState.speed)) {
      return;
    } else if (isTreeAsset(other.meta.assetId)) {
      if (deps.treeToppleMap.has(oid)) return;
      const hit = computeCirclePush(nextState.position, punchReach, other.rig.root.position, 1.05 * other.meta.scale);
      if (hit.colliding) {
        if (isRoblox || Math.abs(nextState.speed) > 1.2) {
          const impactSpd = isRoblox ? 18 : Math.abs(nextState.speed);
          if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
          deps.triggerTreeTopple(oid, hit.nx, hit.nz, impactSpd);
          if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
            state.cameraShake = Math.min(0.65, (impactSpd / 20) * (isRoblox ? 0.25 : 0.5));
          }
          if (!isRoblox) {
            nextState.position.x -= hit.nx * (hit.overlap + 0.06);
            nextState.position.z -= hit.nz * (hit.overlap + 0.06);
            nextState.speed *= 0.72;
            deps.dynMap.set(activeEntry.meta.id, nextState);
            activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
            if (isVehicle) deps.applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.16, (impactSpd / 38) * 0.16));
          }
        } else {
          nextState.position.x -= hit.nx * (hit.overlap + 0.06);
          nextState.position.z -= hit.nz * (hit.overlap + 0.06);
          nextState.speed *= 0.25;
          deps.dynMap.set(activeEntry.meta.id, nextState);
          activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
        }
      }
    } else if (other.meta.interaction === 'destructible') {
      if (nextState.position.y > other.rig.root.position.y + other.meta.halfExtents.y * 2 * other.meta.scale + 0.15) return;
      const hit = computeCirclePush(
        nextState.position, punchReach, other.rig.root.position,
        Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
      );
      if (hit.colliding) {
        if (isRoblox || Math.abs(nextState.speed) > 1.2) {
          if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
          deps.triggerSmashLaunch(oid, hit.nx, hit.nz, isRoblox ? 18 : Math.abs(nextState.speed), false, shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId));
        } else {
          nextState.position.x -= hit.nx * (hit.overlap + 0.05);
          nextState.position.z -= hit.nz * (hit.overlap + 0.05);
          nextState.speed *= 0.25;
          deps.dynMap.set(activeEntry.meta.id, nextState);
          activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
        }
      }
    } else if (other.meta.interaction === 'dynamic') {
      const hit = computeCirclePush(nextState.position, punchReach, other.rig.root.position, other.meta.halfExtents.x * other.meta.scale);
      if (hit.colliding) {
        if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
        const impulse = Math.max(8.5, (isRoblox ? 14 : Math.abs(nextState.speed)) * 1.9);
        const prev = deps.ballVelMap.get(oid);
        deps.ballVelMap.set(oid, {
          vx: hit.nx * impulse, vy: Math.max(prev?.vy ?? 0, 6.8 + Math.min(6, Math.abs(nextState.speed) * 0.32)),
          vz: hit.nz * impulse, yOff: prev?.yOff ?? 0,
        });
        other.rig.root.position.x += hit.nx * hit.overlap;
        other.rig.root.position.z += hit.nz * hit.overlap;
        deps.spawnBurst(other.rig.root.position, other.meta.color, 8);
        if (shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId)) {
          if (clockElapsed - (deps.ballVoiceCooldownMap.get(oid) ?? -99) > 1.1) {
            deps.ballVoiceCooldownMap.set(oid, clockElapsed);
            const shapeLang = cur.globalLang === 'id' || cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
            cur.audioEngine.playShapeVoice('sphere', shapeLang);
            cur.onShapeHit?.('Sphere', other.meta.color);
          } else {
            cur.audioEngine.playBoing();
          }
        }
      }
    } else if (other.meta.interaction === 'character' || other.meta.interaction === 'animal') {
      const kbPrev = deps.knockbackMap.get(oid);
      if (kbPrev && clockElapsed < kbPrev.cooldownUntil) return;
      const hit = computeCirclePush(
        nextState.position, punchReach, other.rig.root.position,
        Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
      );
      if (hit.colliding) {
        if (isRoblox || Math.abs(nextState.speed) > 1.0) {
          if (isRoblox) triggerRobloxPunch(other.rig.root.position, oid);
          const kick = Math.max(10, (isRoblox ? 13 : Math.abs(nextState.speed)) * 1.55);
          deps.knockbackMap.set(oid, {
            vx: hit.nx * kick, vy: 10.6, vz: hit.nz * kick, yOff: 0,
            spinX: (Math.random() > 0.5 ? 1 : -1) * 8.4, spinZ: (Math.random() - 0.5) * 6.8,
            recoverAt: clockElapsed + 2.4, cooldownUntil: clockElapsed + 3.2,
          });
          deps.spawnBurst(other.rig.root.position, '#fef08a', 12);
          if (shouldTriggerEduTts(activeEntry.meta.id, primaryVehicleId)) {
            if (other.meta.interaction === 'animal') {
              if (cur.quizTargetId && oid === cur.quizTargetId) {
                cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
                deps.triggerPartyEffects(other.rig.root.position, true);
                cur.onQuizHit?.(oid);
              } else if (getAnimalEduInfo(other.meta.assetId)) {
                cur.audioEngine.playAnimalVoice(other.meta.assetId, cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
                cur.onAnimalHit?.(other.meta.assetId);
              } else {
                cur.audioEngine.playCartoonScream('animal');
              }
            } else {
              cur.audioEngine.playCartoonScream('human');
            }
          }
        } else {
          nextState.position.x -= hit.nx * (hit.overlap + 0.05);
          nextState.position.z -= hit.nz * (hit.overlap + 0.05);
          deps.dynMap.set(activeEntry.meta.id, nextState);
          activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
        }
      }
    } else if (
      !isAircraft &&
      (isSolidObstacle(other.meta) ||
        (other.meta.interaction === 'vehicle' && other.meta.id !== activeEntry.meta.id) ||
        (other.meta.interaction === 'trailer' && other.meta.hitchedToId !== activeEntry.meta.id))
    ) {
      stepPlayerSolidCollision(
        deps, state, cur, activeEntry, other, oid, nextState,
        punchReach, isRoblox, isVehicle, primaryVehicleId, clockElapsed, triggerRobloxPunch,
      );
    }
  });

  if (!isAircraft) {
    deps.collideActorWithWorldProps(
      nextState.position, punchReach, Math.abs(nextState.speed), isRoblox,
      (dx, dz) => {
        nextState.position.x += dx;
        nextState.position.z += dz;
        deps.dynMap.set(activeEntry.meta.id, nextState);
        activeEntry.rig.root.position.set(nextState.position.x, nextState.position.y, nextState.position.z);
      },
      (isHeavy) => {
        const impSpd = Math.abs(nextState.speed);
        if (shouldTriggerCameraShake([activeEntry.meta.id], primaryVehicleId)) {
          state.cameraShake = Math.min(0.95, Math.max(state.cameraShake, (impSpd / 18) * (isHeavy ? 0.85 : 0.45)));
        }
        nextState.speed *= isHeavy ? 0.42 : 0.68;
        if (isVehicle && impSpd > 2.5) deps.applyVehicleFireDamage(activeEntry.meta.id, Math.min(0.28, (impSpd / 32) * 0.24));
        deps.dynMap.set(activeEntry.meta.id, nextState);
      },
    );
  }
}
