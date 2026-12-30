import * as THREE from 'three';
import {
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_RIVAL_RESPAWN_SEC,
  NINJA_CLOSE_JUMP_HEIGHT,
  NINJA_FINISHER_HEIGHT,
  NINJA_LEAP_COOLDOWN_SEC,
  NINJA_LEAP_DURATION_SEC,
  NINJA_MELEE_REACH,
  applyBattleDamage,
  computeNinjaJumpSlashFrame,
  isBattleCombatant,
  nextNinjaComboStep,
  shouldNinjaLeap,
  type BattleAgentState,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { HeroEvolutionState } from '../../sim/battleV4.ts';
import { getWeaponForObject } from '../../sim/weapons.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { NinjaLeapState } from './robloxWalkPoseStep.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleNinjaLeapDeps {
  camera: THREE.PerspectiveCamera;
  rigMap: Map<string, SceneRigEntry>;
  battleAgentMap: Map<string, BattleAgentState>;
  ninjaLeapMap: Map<string, NinjaLeapState>;
  detonatedBarrelIds: Set<string>;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  getHpScale: (meta: SceneObject, id: string) => number | undefined;
  recordBattleKo: (meta: SceneObject, id: string, shooterId: string, shooterName: string, pos: THREE.Vector3, isSniper: boolean) => void;
  emitHitMarker: (kind: 'hit' | 'kill') => void;
  applyVehicleFireDamage: (vid: string, deltaDmg: number) => void;
  detonateExplosiveBarrel: (barrelId: string, shooterId: string, depth: number) => void;
  damageArenaCover: (coverId: string, amount: number, shooterId: string) => void;
}

export function stepBattleNinjaLeapStart(
  deps: BattleNinjaLeapDeps,
  id: string,
  entry: SceneRigEntry,
  targetEntry: SceneRigEntry | undefined,
  targetId: string | null,
  distToTarget: number,
  dt: number,
  clockElapsed: number,
): { activeNinjaLeap: NinjaLeapState | null; ninjaLeapOffsetY: number; leapDashX: number; leapDashZ: number } {
  let activeNinjaLeap = deps.ninjaLeapMap.get(id) ?? null;
  let ninjaLeapOffsetY = 0;
  let leapDashX = 0;
  let leapDashZ = 0;
  if (!targetEntry) return { activeNinjaLeap: null, ninjaLeapOffsetY, leapDashX, leapDashZ };

  const lastLeapAt = activeNinjaLeap?.lastLeapAt ?? -99;
  if (
    (!activeNinjaLeap || clockElapsed - activeNinjaLeap.startedAt >= activeNinjaLeap.duration) &&
    shouldNinjaLeap(distToTarget, clockElapsed, lastLeapAt, NINJA_LEAP_COOLDOWN_SEC)
  ) {
    const dx = targetEntry.rig.root.position.x - entry.rig.root.position.x;
    const dz = targetEntry.rig.root.position.z - entry.rig.root.position.z;
    const len = Math.hypot(dx, dz) || 1;
    const comboStep = nextNinjaComboStep(activeNinjaLeap?.comboStep ?? -1);
    activeNinjaLeap = {
      startedAt: clockElapsed,
      duration: NINJA_LEAP_DURATION_SEC + (comboStep === 2 ? 0.08 : 0),
      lastLeapAt: clockElapsed,
      peak: comboStep === 2 ? NINJA_FINISHER_HEIGHT : Math.min(5.6, Math.max(NINJA_CLOSE_JUMP_HEIGHT, distToTarget * 0.24)),
      dirX: dx / len,
      dirZ: dz / len,
      comboStep,
      impactDone: false,
      landingDone: false,
      targetId,
      dashSpeed: Math.max(18, Math.min(42, distToTarget / 0.42)),
    };
    deps.ninjaLeapMap.set(id, activeNinjaLeap);
    deps.realisticVfx.emitMist(entry.rig.root.position, '#38bdf8', 5, 1.0);
  }

  if (activeNinjaLeap && clockElapsed - activeNinjaLeap.startedAt < activeNinjaLeap.duration) {
    const p = (clockElapsed - activeNinjaLeap.startedAt) / activeNinjaLeap.duration;
    const jFrame = computeNinjaJumpSlashFrame(p, activeNinjaLeap.peak, activeNinjaLeap.comboStep);
    ninjaLeapOffsetY = jFrame.yOffset;
    const homedEntry = (activeNinjaLeap.targetId ? deps.rigMap.get(activeNinjaLeap.targetId) : null) ?? targetEntry;
    if (homedEntry && homedEntry.rig.root.visible) {
      const tx = homedEntry.rig.root.position.x - entry.rig.root.position.x;
      const tz = homedEntry.rig.root.position.z - entry.rig.root.position.z;
      const tLen = Math.hypot(tx, tz);
      if (tLen > 2.2) {
        activeNinjaLeap.dirX = activeNinjaLeap.dirX * 0.8 + (tx / tLen) * 0.2;
        activeNinjaLeap.dirZ = activeNinjaLeap.dirZ * 0.8 + (tz / tLen) * 0.2;
        const nLen = Math.hypot(activeNinjaLeap.dirX, activeNinjaLeap.dirZ) || 1;
        activeNinjaLeap.dirX /= nLen;
        activeNinjaLeap.dirZ /= nLen;
      }
    }
    leapDashX = activeNinjaLeap.dirX * activeNinjaLeap.dashSpeed * jFrame.forwardBurst * dt;
    leapDashZ = activeNinjaLeap.dirZ * activeNinjaLeap.dashSpeed * jFrame.forwardBurst * dt;
    if (jFrame.shouldTriggerTrail && Math.random() < 0.55) {
      deps.realisticVfx.emitMist(
        new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 1.1, entry.rig.root.position.z),
        activeNinjaLeap.comboStep === 2 ? '#e0f2fe' : '#38bdf8',
        2, 0.75,
      );
    }
  } else {
    activeNinjaLeap = null;
  }
  return { activeNinjaLeap, ninjaLeapOffsetY, leapDashX, leapDashZ };
}

export function stepBattleNinjaLeapImpact(
  deps: BattleNinjaLeapDeps,
  state: { cameraShake: number },
  cur: SimulatorViewportProps,
  battleCfg: BattleSettings,
  combatantEntries: Array<[string, SceneRigEntry]>,
  heroId: string | null,
  heroEvo: HeroEvolutionState,
  id: string,
  entry: SceneRigEntry,
  isHero: boolean,
  activeNinjaLeap: NinjaLeapState,
  finalX: number,
  gy: number,
  finalZ: number,
  rotationY: number,
  clockElapsed: number,
): void {
  const p = (clockElapsed - activeNinjaLeap.startedAt) / activeNinjaLeap.duration;
  const jFrame = computeNinjaJumpSlashFrame(p, activeNinjaLeap.peak, activeNinjaLeap.comboStep);
  if (jFrame.shouldTriggerImpact && !activeNinjaLeap.impactDone) {
    activeNinjaLeap.impactDone = true;
    const isFinisher = activeNinjaLeap.comboStep === 2;
    const slamSpec = getWeaponForObject(entry.meta);
    const center = new THREE.Vector3(finalX, gy, finalZ);
    deps.weaponFx.spawnCrossSlash(
      new THREE.Vector3(finalX, gy + 0.65, finalZ), rotationY,
      isFinisher ? 6.4 : 5.1, isFinisher ? '#fef08a' : '#ff4d00', isFinisher ? 0.52 : 0.44, isFinisher,
    );
    deps.weaponFx.spawnWave(center, isFinisher ? 13.5 : 8.5, isFinisher ? 0.52 : 0.4, isFinisher ? '#ff6a00' : '#ff4500');
    deps.realisticVfx.emitFireExplosion(
      new THREE.Vector3(finalX - Math.sin(rotationY) * 1.9, gy + 1.0, finalZ - Math.cos(rotationY) * 1.9),
      isFinisher ? 1.55 : 1.15, isFinisher ? 30 : 20, '#ff4d00',
    );
    deps.realisticVfx.emitMist(center, '#fb923c', isFinisher ? 7 : 4, isFinisher ? 1.25 : 0.95);
    const slashGain = computeSpatialGain(deps.camera.position, center, 'weapon');
    if (slashGain > 0.02) {
      cur.audioEngine.playWeaponFire('katana_slash', { priority: isHero, distanceScale: slashGain });
    }
    if (isHero) state.cameraShake = Math.max(state.cameraShake, isFinisher ? 0.36 : 0.24);
    const reach = NINJA_MELEE_REACH + (isFinisher ? 3.5 : 2.0);
    const evoDmgMult = isHero && battleCfg.comboEvolution !== false ? heroEvo.damageMult : 1;
    const dmgMult = (isHero ? BATTLE_HERO_DAMAGE_MULT : 1) * evoDmgMult * (isFinisher ? 1.45 : 1.0);
    for (const [cid, candEntry] of combatantEntries) {
      if (cid === id || !candEntry.rig.root.visible) continue;
      const dx = candEntry.rig.root.position.x - finalX;
      const dz = candEntry.rig.root.position.z - finalZ;
      if (Math.hypot(dx, dz) > reach) continue;
      const len = Math.hypot(dx, dz) || 1;
      const kb = isFinisher ? 4.8 : 2.8;
      candEntry.rig.root.position.x += (dx / len) * kb;
      candEntry.rig.root.position.z += (dz / len) * kb;
      deps.realisticVfx.emitSparks(new THREE.Vector3(candEntry.rig.root.position.x, candEntry.rig.root.position.y + 1.5, candEntry.rig.root.position.z), isFinisher ? 18 : 12, 1.2);
      if (isBattleCombatant(candEntry.meta)) {
        const tBag = deps.battleAgentMap.get(cid);
        if (tBag && tBag.respawnAt === null) {
          const res = applyBattleDamage(
            tBag.hp, false, slamSpec.damage * 0.9 * dmgMult, clockElapsed,
            cid === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC, cid === heroId, deps.getHpScale(candEntry.meta, cid),
          );
          tBag.hp = res.nextHp;
          tBag.respawnAt = res.respawnAt;
          if (res.justKo) {
            deps.realisticVfx.emitExplosionPlume(candEntry.rig.root.position);
            deps.recordBattleKo(candEntry.meta, cid, id, entry.meta.name, candEntry.rig.root.position, false);
          } else if (isHero && cid !== heroId) {
            deps.emitHitMarker('hit');
            const vGain = computeSpatialGain(deps.camera.position, candEntry.rig.root.position, 'vocal');
            if (Math.random() < 0.4 && vGain > 0.02) cur.audioEngine.playVocalReaction('yelp', { distanceScale: 0.72 * vGain });
          } else if (cid === heroId) {
            const vGain = computeSpatialGain(deps.camera.position, candEntry.rig.root.position, 'vocal');
            if (vGain > 0.02) cur.audioEngine.playVocalReaction(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: 0.8 * vGain });
          }
        }
      } else {
        deps.applyVehicleFireDamage(cid, slamSpec.damage * 0.95 * dmgMult);
        if (isHero) deps.emitHitMarker('hit');
      }
    }
    deps.rigMap.forEach((be, bid) => {
      if (be.meta.isExplosiveBarrel && !deps.detonatedBarrelIds.has(bid) && be.rig.root.position.distanceTo(center) < reach) {
        deps.detonateExplosiveBarrel(bid, id, 0);
      } else if (be.meta.isArenaCover && be.rig.root.position.distanceTo(center) < reach) {
        deps.damageArenaCover(bid, isFinisher ? 130 : 85, id);
      }
    });
  }
  if (jFrame.phase === 'recover' && !activeNinjaLeap.landingDone) {
    activeNinjaLeap.landingDone = true;
    deps.realisticVfx.emitSmoke(new THREE.Vector3(finalX, gy + 0.25, finalZ), '#cbd5e1', 5, 1.1, 0.42);
  }
}
