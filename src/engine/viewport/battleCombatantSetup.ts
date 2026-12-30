import { resolveActorSurfaceY } from '../../sim/actorModes.ts';
import {
  NINJA_MELEE_REACH, computeBattleMovement, isBattleCombatant, isGankMotorAsset, isMonsterAsset,
  isNinjaAsset, isRoboCopAsset, isSuperheroAsset, pickBattleTarget, pickRandomPatrolPoint,
  stepRagdollBody, type BattleAgentState, type BattleCameraPreset, type BattleMoveMode,
  type BattleSettings, type BattleTargetCandidate,
} from '../../sim/battle.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { VehicleFireState } from '../../sim/traffic.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { SNIPER_WEAPON, getWeaponForAsset, getWeaponForObject } from '../../sim/weapons.ts';
import { updateRigColor } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { BattleRagdollEntry } from './battleKoAndCover.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleCombatantSetupDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap?: Map<string, VehicleDynState>;
  damageMap?: Map<string, number>;
  battleAgentMap: Map<string, BattleAgentState>;
  fireStateMap: Map<string, VehicleFireState>;
  battleRagdollMap: Map<string, BattleRagdollEntry>;
  battleRepelVelMap: Map<string, { x: number; z: number }>;
  battleSmoothYMap: Map<string, number>;
  realisticVfx: RealisticVfxSystem;
  waterVisible: boolean;
  activeBiomeWaterBaseY: number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  hashPhaseSeed: (id: string) => number;
}

export function collectBattleTargetCandidates(
  deps: Pick<BattleCombatantSetupDeps, 'rigMap' | 'battleAgentMap' | 'fireStateMap'>,
  heroId: string | null,
): BattleTargetCandidate[] {
  const all: BattleTargetCandidate[] = [];
  deps.rigMap.forEach((e, cid) => {
    if (!e.meta.visible) return;
    const isCombatant = isBattleCombatant(e.meta);
    const isVeh = (e.meta.interaction === 'vehicle' || e.meta.interaction === 'aircraft') && !isGankMotorAsset(e.meta);
    if (!isCombatant && !isVeh) return;
    const bag = isCombatant ? deps.battleAgentMap.get(cid) : undefined;
    const fs = isVeh ? deps.fireStateMap.get(cid) : undefined;
    all.push({
      id: cid, assetId: e.meta.assetId, interaction: e.meta.interaction, name: e.meta.name,
      x: e.rig.root.position.x, y: e.rig.root.position.y, z: e.rig.root.position.z,
      alive: isCombatant ? !bag || bag.respawnAt === null : fs?.stage !== 'exploded',
      isMainHero: cid === heroId, battleTeam: e.meta.battleTeam, isBoss: e.meta.isBoss,
    });
  });
  return all;
}

export interface BattleAgentTickResult {
  skip: boolean;
  agent: BattleAgentState;
  targetEntry?: SceneRigEntry;
  isHero: boolean; isMonster: boolean; isGank: boolean; isNinjaFighter: boolean; isHeroArchetype: boolean;
  shootRange: number;
  move?: ReturnType<typeof computeBattleMovement>;
}

export function stepBattleAgentPrep(
  deps: BattleCombatantSetupDeps,
  state: { battleChaseIdx: number; battleHeroWeaponId: string; battleHeroCooldownSec: number },
  counters: { rivalAliveCount: number; monsterAliveCount: number; gankAliveCount: number },
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleCfg: BattleSettings,
  allCandidates: BattleTargetCandidate[],
  battleChasePts: Array<{ x: number; z: number }>,
  heroId: string | null,
  heroSniperActive: boolean,
  battleEffectiveCamPreset: BattleCameraPreset,
  arenaLimit: number,
  id: string,
  entry: SceneRigEntry,
  dt: number,
  clockElapsed: number,
): BattleAgentTickResult {
  const isHero = id === heroId;
  const isMonster = isMonsterAsset(entry.meta);
  const isGank = isGankMotorAsset(entry.meta);
  let agent = deps.battleAgentMap.get(id);
  if (!agent) {
    const p0 = pickRandomPatrolPoint(clockElapsed * 3.1 + id.length * 13 + entry.rig.root.position.x * 0.1, arenaLimit);
    const modes: BattleMoveMode[] = ['chase', 'roam_fire', 'retreat_fire'];
    agent = {
      targetId: null, patrolX: p0.x, patrolZ: p0.z, strafeDir: id.length % 2 === 0 ? 1 : -1,
      retargetAt: clockElapsed + 0.2, lastShotAt: clockElapsed - 2 + Math.random() * 0.6,
      strafeSwitchAt: clockElapsed + 2.2 + Math.random() * 2, moveMode: modes[id.length % modes.length],
      roamSwitchAt: clockElapsed + 2.4 + Math.random() * 2.2, hp: 1.0, respawnAt: null,
    };
    deps.battleAgentMap.set(id, agent);
  }
  const skipRes: BattleAgentTickResult = { skip: true, agent, isHero, isMonster, isGank, isNinjaFighter: false, isHeroArchetype: false, shootRange: 0 };

  if (agent.respawnAt !== null) {
    const rag = deps.battleRagdollMap.get(id);
    if (rag && clockElapsed < rag.until) {
      const gy = deps.sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
      const ragClearance = Math.max(0.55, (entry.meta.halfExtents.y || 1) * Math.max(0.5, entry.meta.scale) * 0.85);
      const stepped = stepRagdollBody(entry.rig.root.position, rag.vel, rag.rot, rag.angVel, gy + ragClearance, dt);
      rag.vel = stepped.vel; rag.rot = stepped.rot;
      entry.rig.root.position.set(stepped.pos.x, stepped.pos.y, stepped.pos.z);
      entry.rig.root.rotation.set(stepped.rot.x, stepped.rot.y, stepped.rot.z);
      entry.rig.root.visible = true;
      entry.shadowDisc.position.set(stepped.pos.x, gy + 0.04, stepped.pos.z);
      if (Math.random() < 0.45) {
        deps.realisticVfx.emitSmoke(entry.rig.root.position, '#64748b', 1, 0.72, 0.42);
        deps.realisticVfx.emitSparks(entry.rig.root.position, 2, 0.65);
      }
      return skipRes;
    }
    deps.battleRagdollMap.delete(id);
    entry.rig.root.rotation.x = 0; entry.rig.root.rotation.z = 0;
    entry.rig.bodyGroup.rotation.set(0, 0, 0); entry.rig.bodyGroup.position.y = 0; entry.rig.bodyGroup.scale.set(1, 1, 1);
    entry.rig.root.visible = false; entry.shadowDisc.visible = false;
    const isWaveEnemy = battleCfg.waveMode && !isHero && entry.meta.battleTeam !== 'hero';
    if (!isWaveEnemy && clockElapsed >= agent.respawnAt) {
      const sp = pickRandomPatrolPoint(clockElapsed * 7.7 + id.length, arenaLimit * 0.9);
      const gy = deps.sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
      entry.rig.root.position.set(sp.x, gy, sp.z); entry.shadowDisc.position.set(sp.x, gy + 0.04, sp.z); entry.shadowDisc.scale.setScalar(entry.meta.scale);
      entry.rig.root.visible = true; entry.shadowDisc.visible = true;
      deps.battleSmoothYMap.delete(id); deps.battleRepelVelMap.delete(id); deps.damageMap?.delete(id); deps.fireStateMap.delete(id);
      const ds = deps.dynMap?.get(id);
      if (ds) { ds.position = { x: sp.x, y: gy, z: sp.z }; ds.speed = 0; ds.verticalVel = 0; }
      updateRigColor(entry.rig, entry.meta.color);
      agent.hp = 1.0; agent.respawnAt = null; agent.retargetAt = clockElapsed;
      deps.realisticVfx.emitMist(entry.rig.root.position, isHero ? '#34d399' : isMonster ? '#f97316' : '#f43f5e', 8, 1.3);
    } else return skipRes;
  } else if (!isHero && entry.meta.battleTeam !== 'hero') {
    if (isMonster) counters.monsterAliveCount += 1;
    else if (isGank) counters.gankAliveCount += 1;
    else counters.rivalAliveCount += 1;
  }

  if (isHero && battleCfg.manualControl) {
    const host = getWeaponForAsset(entry.meta.assetId);
    const manualSpec = heroSniperActive ? { ...SNIPER_WEAPON, assetId: entry.meta.assetId, vehicleName: entry.meta.name, muzzleOffsetY: host.muzzleOffsetY, muzzleOffsetForward: host.muzzleOffsetForward } : getWeaponForObject(entry.meta);
    state.battleHeroWeaponId = manualSpec.weaponId;
    state.battleHeroCooldownSec = manualSpec.cooldownSec;
    return skipRes;
  }

  if (clockElapsed >= agent.strafeSwitchAt) {
    agent.strafeDir = agent.strafeDir === 1 ? -1 : 1;
    agent.strafeSwitchAt = clockElapsed + 1.8 + Math.random() * 2.4;
  }
  if (clockElapsed >= (agent.roamSwitchAt ?? 0)) {
    const r = Math.random();
    agent.moveMode = r < 0.34 ? 'chase' : r < 0.74 ? 'roam_fire' : 'retreat_fire';
    agent.roamSwitchAt = clockElapsed + 2.8 + Math.random() * 2.6;
    let pp = pickRandomPatrolPoint(clockElapsed * 5.7 + id.length * 17 + Math.random() * 50, arenaLimit);
    for (let tries = 0; tries < 4; tries++) {
      if (Math.hypot(pp.x - entry.rig.root.position.x, pp.z - entry.rig.root.position.z) >= arenaLimit * 0.55) break;
      pp = pickRandomPatrolPoint(clockElapsed * 7.1 + tries * 29 + Math.random() * 100, arenaLimit);
    }
    agent.patrolX = pp.x; agent.patrolZ = pp.z;
  }

  const selfCand = allCandidates.find((c) => c.id === id);
  if (!selfCand) return skipRes;

  if (clockElapsed >= agent.retargetAt || !agent.targetId) {
    const isHeroSniper = isHero && heroSniperActive;
    agent.targetId = pickBattleTarget(selfCand, allCandidates, battleCfg, clockElapsed * 1.9 + id.length + Math.random() * 9, isHeroSniper ? agent.targetId : null, arenaLimit, isHeroSniper)?.id ?? null;
    agent.retargetAt = clockElapsed + (isHeroSniper ? 1.2 : isHero ? 3.8 : 2.9) + Math.random() * 1.6;
  }
  let targetEntry = agent.targetId ? deps.rigMap.get(agent.targetId) : undefined;
  if (targetEntry && !allCandidates.find((c) => c.id === agent!.targetId)?.alive) {
    agent.targetId = null;
    targetEntry = undefined;
  }

  const isChaseMode = battleCfg.battleMode === 'chase';
  if (isHero && isChaseMode && battleChasePts.length > 0) {
    const cp = battleChasePts[state.battleChaseIdx % battleChasePts.length];
    if (Math.hypot(cp.x - entry.rig.root.position.x, cp.z - entry.rig.root.position.z) < 18) {
      state.battleChaseIdx = (state.battleChaseIdx + 1) % battleChasePts.length;
    }
    const nextCp = battleChasePts[state.battleChaseIdx % battleChasePts.length];
    agent.patrolX = nextCp.x; agent.patrolZ = nextCp.z;
  }

  const isNinjaFighter = isNinjaAsset(entry.meta) && !(isHero && heroSniperActive);
  const isHeroArchetype = isRoboCopAsset(entry.meta) || isSuperheroAsset(entry.meta);
  const heroBracingSniper = isHero && heroSniperActive && Boolean(targetEntry) && battleEffectiveCamPreset === 'sniper';
  const cruiseSpd = isGank ? (isChaseMode ? 26 : 25) : isMonster ? (isChaseMode ? 24 : 22.5) : heroBracingSniper ? 1.2 : isNinjaFighter ? (isHero ? 31.5 : 27.5) : isHeroArchetype ? 21 : isHero ? (isChaseMode ? 23.5 : heroSniperActive ? 10 : 20.5) : 17.5;
  const shootRange = isHero && heroSniperActive ? Math.max(190, arenaLimit * 1.65) : isNinjaFighter ? NINJA_MELEE_REACH : isMonster ? 110 : isHeroArchetype ? 95 : isGank ? 50 : 52;
  const effMoveMode: BattleMoveMode = heroBracingSniper || isNinjaFighter || isMonster ? 'chase' : isChaseMode ? (isHero ? 'roam_fire' : 'chase') : (agent.moveMode ?? 'roam_fire');
  const move = computeBattleMovement(entry.rig.root.position, entry.rig.root.rotation.y, targetEntry ? targetEntry.rig.root.position : null, { x: agent.patrolX, z: agent.patrolZ }, agent.strafeDir, cruiseSpd, dt, arenaLimit, shootRange, effMoveMode);
  return { skip: false, agent, targetEntry, isHero, isMonster, isGank, isNinjaFighter, isHeroArchetype, shootRange, move };
}

export function applyBattleAgentRepelAndGround(
  deps: BattleCombatantSetupDeps,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  combatantEntries: Array<[string, SceneRigEntry]>,
  id: string,
  entry: SceneRigEntry,
  isNinjaFighter: boolean,
  move: { x: number; z: number; rotationY: number },
  leapDashX: number,
  leapDashZ: number,
  ninjaLeapOffsetY: number,
  arenaLimit: number,
  dt: number,
  clockElapsed: number,
): { finalX: number; gy: number; finalZ: number; battleElev: ReturnType<typeof resolveActorSurfaceY> } {
  let pushForceX = 0, pushForceZ = 0;
  for (const [otherId, otherEntry] of combatantEntries) {
    if (otherId === id || !otherEntry.rig.root.visible) continue;
    const rx = move.x - otherEntry.rig.root.position.x, rz = move.z - otherEntry.rig.root.position.z;
    const rDist = Math.hypot(rx, rz);
    const minSep = isNinjaFighter ? 5.5 : 15;
    if (rDist > 0.05 && rDist < minSep) {
      const strength = ((minSep - rDist) / minSep) * (isNinjaFighter ? 4.5 : 9.5);
      pushForceX += (rx / rDist) * strength;
      pushForceZ += (rz / rDist) * strength;
    }
  }
  const repelVel = deps.battleRepelVelMap.get(id) ?? { x: 0, z: 0 };
  const repelSmooth = 1 - Math.exp(-8 * dt);
  repelVel.x += (pushForceX - repelVel.x) * repelSmooth;
  repelVel.z += (pushForceZ - repelVel.z) * repelSmooth;
  deps.battleRepelVelMap.set(id, repelVel);
  const finalX = Math.max(-arenaLimit, Math.min(arenaLimit, move.x + leapDashX + repelVel.x * dt));
  const finalZ = Math.max(-arenaLimit, Math.min(arenaLimit, move.z + leapDashZ + repelVel.z * dt));
  const rawGy = deps.sampleWorldGround(cur.terrain, objs, finalX, finalZ);
  const prevGy = deps.battleSmoothYMap.get(id);
  const smoothRate = rawGy > (prevGy ?? rawGy) ? 32 : 18;
  const smoothedGy = prevGy === undefined || Math.abs(rawGy - prevGy) > 3.0 ? rawGy : prevGy + (rawGy - prevGy) * (1 - Math.exp(-smoothRate * dt));
  const gy = Math.max(rawGy, smoothedGy);
  deps.battleSmoothYMap.set(id, gy);
  const battleElev = resolveActorSurfaceY({ assetId: entry.meta.assetId, interaction: entry.meta.interaction, baseGroundY: gy, basePosY: entry.meta.position.y, waterVisible: deps.waterVisible, waterBaseY: deps.activeBiomeWaterBaseY, clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(id), mode: 'battle', extraOffsetY: ninjaLeapOffsetY });
  entry.rig.root.position.set(finalX, battleElev.y, finalZ);
  entry.rig.root.rotation.y = move.rotationY;
  entry.shadowDisc.position.set(finalX, gy + 0.04, finalZ);
  const airShadowOff = Math.max(0, battleElev.y - gy);
  entry.shadowDisc.scale.setScalar(airShadowOff > 0.2 ? Math.max(0.38, 1 - airShadowOff * 0.065) : 1);
  return { finalX, gy, finalZ, battleElev };
}
