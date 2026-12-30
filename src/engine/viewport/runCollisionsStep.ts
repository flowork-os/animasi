import * as THREE from 'three';
import { isHeroCharacter } from '../../sim/battle.ts';
import { getAnimalEduInfo } from '../../sim/edu.ts';
import { computeCirclePush } from '../../sim/physics.ts';
import { isHeavyStructure, isSolidObstacle, isTreeAsset } from '../../sim/pluggable.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface RunCollisionsDeps {
  rigMap: Map<string, SceneRigEntry>;
  brokenSet: Set<string>;
  smashFlyMap: Map<string, unknown>;
  treeToppleMap: Map<string, unknown>;
  gateCooldownMap: Map<string, number>;
  ballVelMap: Map<string, { vx: number; vy: number; vz: number; yOff: number }>;
  ballVoiceCooldownMap: Map<string, number>;
  knockbackMap: Map<
    string,
    { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; recoverAt: number; cooldownUntil: number }
  >;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  camera?: THREE.PerspectiveCamera;
  handleColorTunnelPass: (actor: SceneRigEntry, other: SceneRigEntry) => void;
  handleColorGaragePass: (actor: SceneRigEntry, other: SceneRigEntry) => void;
  handlePlaygroundInteraction: (actor: SceneRigEntry, other: SceneRigEntry, speed: number) => boolean;
  triggerTreeTopple: (oid: string, nx: number, nz: number, speed: number) => void;
  triggerSmashLaunch: (oid: string, nx: number, nz: number, speed: number, isHeavy: boolean, speakEdu: boolean) => void;
  collideActorWithWorldProps: (
    pos: THREE.Vector3,
    radius: number,
    speed: number,
    isHero: boolean,
    pushFn: (dx: number, dz: number) => void,
    onHit: () => void,
  ) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
}

export function stepRunCollisions(
  deps: RunCollisionsDeps,
  state: { gateCount: number },
  cur: SimulatorViewportProps,
  clockElapsed: number,
): void {
  const isEduModeHit =
    Boolean(cur.quizBanner) ||
    Boolean(cur.colorTunnelSettings?.active) ||
    cur.activeStudioSubMode === 'spell' ||
    cur.activeStudioSubMode === 'az' ||
    cur.activeStudioSubMode === 'shapes' ||
    cur.activeStudioSubMode === 'colors' ||
    cur.activeStudioSubMode === 'quiz';

  deps.rigMap.forEach((actor, aid) => {
    if (actor.meta.waypoints.length < 2) return;
    const aRad = Math.max(actor.meta.halfExtents.x, actor.meta.halfExtents.z) * 0.72 * actor.meta.scale;
    const isActorEdu = Boolean(
      actor.meta.isMainVehicle || (cur.spelling?.tourActorId && actor.meta.id === cur.spelling.tourActorId),
    );
    deps.rigMap.forEach((other, oid) => {
      if (oid === aid || deps.brokenSet.has(oid) || deps.smashFlyMap.has(oid) || !other.rig.root.visible) return;
      if (other.meta.assetId === 'ring_gate') {
        const cdKey = `${aid}:${oid}`;
        const lastPass = deps.gateCooldownMap.get(cdKey) ?? -99;
        if (clockElapsed - lastPass > 4.0 && actor.rig.root.position.distanceTo(other.rig.root.position) < 4.5 * other.meta.scale) {
          deps.gateCooldownMap.set(cdKey, clockElapsed);
          state.gateCount += 1;
          deps.triggerPartyEffects(other.rig.root.position, true);
          cur.audioEngine.playGateDing();
        }
      } else if (other.meta.assetId === 'color_tunnel') {
        deps.handleColorTunnelPass(actor, other);
      } else if (other.meta.assetId === 'color_garage') {
        deps.handleColorGaragePass(actor, other);
      } else if (deps.handlePlaygroundInteraction(actor, other, cur.runSettings.speed)) {
        return;
      } else if (isTreeAsset(other.meta.assetId)) {
        if (deps.treeToppleMap.has(oid)) return;
        const hit = computeCirclePush(actor.rig.root.position, aRad, other.rig.root.position, 1.05 * other.meta.scale);
        if (hit.colliding) deps.triggerTreeTopple(oid, hit.nx, hit.nz, cur.runSettings.speed);
      } else if (other.meta.interaction === 'destructible') {
        const hit = computeCirclePush(
          actor.rig.root.position,
          aRad,
          other.rig.root.position,
          Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
        );
        if (hit.colliding) {
          if (actor.meta.assetId === 'roblox_avatar' && !isEduModeHit) {
            const bPt = other.rig.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
            deps.realisticVfx.emitExplosionPlume(bPt);
            deps.weaponFx.spawnWave(bPt, 8.2, 0.5, '#ef4444');
            const bGain = deps.camera ? computeSpatialGain(deps.camera.position, bPt, 'explosion') : 1;
            if (bGain > 0.02) cur.audioEngine.playExplosion(0.58, { distanceScale: bGain });
          }
          deps.triggerSmashLaunch(oid, hit.nx, hit.nz, Math.max(18, cur.runSettings.speed), false, isActorEdu);
        }
      } else if (other.meta.interaction === 'dynamic') {
        const hit = computeCirclePush(actor.rig.root.position, aRad, other.rig.root.position, other.meta.halfExtents.x * other.meta.scale);
        if (hit.colliding) {
          const impulse = Math.max(9.5, cur.runSettings.speed * 1.65);
          const prev = deps.ballVelMap.get(oid);
          deps.ballVelMap.set(oid, {
            vx: hit.nx * impulse,
            vy: Math.max(prev?.vy ?? 0, 7.2),
            vz: hit.nz * impulse,
            yOff: prev?.yOff ?? 0,
          });
          other.rig.root.position.x += hit.nx * hit.overlap;
          other.rig.root.position.z += hit.nz * hit.overlap;
          deps.spawnBurst(other.rig.root.position, other.meta.color, 8);
          if (isActorEdu) {
            const lastVoice = deps.ballVoiceCooldownMap.get(oid) ?? -99;
            if (clockElapsed - lastVoice > 1.1) {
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
          actor.rig.root.position,
          aRad,
          other.rig.root.position,
          Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * other.meta.scale,
        );
        if (hit.colliding) {
          const kick = Math.max(10, cur.runSettings.speed * 1.5);
          deps.knockbackMap.set(oid, {
            vx: hit.nx * kick,
            vy: 10.2,
            vz: hit.nz * kick,
            yOff: 0,
            spinX: (Math.random() > 0.5 ? 1 : -1) * 7.8,
            spinZ: (Math.random() - 0.5) * 6.5,
            recoverAt: clockElapsed + 2.4,
            cooldownUntil: clockElapsed + 3.2,
          });
          deps.spawnBurst(other.rig.root.position, '#fef08a', 10);
          if (isActorEdu) {
            if (other.meta.interaction === 'animal') {
              if (cur.quizTargetId && oid === cur.quizTargetId) {
                cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
                deps.triggerPartyEffects(other.rig.root.position, true);
                cur.onQuizHit?.(oid);
              } else {
                const aniInfo = getAnimalEduInfo(other.meta.assetId);
                if (aniInfo) {
                  cur.audioEngine.playAnimalVoice(other.meta.assetId, cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
                  cur.onAnimalHit?.(other.meta.assetId);
                } else {
                  cur.audioEngine.playCartoonScream('animal');
                }
              }
            } else {
              cur.audioEngine.playCartoonScream('human');
            }
          }
        }
      } else if (isSolidObstacle(other.meta)) {
        const hit = computeCirclePush(
          actor.rig.root.position,
          aRad,
          other.rig.root.position,
          Math.max(other.meta.halfExtents.x, other.meta.halfExtents.z) * 0.72 * other.meta.scale,
        );
        if (hit.colliding) {
          deps.triggerSmashLaunch(oid, hit.nx, hit.nz, cur.runSettings.speed, isHeavyStructure(other.meta.assetId), isActorEdu);
        }
      }
    });
    deps.collideActorWithWorldProps(
      actor.rig.root.position,
      aRad,
      cur.runSettings.speed,
      isHeroCharacter(actor.meta),
      (dx, dz) => {
        actor.rig.root.position.x += dx;
        actor.rig.root.position.z += dz;
      },
      () => {},
    );
  });
}
