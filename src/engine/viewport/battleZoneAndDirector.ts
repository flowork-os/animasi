import {
  canBeBattleHero,
  isBattleCombatant,
  stepAutoDirectorState,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleDirectorAngle,
  type BattleDirectorState,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { getWeaponForObject } from '../../sim/weapons.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleZoneDirectorDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  battleAgentMap: Map<string, BattleAgentState>;
  detonatedBarrelIds: Set<string>;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export interface BattleZoneDirectorState {
  activeControlId: string | null;
  boardedVehicleId: string | null;
  driverCharacterId: string | null;
  battleLastWaveNumber: number;
  battleWaveStartAt: number;
  battleWaveClearedPending: boolean;
  battleDirectorState: BattleDirectorState | null;
  battleActiveDirectorAngle: BattleDirectorAngle;
  battleEffectiveCamPreset: BattleCameraPreset;
  battleZoneCamAngle: number;
  battleLastZoneKey: string;
  battleCamInit: boolean;
  derbyAnchor: { x: number; z: number };
  kothNeedsAnchor: boolean;
  battleStats: { lastEvent: string | null };
}

export function stepBattleHeroAndZone(
  deps: BattleZoneDirectorDeps,
  state: BattleZoneDirectorState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleCfg: BattleSettings,
  battleLockedTargetId: string | null,
  battleDirectorStartAt: number,
  battleLastKoAt: number,
  dt: number,
  clockElapsed: number,
): {
  combatantEntries: Array<[string, SceneRigEntry]>;
  heroId: string | null;
  heroEntry: SceneRigEntry | null;
  heroSniperActive: boolean;
} {
  const combatantEntries = Array.from(deps.rigMap.entries()).filter(
    ([id, e]) =>
      (isBattleCombatant(e.meta) ||
        (e.meta.isMainVehicle && canBeBattleHero(e.meta)) ||
        (state.boardedVehicleId !== null && id === state.boardedVehicleId)) &&
      e.meta.visible,
  );
  const boardedPair = state.boardedVehicleId !== null
    ? combatantEntries.find(([id]) => id === state.boardedVehicleId)
    : undefined;
  const heroPair =
    boardedPair ??
    combatantEntries.find(([, e]) => e.meta.isMainVehicle && e.meta.interaction === 'character') ??
    combatantEntries.find(([, e]) => e.meta.interaction === 'character') ??
    combatantEntries.find(([, e]) => e.meta.isMainVehicle) ??
    (state.activeControlId ? combatantEntries.find(([id]) => id === state.activeControlId) : undefined) ??
    combatantEntries[0];

  const heroId = heroPair?.[0] ?? null;
  const heroEntry = heroPair?.[1] ?? null;
  if (heroPair) state.activeControlId = heroPair[0];

  // Auto-eject character if their boarded vehicle is knocked out during battle
  if (state.boardedVehicleId && state.driverCharacterId) {
    const bBag = deps.battleAgentMap.get(state.boardedVehicleId);
    if (bBag && bBag.respawnAt !== null) {
      const drv = deps.rigMap.get(state.driverCharacterId);
      const veh = deps.rigMap.get(state.boardedVehicleId);
      if (drv && veh) {
        const ex = veh.rig.root.position.x + 3.0;
        const ez = veh.rig.root.position.z + 3.0;
        const ey = deps.sampleWorldGround(cur.terrain, objs, ex, ez);
        drv.rig.root.position.set(ex, ey, ez);
        drv.rig.root.visible = true;
        drv.shadowDisc.visible = true;
        const dDs = deps.dynMap.get(state.driverCharacterId);
        if (dDs) dDs.position = { x: ex, y: ey, z: ez };
        state.activeControlId = state.driverCharacterId;
        cur.onFocusedObjectChange?.(drv.meta);
      }
      state.boardedVehicleId = null;
      state.driverCharacterId = null;
    }
  }

  const heroDefaultSpec = heroPair ? getWeaponForObject(heroPair[1].meta) : null;
  if ((battleCfg.waveNumber ?? 1) !== state.battleLastWaveNumber) {
    state.battleLastWaveNumber = battleCfg.waveNumber ?? 1;
    state.battleWaveStartAt = clockElapsed;
    state.battleWaveClearedPending = false;
  }

  const manualTopOverride = cur.cameraMode === 'top' || battleCfg.cameraPreset === 'top';
  if (battleCfg.autoDirector && !manualTopOverride) {
    const hasPrevTarget = Boolean(battleLockedTargetId || deps.battleAgentMap.get(heroId ?? '')?.targetId);
    const dirSeed =
      battleDirectorStartAt * 3.17 +
      (state.battleDirectorState ? state.battleDirectorState.lastCutAt * 7.13 + state.battleDirectorState.durationSec * 1.9 : 1.0);
    state.battleDirectorState = stepAutoDirectorState(
      state.battleDirectorState,
      clockElapsed - battleDirectorStartAt,
      clockElapsed - battleLastKoAt,
      hasPrevTarget,
      dirSeed,
    );
    state.battleActiveDirectorAngle = state.battleDirectorState.angle;
    state.battleEffectiveCamPreset = state.battleActiveDirectorAngle === 'closeup' ? 'follow' : state.battleActiveDirectorAngle;
    if (state.battleDirectorState.phase === 'discover') {
      state.battleZoneCamAngle += dt * 0.42 * state.battleDirectorState.orbitDir;
    }
  } else {
    state.battleDirectorState = null;
    const baseCam: BattleCameraPreset = cur.cameraMode === 'top' ? 'top' : (battleCfg.cameraPreset ?? 'wide');
    state.battleEffectiveCamPreset = baseCam;
    state.battleActiveDirectorAngle = baseCam === 'top' ? 'wide' : baseCam;
  }

  const heroSniperActive = Boolean(
    battleCfg.sniperMode || state.battleEffectiveCamPreset === 'sniper' || heroDefaultSpec?.weaponId === 'sniper_rail',
  );

  const curZoneKey = `${battleCfg.activeZoneId ?? 'center'}:${battleCfg.zoneVersion ?? 0}`;
  if (curZoneKey !== state.battleLastZoneKey) {
    const isRelocate = state.battleLastZoneKey !== '';
    state.battleLastZoneKey = curZoneKey;
    state.battleZoneCamAngle = ((battleCfg.zoneVersion ?? 1) * 1.9 + (heroPair?.[1].meta.position.x ?? 0) * 0.04) % (Math.PI * 2);
    state.battleCamInit = false;
    state.battleWaveStartAt = clockElapsed;
    state.battleWaveClearedPending = false;
    deps.detonatedBarrelIds.clear();
    if (heroPair) state.derbyAnchor = { x: heroPair[1].meta.position.x, z: heroPair[1].meta.position.z };
    state.kothNeedsAnchor = true;
    if (isRelocate && battleCfg.activeZoneLabel) {
      state.battleStats.lastEvent = `ZONA: ${battleCfg.activeZoneLabel.toUpperCase()}`;
    }
    for (const [cid, centry] of combatantEntries) {
      const tx = centry.meta.position.x;
      const tz = centry.meta.position.z;
      const gy = deps.sampleWorldGround(cur.terrain, objs, tx, tz);
      centry.rig.root.position.set(tx, gy, tz);
      centry.shadowDisc.position.set(tx, gy + 0.04, tz);
      const ds = deps.dynMap.get(cid);
      if (ds) { ds.position = { x: tx, y: gy, z: tz }; ds.speed = 0; }
      const bag = deps.battleAgentMap.get(cid);
      if (bag) { bag.targetId = null; bag.patrolX = tx; bag.patrolZ = tz; bag.retargetAt = clockElapsed; bag.respawnAt = null; }
    }
  }

  return { combatantEntries, heroId, heroEntry, heroSniperActive };
}
