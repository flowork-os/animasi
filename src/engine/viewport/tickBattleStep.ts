import type * as THREE from 'three';
import {
  BATTLE_BOSS_MAX_HP_SCALE, BATTLE_GANK_MAX_HP_SCALE, BATTLE_MONSTER_MAX_HP_SCALE,
  computeBattleArenaLimit, isGankMotorAsset, isMonsterAsset,
} from '../../sim/battle.ts';
import { stepHeroEvolution } from '../../sim/battleV4.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { WeaponSpec } from '../../sim/weapons.ts';
import type { ModelRig } from '../models.ts';
import { stepBattleAirstrikes } from './battleAirstrikeStep.ts';
import { detonateBattleExplosiveBarrel } from './battleBarrelExplosion.ts';
import { stepBossTelegraphs } from './battleBossTelegraphStep.ts';
import { stepBattleCombatantPoseAndWeapon } from './battleCombatantPoseStep.ts';
import { applyBattleAgentRepelAndGround, collectBattleTargetCandidates, stepBattleAgentPrep } from './battleCombatantSetup.ts';
import { stepBattleDerbyAndDuel } from './battleDerbyAndDuelStep.ts';
import { fireBattleWeaponImpl } from './battleFireWeapon.ts';
import { stepBattleHookAuraAndAirDrop } from './battleHookAndAuraStep.ts';
import { emitBattleHudFrame } from './battleHudStep.ts';
import { applyArenaCoverDamage, recordBattleKoEvent } from './battleKoAndCover.ts';
import { stepBattleKoth } from './battleKothStep.ts';
import { stepBattleNinjaLeapImpact, stepBattleNinjaLeapStart } from './battleNinjaLeapStep.ts';
import { resetBattleSessionStart, resetBattleSessionStop } from './battleSessionReset.ts';
import { stepBattleHeroAndZone } from './battleZoneAndDirector.ts';
import type { TickEduResult } from './tickEduAndTraffic.ts';
import type { TickModeResult } from './tickModeAndSync.ts';
import type { SimulatorViewportProps } from './types.ts';
import type { ViewportHelpers } from './viewportHelpers.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';

export function runTickBattle(
  s: ViewportSceneBundle,
  st: ViewportState,
  h: ViewportHelpers,
  cur: SimulatorViewportProps,
  modeRes: TickModeResult,
  eduRes: TickEduResult,
  dt: number,
  clockElapsed: number,
) {
  const { objs, destructibles, propCol, triggerSmashLaunch } = modeRes;
  const { animateRobloxWalkPose, spellingActiveNow, applyVehicleFireDamage } = eduRes;
  const battleCfg = cur.battleSettings;
  const eduFocusActiveNow =
    spellingActiveNow || Boolean(cur.quizBanner) || Boolean(cur.colorTunnelSettings?.active) ||
    cur.activeStudioSubMode === 'spell' || cur.activeStudioSubMode === 'az' ||
    cur.activeStudioSubMode === 'shapes' || cur.activeStudioSubMode === 'colors' ||
    cur.activeStudioSubMode === 'quiz';
  const battleActiveNow = Boolean(battleCfg?.active) && !eduFocusActiveNow && !cur.runSettings.paused;
  const ba = s.battleArena;
  const battleResetDeps = {
    camera: s.camera, rigMap: st.rigMap, dynMap: st.dynMap, damageMap: st.damageMap,
    fireStateMap: st.fireStateMap, knockbackMap: st.knockbackMap, actorAirHopMap: st.actorAirHopMap,
    battleAgentMap: st.battleAgentMap,
    battleRepelVelMap: st.battleRepelVelMap, battleSmoothYMap: st.battleSmoothYMap,
    battleRagdollMap: st.battleRagdollMap, monsterSlamUntilMap: st.monsterSlamUntilMap,
    bossSummonedIds: st.bossSummonedIds, detonatedBarrelIds: st.detonatedBarrelIds,
    coverStateMap: st.coverStateMap, airDropGroup: ba.airDropGroup, heroAuraRing: ba.heroAuraRing,
    airstrikes: ba.airstrikes, sniperSightLine: s.sniperSightLine, teleRingMesh: ba.teleRingMesh,
    teleFillMesh: ba.teleFillMesh, teleLaneMesh: ba.teleLaneMesh, derbyRingMesh: ba.derbyRingMesh,
    derbyWallMesh: ba.derbyWallMesh, kothGroup: ba.kothGroup, restoreSniperHiddenHero: h.restoreSniperHiddenHero,
    sampleWorldGround: h.sampleWorldGround,
  };
  if (battleActiveNow && !st.battleWasActive) {
    resetBattleSessionStart(battleResetDeps, st, cur, battleCfg, clockElapsed);
  }
  if (!battleActiveNow && st.battleWasActive) {
    resetBattleSessionStop(battleResetDeps, st, cur, objs);
  }
  st.battleWasActive = battleActiveNow;

  let battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null = null;
  let battleHeroTargetEntry: { rig: ModelRig; meta: SceneObject } | null = null;
  let battleHeroId: string | null = null;

  if (battleActiveNow && battleCfg) {
    const arenaLimit = computeBattleArenaLimit(cur.terrain.size, battleCfg.wideSpread ?? true);
    const { combatantEntries, heroId, heroEntry, heroSniperActive } = stepBattleHeroAndZone(
      { rigMap: st.rigMap, dynMap: st.dynMap, battleAgentMap: st.battleAgentMap, detonatedBarrelIds: st.detonatedBarrelIds, sampleWorldGround: h.sampleWorldGround },
      st, cur, objs, battleCfg, st.battleLockedTargetId, st.battleDirectorStartAt, st.battleLastKoAt, dt, clockElapsed,
    );
    battleHeroId = heroId;
    battleHeroEntry = heroEntry;

    const emitHitMarker = (kind: 'hit' | 'kill') => {
      if (kind === 'kill' || clockElapsed - st.battleLastHitMarkerAt >= 0.09) {
        st.battleLastHitMarkerAt = clockElapsed;
        cur.onHeroHitMarker?.(kind);
      }
    };
    const koDeps = {
      rigMap: st.rigMap, battleRagdollMap: st.battleRagdollMap, coverStateMap: st.coverStateMap,
      brokenSet: st.brokenSet, camera: s.camera, weaponFx: s.weaponFx, realisticVfx: s.realisticVfx, emitHitMarker,
    };
    const recordBattleKo = (targetMeta: SceneObject, targetId: string, shooterId: string, shooterName: string, koPos?: THREE.Vector3, wasSniperShot = false) => {
      recordBattleKoEvent(
        koDeps, st, cur, battleCfg, heroId, battleHeroEntry, st.battleHeroWeaponId,
        st.battleStartElapsed, targetMeta, targetId, shooterId, shooterName, koPos, wasSniperShot, clockElapsed,
      );
    };
    const damageArenaCover = (coverId: string, amount: number, shooterId: string) => {
      applyArenaCoverDamage(koDeps, st, cur, battleCfg, heroId, coverId, amount, shooterId);
    };
    const getHpScale = (targetMeta: SceneObject, targetId: string): number | undefined => {
      if (targetId === heroId) return undefined;
      return targetMeta.isBoss ? BATTLE_BOSS_MAX_HP_SCALE : isMonsterAsset(targetMeta) ? BATTLE_MONSTER_MAX_HP_SCALE : isGankMotorAsset(targetMeta) ? BATTLE_GANK_MAX_HP_SCALE : 1;
    };
    const detonateExplosiveBarrel = (barrelId: string, shooterId: string, depth = 0) => {
      detonateBattleExplosiveBarrel(
        {
          rigMap: st.rigMap, battleAgentMap: st.battleAgentMap, detonatedBarrelIds: st.detonatedBarrelIds,
          brokenSet: st.brokenSet, camera: s.camera, realisticVfx: s.realisticVfx, weaponFx: s.weaponFx,
          getHpScale, recordBattleKo, emitHitMarker, damageArenaCover, applyVehicleFireDamage,
        },
        st, cur, heroId, barrelId, shooterId, clockElapsed, depth,
      );
    };
    const fireBattleWeapon = (shooterId: string, shooter: { rig: ModelRig; meta: SceneObject }, spec: WeaponSpec, targetEntry: { rig: ModelRig; meta: SceneObject }, targetId: string) => {
      fireBattleWeaponImpl(
        {
          camera: s.camera, rigMap: st.rigMap, battleAgentMap: st.battleAgentMap, fireStateMap: st.fireStateMap,
          detonatedBarrelIds: st.detonatedBarrelIds, robloxRecoilUntilMap: st.robloxRecoilUntilMap,
          monsterSlamUntilMap: st.monsterSlamUntilMap, ninjaLeapMap: st.ninjaLeapMap, ninjaSlashMap: st.ninjaSlashMap,
          realisticVfx: s.realisticVfx, weaponFx: s.weaponFx, battleStats: st.battleStats,
          getHpScale, detonateExplosiveBarrel, recordBattleKo, emitHitMarker, applyVehicleFireDamage,
        },
        st, cur, battleCfg, heroId, st.heroEvo, st.battleEffectiveCamPreset, clockElapsed,
        shooterId, shooter, spec, targetEntry, targetId,
      );
    };

    const bSetupDeps = {
      rigMap: st.rigMap, dynMap: st.dynMap, damageMap: st.damageMap,
      battleAgentMap: st.battleAgentMap, fireStateMap: st.fireStateMap,
      battleRagdollMap: st.battleRagdollMap, battleRepelVelMap: st.battleRepelVelMap,
      battleSmoothYMap: st.battleSmoothYMap, realisticVfx: s.realisticVfx,
      waterVisible: s.waterMesh.visible, activeBiomeWaterBaseY: st.activeBiomeWaterBaseY,
      sampleWorldGround: h.sampleWorldGround, hashPhaseSeed: h.hashPhaseSeed,
    };
    const allCandidates = collectBattleTargetCandidates(bSetupDeps, heroId);
    let heroTargetName: string | null = null;
    const bCounters = { rivalAliveCount: 0, monsterAliveCount: 0, gankAliveCount: 0 };

    for (const [id, entry] of combatantEntries) {
      const prep = stepBattleAgentPrep(
        bSetupDeps, st, bCounters, cur, objs, battleCfg, allCandidates, st.battleChasePts,
        heroId, heroSniperActive, st.battleEffectiveCamPreset, arenaLimit, id, entry, dt, clockElapsed,
      );
      if (prep.skip || !prep.move) continue;
      const { agent, targetEntry, isHero, isMonster, isGank, isNinjaFighter, isHeroArchetype, shootRange, move } = prep;
      if (isHero && targetEntry) {
        heroTargetName = targetEntry.meta.name;
        battleHeroTargetEntry = targetEntry;
      }
      const ninjaLeapDeps = {
        camera: s.camera, rigMap: st.rigMap, battleAgentMap: st.battleAgentMap, ninjaLeapMap: st.ninjaLeapMap,
        detonatedBarrelIds: st.detonatedBarrelIds, realisticVfx: s.realisticVfx, weaponFx: s.weaponFx,
        getHpScale, recordBattleKo, emitHitMarker, applyVehicleFireDamage, detonateExplosiveBarrel, damageArenaCover,
      };
      const { activeNinjaLeap, ninjaLeapOffsetY, leapDashX, leapDashZ } = isNinjaFighter
        ? stepBattleNinjaLeapStart(ninjaLeapDeps, id, entry, targetEntry, agent.targetId, move.distToTarget, dt, clockElapsed)
        : { activeNinjaLeap: null, ninjaLeapOffsetY: 0, leapDashX: 0, leapDashZ: 0 };
      const { finalX, gy, finalZ, battleElev } = applyBattleAgentRepelAndGround(
        bSetupDeps, cur, objs, combatantEntries, id, entry, isNinjaFighter,
        move, leapDashX, leapDashZ, ninjaLeapOffsetY, arenaLimit, dt, clockElapsed,
      );
      if (isNinjaFighter && activeNinjaLeap) {
        stepBattleNinjaLeapImpact(
          ninjaLeapDeps, st, cur, battleCfg, combatantEntries, heroId, st.heroEvo,
          id, entry, isHero, activeNinjaLeap, finalX, gy, finalZ, move.rotationY, clockElapsed,
        );
      }
      stepBattleCombatantPoseAndWeapon(
        { dynMap: st.dynMap, monsterSlamUntilMap: st.monsterSlamUntilMap, realisticVfx: s.realisticVfx, getChassisState: h.getChassisState, hashPhaseSeed: h.hashPhaseSeed, animateRobloxWalkPose, fireBattleWeapon },
        st, cur, battleCfg, st.heroEvo, id, entry, agent, targetEntry,
        isHero, heroSniperActive, isNinjaFighter, isHeroArchetype, isMonster, isGank,
        battleElev.isAirborne, finalX, battleElev.y, gy, finalZ, move, shootRange, dt, clockElapsed,
      );
    }
    const { rivalAliveCount, monsterAliveCount, gankAliveCount } = bCounters;

    stepBattleHookAuraAndAirDrop(
      {
        heroAuraMat: ba.heroAuraMat, heroAuraRing: ba.heroAuraRing, airDropGroup: ba.airDropGroup,
        adCrate: ba.adCrate, adCrateMat: ba.adCrateMat, adCanopy: ba.adCanopy,
        adBeaconRing: ba.adBeaconRing, adBeaconMat: ba.adBeaconMat, battleAgentMap: st.battleAgentMap,
        realisticVfx: s.realisticVfx, weaponFx: s.weaponFx, sampleWorldGround: h.sampleWorldGround, emitHitMarker,
      },
      st, cur, objs, battleCfg, battleHeroEntry, heroId, st.heroEvo,
      st.battleEffectiveCamPreset, st.battleStartElapsed, st.battleHookTriggerAt, arenaLimit, dt, clockElapsed,
    );
    stepBattleAirstrikes(
      {
        airstrikes: ba.airstrikes, rigMap: st.rigMap, battleAgentMap: st.battleAgentMap,
        detonatedBarrelIds: st.detonatedBarrelIds, scorchPool: s.vfxPools.scorchPool,
        camera: s.camera, realisticVfx: s.realisticVfx, weaponFx: s.weaponFx,
        sampleWorldGround: h.sampleWorldGround, applyTerrainCraterAt: destructibles.applyTerrainCraterAt,
        blastWorldProps: propCol.blastWorldProps, detonateExplosiveBarrel, getHpScale, recordBattleKo,
        triggerTreeTopple: destructibles.triggerTreeTopple, triggerSmashLaunch,
      },
      st, cur, objs, battleCfg, combatantEntries, battleHeroEntry, heroId, arenaLimit, dt, clockElapsed,
    );
    if (battleCfg.comboEvolution !== false) st.heroEvo = stepHeroEvolution(st.heroEvo, dt);
    stepBossTelegraphs(
      {
        rigMap: st.rigMap, battleAgentMap: st.battleAgentMap, bossSummonedIds: st.bossSummonedIds,
        detonatedBarrelIds: st.detonatedBarrelIds, camera: s.camera, teleRingMesh: ba.teleRingMesh, teleRingMat: ba.teleRingMat,
        teleFillMesh: ba.teleFillMesh, teleFillMat: ba.teleFillMat, teleLaneMesh: ba.teleLaneMesh, teleLaneMat: ba.teleLaneMat,
        weaponFx: s.weaponFx, realisticVfx: s.realisticVfx, sampleWorldGround: h.sampleWorldGround,
        damageArenaCover, detonateExplosiveBarrel, getHpScale, recordBattleKo,
      },
      st, cur, objs, battleCfg, combatantEntries, battleHeroEntry, heroId, st.battleStartElapsed, clockElapsed,
    );
    stepBattleDerbyAndDuel(
      {
        derbyRingMesh: ba.derbyRingMesh, derbyRingMat: ba.derbyRingMat, derbyWallMesh: ba.derbyWallMesh,
        derbyAnchor: st.derbyAnchor, dynMap: st.dynMap, battleAgentMap: st.battleAgentMap,
        ninjaSlashMap: st.ninjaSlashMap, ninjaLeapMap: st.ninjaLeapMap, realisticVfx: s.realisticVfx,
        weaponFx: s.weaponFx, sampleWorldGround: h.sampleWorldGround, getHpScale, recordBattleKo,
      },
      st, cur, objs, battleCfg, combatantEntries, heroId, st.battleStartElapsed, arenaLimit, dt, clockElapsed,
    );
    stepBattleKoth(
      {
        kothGroup: ba.kothGroup, kothMat: ba.kothMat, kothDiscMat: ba.kothDiscMat, kothBeamMat: ba.kothBeamMat,
        battleAgentMap: st.battleAgentMap, battleStats: st.battleStats, weaponFx: s.weaponFx,
        realisticVfx: s.realisticVfx, sampleWorldGround: h.sampleWorldGround,
      },
      st, cur, objs, battleCfg, combatantEntries, battleHeroEntry, heroId, arenaLimit, dt, clockElapsed,
    );
    if (battleCfg.waveMode && !st.battleWaveClearedPending && clockElapsed - st.battleWaveStartAt > 2.2 && rivalAliveCount + monsterAliveCount + gankAliveCount === 0) {
      st.battleWaveClearedPending = true;
      cur.onWaveCleared?.(battleCfg.waveNumber ?? 1);
    }
    emitBattleHudFrame(
      { battleAgentMap: st.battleAgentMap, battleStats: st.battleStats, battleStreak: st.battleStreak, airstrikes: ba.airstrikes },
      st, cur, battleCfg, combatantEntries, battleHeroEntry, battleHeroTargetEntry,
      heroId, heroTargetName, heroSniperActive, st.battleEffectiveCamPreset,
      st.battleHeroWeaponId, st.battleHeroCooldownSec, st.battleHeroLastShotAt, st.heroEvo, st.kothZone,
      st.activeAirDrop, Boolean(st.activeBossTelegraph), st.derbyRingRadiusLive,
      rivalAliveCount, monsterAliveCount, gankAliveCount, arenaLimit, dt, clockElapsed,
    );
  }

  return { battleCfg, battleActiveNow, battleHeroEntry, battleHeroTargetEntry, battleHeroId };
}

export type TickBattleResult = ReturnType<typeof runTickBattle>;
