import * as THREE from 'three';
import {
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_RIVAL_RESPAWN_SEC,
  NINJA_CLOSE_JUMP_HEIGHT,
  NINJA_FINISHER_HEIGHT,
  applyBattleDamage,
  computeAimPitch,
  computeSniperAimPoint,
  isBattleCombatant,
  isHeroCharacter,
  isMonsterAsset,
  isNinjaAsset,
  nextNinjaComboStep,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { HeroEvolutionState } from '../../sim/battleV4.ts';
import type { VehicleFireState } from '../../sim/traffic.ts';
import { computeWeaponSpawn, type WeaponSpec } from '../../sim/weapons.ts';
import { getWeaponFireProfile } from '../../sim/weaponVisuals.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { NinjaLeapState, NinjaSlashState } from './robloxWalkPoseStep.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleFireWeaponDeps {
  camera: THREE.PerspectiveCamera;
  rigMap: Map<string, SceneRigEntry>;
  battleAgentMap: Map<string, BattleAgentState>;
  fireStateMap: Map<string, VehicleFireState>;
  detonatedBarrelIds: Set<string>;
  robloxRecoilUntilMap: Map<string, number>;
  monsterSlamUntilMap: Map<string, number>;
  ninjaLeapMap: Map<string, NinjaLeapState>;
  ninjaSlashMap: Map<string, NinjaSlashState>;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  battleStats: { heroKos: number; monsterKos: number; gankKos: number; carKos: number; deaths: number; lastEvent: string | null };
  getHpScale: (meta: SceneObject, id: string) => number | undefined;
  detonateExplosiveBarrel: (barrelId: string, shooterId: string, depth: number) => void;
  recordBattleKo: (meta: SceneObject, id: string, shooterId: string, shooterName: string, pos: THREE.Vector3, isSniper: boolean) => void;
  emitHitMarker: (kind: 'hit' | 'kill') => void;
  applyVehicleFireDamage: (vid: string, deltaDmg: number) => void;
}

export interface BattleFireWeaponState {
  cameraShake: number;
  manualWaterJetUntil: number;
  manualWaterJetOrigin: THREE.Vector3;
  manualWaterJetTarget: THREE.Vector3;
}

export function fireBattleWeaponImpl(
  deps: BattleFireWeaponDeps,
  state: BattleFireWeaponState,
  cur: SimulatorViewportProps,
  battleCfg: BattleSettings,
  heroId: string | null,
  heroEvo: HeroEvolutionState,
  battleEffectiveCamPreset: BattleCameraPreset,
  clockElapsed: number,
  shooterId: string,
  shooter: { rig: ModelRig; meta: SceneObject },
  spec: WeaponSpec,
  targetEntry: { rig: ModelRig; meta: SceneObject },
  targetId: string,
): void {
  const origin = { x: shooter.rig.root.position.x, y: shooter.rig.root.position.y, z: shooter.rig.root.position.z };
  let yaw = shooter.rig.root.rotation.y;
  const aimTarget = { x: targetEntry.rig.root.position.x, y: targetEntry.rig.root.position.y + (isMonsterAsset(targetEntry.meta) ? 2.5 : 1.35), z: targetEntry.rig.root.position.z };
  if (spec.weaponId === 'lava_breath' || spec.weaponId === 'citizen_blaster') {
    yaw = Math.atan2(-(aimTarget.x - origin.x), -(aimTarget.z - origin.z));
    shooter.rig.root.rotation.y = yaw;
  }
  const pitch = computeAimPitch({ x: origin.x, y: origin.y + spec.muzzleOffsetY, z: origin.z }, aimTarget, spec.gravity, Math.max(20, spec.speed));
  const shooterIsHeroRig = isHeroCharacter(shooter.meta) && !isNinjaAsset(shooter.meta);
  if (shooterIsHeroRig) deps.robloxRecoilUntilMap.set(shooterId, clockElapsed + 0.28);
  const fX = -Math.sin(yaw), fZ = -Math.cos(yaw), rX = Math.cos(yaw), rZ = -Math.sin(yaw);
  const sideHandOffset = shooterIsHeroRig ? 0.72 : 0;
  const muzzlePos = new THREE.Vector3(origin.x + rX * sideHandOffset + fX * spec.muzzleOffsetForward, origin.y + spec.muzzleOffsetY, origin.z + rZ * sideHandOffset + fZ * spec.muzzleOffsetForward);
  const fireProf = getWeaponFireProfile(spec.weaponId);
  if (spec.mode === 'melee_slash') {
    deps.realisticVfx.emitFlame(muzzlePos, shooterId === heroId ? 1.15 : 0.78, 0.85, fireProf.flameColor);
    deps.realisticVfx.emitSparks(muzzlePos, shooterId === heroId ? 18 : 12, 1.15, fireProf.emberColor);
  } else if (spec.weaponId === 'bazoka_blok' || spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket' || spec.weaponId === 'raptor_baja_rocket') {
    const backPos = new THREE.Vector3(origin.x + rX * sideHandOffset - fX * 1.4, origin.y + spec.muzzleOffsetY - 0.1, origin.z + rZ * sideHandOffset - fZ * 1.4);
    deps.realisticVfx.emitFlame(muzzlePos, shooterId === heroId ? 1.48 : 0.98, 0.65, fireProf.flameColor);
    deps.realisticVfx.emitSparks(muzzlePos, shooterId === heroId ? 16 : 10, 1.1, fireProf.emberColor);
    deps.realisticVfx.emitSmoke(backPos, '#94a3b8', 3, 1.0, 0.45);
  } else if (spec.weaponId === 'lava_breath') {
    deps.monsterSlamUntilMap.set(shooterId, clockElapsed + 0.62);
    deps.realisticVfx.emitFlame(muzzlePos, 2.35, 1.35, fireProf.flameColor);
    deps.realisticVfx.emitSparks(muzzlePos, 24, 1.55, fireProf.emberColor);
    deps.weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 10.5, 0.48, '#ff4500');
    if (shooterId === heroId) state.cameraShake = Math.max(state.cameraShake, 0.26);
  } else if (spec.weaponId === 'citizen_blaster') {
    deps.realisticVfx.emitFlame(muzzlePos, 1.25, 0.78, fireProf.flameColor);
    deps.realisticVfx.emitSparks(muzzlePos, 18, 1.3, fireProf.emberColor);
    deps.weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 6.2, 0.34, '#ff7700');
  } else if (shooterId === heroId) {
    deps.realisticVfx.emitFlame(muzzlePos, fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
    deps.realisticVfx.emitSparks(muzzlePos, fireProf.muzzleSparkCount, 0.95, fireProf.emberColor);
  } else {
    deps.realisticVfx.emitFlame(muzzlePos, fireProf.muzzleFlameIntensity * 0.68, fireProf.muzzleFlameSpread * 0.85, fireProf.flameColor);
    deps.realisticVfx.emitSparks(muzzlePos, Math.max(6, Math.round(fireProf.muzzleSparkCount * 0.55)), 0.78, fireProf.emberColor);
  }
  const wepGain = computeSpatialGain(deps.camera.position, muzzlePos, 'weapon');
  const sfxOpts = wepGain > 0.02 ? { priority: shooterId === heroId, distanceScale: wepGain } : null;
  if (sfxOpts) cur.audioEngine.playWeaponFire(spec.weaponId, sfxOpts);

  const evoDmgMult = shooterId === heroId && battleCfg.comboEvolution !== false ? heroEvo.damageMult : 1;
  const dmgMult = (shooterId === heroId ? BATTLE_HERO_DAMAGE_MULT : 1) * evoDmgMult;
  const isSniperShot = spec.weaponId === 'sniper_rail';
  if (shooterId === heroId) state.cameraShake = Math.max(state.cameraShake, isSniperShot ? 0.24 : spec.damage > 0.4 ? 0.12 : 0.06);

  if (spec.mode === 'beam') {
    const aimPt = computeSniperAimPoint(targetEntry.rig.root.position, isMonsterAsset(targetEntry.meta));
    const endPt = new THREE.Vector3(aimPt.x, aimPt.y, aimPt.z);
    if (shooterId === heroId && isSniperShot) shooter.rig.root.rotation.y = Math.atan2(-(aimPt.x - origin.x), -(aimPt.z - origin.z));
    const aimVec = endPt.clone().sub(deps.camera.position);
    const aimLen = aimVec.length();
    const aimUnit = aimLen > 0.01 ? aimVec.multiplyScalar(1 / aimLen) : new THREE.Vector3(0, 0, -1);
    const isScopeShot = shooterId === heroId && isSniperShot && battleEffectiveCamPreset === 'sniper';
    const beamOrigin = isScopeShot ? deps.camera.position.clone().addScaledVector(aimUnit, Math.min(4.2, aimLen * 0.2)).add(new THREE.Vector3(0, -0.06, 0)) : muzzlePos;
    deps.weaponFx.showLaser(beamOrigin, endPt, fireProf.flameColor, isSniperShot ? 0.28 : 0.3, isScopeShot);
    deps.weaponFx.spawnWave(endPt, isSniperShot ? 7.8 : 6.2, 0.36, fireProf.waveColor);
    deps.realisticVfx.emitFireExplosion(endPt, fireProf.impactFlameScale * 0.85, isSniperShot ? 22 : 16, fireProf.flameColor);
    if (shooterId === heroId || Math.random() < 0.35) {
      deps.rigMap.forEach((be, bid) => {
        if (be.meta.isExplosiveBarrel && !deps.detonatedBarrelIds.has(bid) && be.rig.root.position.distanceTo(endPt) < 7.5) deps.detonateExplosiveBarrel(bid, shooterId, 0);
      });
    }
    if (isBattleCombatant(targetEntry.meta)) {
      const tBag = deps.battleAgentMap.get(targetId);
      if (tBag && tBag.respawnAt === null) {
        const res = applyBattleDamage(tBag.hp, false, spec.damage * 0.65 * dmgMult, clockElapsed, targetId === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC, targetId === heroId, deps.getHpScale(targetEntry.meta, targetId));
        tBag.hp = res.nextHp;
        tBag.respawnAt = res.respawnAt;
        if (res.justKo) {
          deps.realisticVfx.emitExplosionPlume(endPt);
          const koGain = computeSpatialGain(deps.camera.position, endPt, 'explosion');
          if (koGain > 0.02) {
            cur.audioEngine.playExplosion(shooterId === heroId ? 0.55 : 0.5, { priority: shooterId === heroId, distanceScale: koGain });
          }
          deps.recordBattleKo(targetEntry.meta, targetId, shooterId, shooter.meta.name, endPt, isSniperShot);
        } else if (shooterId === heroId && targetId !== heroId) {
          deps.emitHitMarker('hit');
          const vGain = computeSpatialGain(deps.camera.position, endPt, 'vocal');
          if (Math.random() < 0.25 && vGain > 0.02) cur.audioEngine.playVocalReaction('yelp', { distanceScale: 0.65 * vGain });
        } else if (targetId === heroId) {
          const vGain = computeSpatialGain(deps.camera.position, endPt, 'vocal');
          if (vGain > 0.02) cur.audioEngine.playVocalReaction(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: 0.8 * vGain });
        }
      }
    } else {
      const prevStage = deps.fireStateMap.get(targetId)?.stage;
      deps.applyVehicleFireDamage(targetId, Math.max(0.12, spec.damage * 0.8 * dmgMult));
      if (shooterId === heroId) deps.emitHitMarker('hit');
      if (prevStage !== 'exploded' && deps.fireStateMap.get(targetId)?.stage === 'exploded') {
        deps.battleStats.carKos += 1;
        deps.battleStats.lastEvent = `HANCURKAN ${targetEntry.meta.name}!`;
        if (shooterId === heroId) deps.emitHitMarker('kill');
      }
    }
    return;
  }

  if (spec.mode === 'melee_slash') {
    const prevLeap = deps.ninjaLeapMap.get(shooterId);
    if (!prevLeap || clockElapsed - prevLeap.startedAt >= prevLeap.duration) {
      const comboStep = nextNinjaComboStep(prevLeap?.comboStep ?? -1);
      const dx = targetEntry.rig.root.position.x - origin.x, dz = targetEntry.rig.root.position.z - origin.z;
      const dist = Math.hypot(dx, dz) || 1;
      deps.ninjaLeapMap.set(shooterId, {
        startedAt: clockElapsed, duration: comboStep === 2 ? 0.68 : comboStep === 1 ? 0.6 : 0.56, lastLeapAt: clockElapsed,
        peak: comboStep === 2 ? NINJA_FINISHER_HEIGHT : Math.min(5.2, Math.max(NINJA_CLOSE_JUMP_HEIGHT, dist * 0.28)),
        dirX: dx / dist, dirZ: dz / dist, comboStep, impactDone: false, landingDone: false, targetId, dashSpeed: Math.max(12, Math.min(30, dist / 0.36)),
      });
      deps.ninjaSlashMap.set(shooterId, { startedAt: clockElapsed, duration: 0.32, flip: comboStep === 1 });
      const launchCenter = new THREE.Vector3(origin.x, origin.y, origin.z);
      deps.realisticVfx.emitFlame(launchCenter, 1.0, 1.0, fireProf.flameColor);
      deps.realisticVfx.emitMist(launchCenter, '#fb923c', 5, 1.0);
      deps.weaponFx.spawnSlashArc(launchCenter, yaw, 3.4, fireProf.flameColor, 0.26, comboStep === 1, 0.28);
    }
    return;
  }

  if (spec.mode === 'radial_wave') {
    const center = new THREE.Vector3(origin.x, origin.y, origin.z);
    deps.weaponFx.spawnWave(center, spec.blastRadius, spec.ttlSec, fireProf.waveColor);
    deps.realisticVfx.emitFlame(center, fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
    deps.realisticVfx.emitSparks(center, fireProf.muzzleSparkCount, 1.25, fireProf.emberColor);
    deps.realisticVfx.emitMist(center, fireProf.emberColor, 6, 1.25);
    if (targetEntry.rig.root.position.distanceTo(center) <= spec.blastRadius + 2) {
      if (isBattleCombatant(targetEntry.meta)) {
        const tBag = deps.battleAgentMap.get(targetId);
        if (tBag && tBag.respawnAt === null && spec.damage > 0) {
          const res = applyBattleDamage(tBag.hp, false, spec.damage * 0.7 * dmgMult, clockElapsed, targetId === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC, targetId === heroId, deps.getHpScale(targetEntry.meta, targetId));
          tBag.hp = res.nextHp;
          tBag.respawnAt = res.respawnAt;
          if (res.justKo) {
            deps.realisticVfx.emitExplosionPlume(targetEntry.rig.root.position);
            deps.recordBattleKo(targetEntry.meta, targetId, shooterId, shooter.meta.name, targetEntry.rig.root.position, false);
          } else if (shooterId === heroId && targetId !== heroId) deps.emitHitMarker('hit');
        }
      } else if (spec.damage > 0) {
        deps.applyVehicleFireDamage(targetId, spec.damage * 0.85 * dmgMult);
        if (shooterId === heroId) deps.emitHitMarker('hit');
      }
    }
    return;
  }

  if (spec.mode === 'water_stream') {
    state.manualWaterJetUntil = clockElapsed + 0.35;
    state.manualWaterJetOrigin.copy(muzzlePos);
    state.manualWaterJetTarget.set(aimTarget.x, aimTarget.y, aimTarget.z);
    deps.realisticVfx.emitMist(state.manualWaterJetTarget, '#e0f2fe', 4, 1.2);
    return;
  }

  const baseOffsets = spec.mode === 'dual_projectile' ? [-0.65, 0.65] : [0];
  const evoBurst = shooterId === heroId && battleCfg.comboEvolution !== false ? heroEvo.burstCount : 1;
  const offsets = evoBurst >= 3 ? [-0.95, 0, 0.95] : evoBurst === 2 && baseOffsets.length === 1 ? [-0.55, 0.55] : baseOffsets;
  for (const side of offsets) {
    const sp = computeWeaponSpawn(origin, yaw, pitch, spec, side);
    deps.weaponFx.spawnProjectile(new THREE.Vector3(sp.pos.x, sp.pos.y, sp.pos.z), new THREE.Vector3(sp.vel.x, sp.vel.y, sp.vel.z), spec, shooterId, spec.mode === 'homing' ? targetId : null);
  }
}
