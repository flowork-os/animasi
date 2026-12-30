import * as THREE from 'three';
import { computeMonsterStompPose } from '../../sim/actorModes.ts';
import {
  NINJA_MELEE_REACH,
  canNinjaMeleeSlash,
  isHeroCharacter,
  isNinjaAsset,
  pickRivalWeaponId,
  type BattleAgentState,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { HeroEvolutionState } from '../../sim/battleV4.ts';
import { computeAircraftMotion, computeBoatMotion } from '../../sim/craftMotion.ts';
import { sampleTerrainNormal, type VehicleDynState } from '../../sim/physics.ts';
import { stepVehicleChassis, type VehicleChassisState } from '../../sim/vehicleDynamics.ts';
import { SNIPER_WEAPON, getWeaponById, getWeaponForAsset, getWeaponForObject, type WeaponSpec } from '../../sim/weapons.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattlePoseAndWeaponDeps {
  dynMap: Map<string, VehicleDynState>;
  monsterSlamUntilMap: Map<string, number>;
  realisticVfx: RealisticVfxSystem;
  getChassisState: (id: string) => VehicleChassisState;
  hashPhaseSeed: (id: string) => number;
  animateRobloxWalkPose: (rig: ModelRig, id: string, speed: number, punching: boolean, isNinja: boolean) => void;
  fireBattleWeapon: (shooterId: string, shooter: { rig: ModelRig; meta: SceneObject }, spec: WeaponSpec, targetEntry: { rig: ModelRig; meta: SceneObject }, targetId: string) => void;
}

export interface BattleHeroWeaponHudState {
  battleHeroWeaponId: string;
  battleHeroCooldownSec: number;
  battleHeroLastShotAt: number;
}

export function stepBattleCombatantPoseAndWeapon(
  deps: BattlePoseAndWeaponDeps,
  heroWep: BattleHeroWeaponHudState,
  cur: SimulatorViewportProps,
  battleCfg: BattleSettings,
  heroEvo: HeroEvolutionState,
  id: string,
  entry: SceneRigEntry,
  agent: BattleAgentState,
  targetEntry: SceneRigEntry | undefined,
  isHero: boolean,
  heroSniperActive: boolean,
  isNinjaFighter: boolean,
  isHeroArchetype: boolean,
  isMonster: boolean,
  isGank: boolean,
  isAirborne: boolean,
  finalX: number,
  elevY: number,
  gy: number,
  finalZ: number,
  move: { speed: number; rotationY: number; distToTarget: number; shouldShoot: boolean },
  shootRange: number,
  dt: number,
  clockElapsed: number,
): void {
  if (isHeroCharacter(entry.meta) || (entry.meta.interaction === 'character' && !isMonster)) {
    deps.animateRobloxWalkPose(entry.rig, id, move.speed, false, isNinjaAsset(entry.meta));
  } else if (isMonster) {
    const slamUntil = deps.monsterSlamUntilMap.get(id) ?? -99;
    const slamProg = clockElapsed < slamUntil ? Math.max(0, Math.min(1, 1 - (slamUntil - clockElapsed) / 0.62)) : null;
    const mp = computeMonsterStompPose(clockElapsed, move.speed, deps.hashPhaseSeed(id), slamProg);
    if (entry.rig.limbs.length >= 4) {
      entry.rig.limbs[0].rotation.x = mp.legLX;
      entry.rig.limbs[1].rotation.x = mp.legRX;
      entry.rig.limbs[2].rotation.x = mp.armLX;
      entry.rig.limbs[3].rotation.x = mp.armRX;
    }
    entry.rig.bodyGroup.rotation.x = mp.bodyPitch;
    entry.rig.bodyGroup.rotation.z = mp.bodyRoll;
    entry.rig.bodyGroup.position.y = mp.bodyY;
  } else if (isAirborne) {
    const am = computeAircraftMotion({
      assetId: entry.meta.assetId, speed: move.speed, basePitch: 0,
      baseRoll: move.distToTarget < 34 ? agent.strafeDir * -0.22 : 0,
      isFlown: true, altitudeAboveGround: Math.max(0, elevY - gy),
      clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(id),
    });
    entry.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
    entry.rig.bodyGroup.position.y = am.hoverOffsetY;
  } else if (entry.meta.assetId === 'kapal_laut') {
    const bm = computeBoatMotion({
      speed: move.speed, basePitch: 0, baseRoll: move.distToTarget < 28 ? agent.strafeDir * -0.06 : 0,
      clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(id),
    });
    entry.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
    entry.rig.bodyGroup.position.y = bm.heaveY;
  } else if (isGank || entry.rig.wheels.length > 0) {
    const ch = stepVehicleChassis(deps.getChassisState(id), {
      assetId: entry.meta.assetId, speed: move.speed, yaw: move.rotationY, groundY: gy,
      normal: sampleTerrainNormal(cur.terrain, finalX, finalZ),
      targetSteer: move.distToTarget < 28 ? agent.strafeDir * (isGank ? 0.24 : 0.2) : 0,
      clockSec: clockElapsed, dt, phaseSeed: deps.hashPhaseSeed(id),
    });
    const strafeLean = isGank && move.distToTarget < 28 ? agent.strafeDir * -0.14 : 0;
    entry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll + strafeLean);
    entry.rig.bodyGroup.position.y = ch.bodyOffsetY;
    entry.rig.wheels.forEach((w) => { w.rotation.x -= ch.wheelDelta; });
    entry.rig.frontSteerPivots.forEach((p) => { p.rotation.y = ch.steerAngle; });
    if (isGank && move.speed > 6 && Math.random() < 0.16) {
      deps.realisticVfx.emitSmoke(
        new THREE.Vector3(finalX + Math.sin(move.rotationY) * 1.4, gy + 0.45, finalZ + Math.cos(move.rotationY) * 1.4),
        '#94a3b8', 1, 0.45, 0.22,
      );
    }
  }

  const ds = deps.dynMap.get(id);
  if (ds) {
    ds.position = { x: finalX, y: elevY, z: finalZ };
    ds.rotationY = move.rotationY;
    ds.speed = move.speed;
  }

  const baseSpec =
    isHero && heroSniperActive
      ? (() => {
          const host = getWeaponForAsset(entry.meta.assetId);
          return { ...SNIPER_WEAPON, assetId: entry.meta.assetId, vehicleName: entry.meta.name, muzzleOffsetY: host.muzzleOffsetY, muzzleOffsetForward: host.muzzleOffsetForward };
        })()
      : isHero || isHeroCharacter(entry.meta) || isMonster || isGank || entry.meta.assetId === 'police_car' || (entry.meta.weaponOverride && entry.meta.weaponOverride !== 'default')
        ? getWeaponForObject(entry.meta)
        : (() => {
            const ws = getWeaponById(pickRivalWeaponId(id));
            const host = getWeaponForAsset('roblox_avatar');
            return ws ? { ...ws, assetId: host.assetId, vehicleName: host.vehicleName, muzzleOffsetY: host.muzzleOffsetY, muzzleOffsetForward: host.muzzleOffsetForward } : host;
          })();

  const roleCdMult = isHero
    ? 0.92 * (battleCfg.comboEvolution !== false ? heroEvo.cooldownMult : 1)
    : isMonster ? 0.92 : isHeroArchetype ? 0.95 : isGank ? 1.42 : 1.58;
  const effCooldown = Math.max(0.16, (baseSpec.cooldownSec * roleCdMult) / Math.max(0.4, battleCfg.fireRateMult || 1));
  if (isHero) {
    heroWep.battleHeroWeaponId = baseSpec.weaponId;
    heroWep.battleHeroCooldownSec = effCooldown;
    heroWep.battleHeroLastShotAt = agent.lastShotAt;
  }
  const allowMeleeOrShoot = isNinjaFighter && targetEntry
    ? canNinjaMeleeSlash(move.distToTarget, NINJA_MELEE_REACH)
    : isMonster && targetEntry ? move.distToTarget <= shootRange : move.shouldShoot;
  if (allowMeleeOrShoot && targetEntry && agent.targetId && clockElapsed - agent.lastShotAt >= effCooldown) {
    agent.lastShotAt = clockElapsed;
    if (isHero) heroWep.battleHeroLastShotAt = clockElapsed;
    deps.fireBattleWeapon(id, entry, baseSpec, targetEntry, agent.targetId);
  }
}
