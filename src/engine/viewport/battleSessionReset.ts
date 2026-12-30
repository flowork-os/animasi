import type * as THREE from 'three';
import {
  computeBattleArenaLimit,
  computeChaseWaypoints,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleDirectorAngle,
  type BattleDirectorState,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { BattleKillFeedEntry, BattleStreakState } from '../../sim/battleHud.ts';
import { createHeroEvolutionState, type BossTelegraphAttack, type DestructibleCoverState, type HeroEvolutionState } from '../../sim/battleV4.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { VehicleFireState } from '../../sim/traffic.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { updateRigColor } from '../models.ts';
import type { AirstrikeSlot } from './battleArenaProps.ts';
import type { ActiveAirDropState } from './battleHookAndAuraStep.ts';
import type { BattleRagdollEntry } from './battleKoAndCover.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleSessionResetDeps {
  camera: THREE.PerspectiveCamera;
  rigMap: Map<string, SceneRigEntry>;
  dynMap?: Map<string, VehicleDynState>;
  damageMap?: Map<string, number>;
  fireStateMap?: Map<string, VehicleFireState>;
  knockbackMap?: Map<string, unknown>;
  actorAirHopMap?: Map<string, unknown>;
  battleAgentMap: Map<string, BattleAgentState>;
  battleRepelVelMap: Map<string, { x: number; z: number }>;
  battleSmoothYMap: Map<string, number>;
  battleRagdollMap: Map<string, BattleRagdollEntry>;
  monsterSlamUntilMap: Map<string, number>;
  bossSummonedIds: Set<string>;
  detonatedBarrelIds: Set<string>;
  coverStateMap: Map<string, DestructibleCoverState>;
  airDropGroup: THREE.Group;
  heroAuraRing: THREE.Mesh;
  airstrikes: AirstrikeSlot[];
  sniperSightLine: THREE.Line;
  teleRingMesh: THREE.Mesh;
  teleFillMesh: THREE.Mesh;
  teleLaneMesh: THREE.Mesh;
  derbyRingMesh: THREE.Mesh;
  derbyWallMesh: THREE.Mesh;
  kothGroup: THREE.Group;
  restoreSniperHiddenHero: () => void;
  sampleWorldGround?: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export interface BattleSessionResetState {
  battleStats: { heroKos: number; monsterKos: number; gankKos: number; carKos: number; deaths: number; lastEvent: string | null };
  battleHudEmitAt: number;
  battleCamInit: boolean;
  battleLastCamPreset: string;
  battleLastZoneKey: string;
  battleZoneCamAngle: number;
  battleDirectorStartAt: number;
  battleDirectorState: BattleDirectorState | null;
  battleLastKoAt: number;
  battleWaveStartAt: number;
  battleWaveClearedPending: boolean;
  battleLastWaveNumber: number;
  battleActiveDirectorAngle: BattleDirectorAngle;
  battleEffectiveCamPreset: BattleCameraPreset;
  battleHookDone: boolean;
  battleStartElapsed: number;
  battleNextAirDropAt: number;
  battleNextAirstrikeAt: number;
  battleChaseIdx: number;
  battleKillFeed: BattleKillFeedEntry[];
  battleKillSeq: number;
  battleStreak: BattleStreakState;
  battleGhostHpPct: number;
  battleHeroWeaponId: string;
  battleHeroCooldownSec: number;
  battleHeroLastShotAt: number;
  battleChasePts: Array<{ x: number; z: number }>;
  activeAirDrop: ActiveAirDropState | null;
  heroEvo: HeroEvolutionState;
  activeBossTelegraph: BossTelegraphAttack | null;
  battleLastTelegraphAt: number;
  derbyRingRadiusLive: number;
  derbyAnchor: { x: number; z: number };
  kothNeedsAnchor: boolean;
  battleLockedTargetId: string | null;
  battlePrevSniperTargetId: string | null;
}

function hideArenaMeshes(deps: BattleSessionResetDeps): void {
  deps.airDropGroup.visible = false;
  deps.airstrikes.forEach((s) => {
    s.active = false;
    s.ring.visible = false;
    s.meteor.visible = false;
  });
  deps.teleRingMesh.visible = false;
  deps.teleFillMesh.visible = false;
  deps.teleLaneMesh.visible = false;
  deps.derbyRingMesh.visible = false;
  deps.derbyWallMesh.visible = false;
  deps.kothGroup.visible = false;
}

export function resetBattleSessionStart(
  deps: BattleSessionResetDeps,
  state: BattleSessionResetState,
  cur: SimulatorViewportProps,
  battleCfg: BattleSettings | undefined,
  clockElapsed: number,
): void {
  state.battleStats.heroKos = 0;
  state.battleStats.monsterKos = 0;
  state.battleStats.gankKos = 0;
  state.battleStats.carKos = 0;
  state.battleStats.deaths = 0;
  state.battleStats.lastEvent = battleCfg?.activeZoneLabel ? `ZONA: ${battleCfg.activeZoneLabel.toUpperCase()}` : 'MODE TEMPUR DIMULAI!';
  deps.battleAgentMap.clear();
  state.battleHudEmitAt = -999;
  state.battleCamInit = false;
  state.battleLastCamPreset = '';
  state.battleLastZoneKey = '';
  state.battleZoneCamAngle = (Math.random() - 0.5) * 2.2;
  state.battleDirectorStartAt = clockElapsed;
  state.battleDirectorState = null;
  state.battleLastKoAt = -999;
  state.battleWaveStartAt = clockElapsed;
  state.battleWaveClearedPending = false;
  state.battleLastWaveNumber = battleCfg?.waveNumber ?? 1;
  state.battleActiveDirectorAngle = battleCfg?.cameraPreset === 'top' ? 'wide' : (battleCfg?.cameraPreset ?? 'wide');
  state.battleEffectiveCamPreset = battleCfg?.cameraPreset ?? 'wide';
  deps.detonatedBarrelIds.clear();
  deps.battleRagdollMap.clear();
  deps.monsterSlamUntilMap.clear();
  deps.bossSummonedIds.clear();
  state.battleHookDone = false;
  state.battleStartElapsed = clockElapsed;
  state.battleNextAirDropAt = clockElapsed + 3.8;
  state.battleNextAirstrikeAt = clockElapsed + 2.8;
  state.battleChaseIdx = 0;
  state.battleKillFeed = [];
  state.battleKillSeq = 0;
  state.battleStreak = { count: 0, label: null, lastKoAt: -999 };
  state.battleGhostHpPct = 100;
  state.battleHeroWeaponId = 'bazoka_blok';
  state.battleHeroCooldownSec = 1.0;
  state.battleHeroLastShotAt = -99;
  state.battleChasePts = computeChaseWaypoints(computeBattleArenaLimit(cur.terrain.size, battleCfg?.wideSpread ?? true), clockElapsed + Math.random() * 10);
  state.activeAirDrop = null;
  state.heroEvo = createHeroEvolutionState();
  deps.coverStateMap.clear();
  state.activeBossTelegraph = null;
  state.battleLastTelegraphAt = clockElapsed;
  state.derbyRingRadiusLive = 64;
  state.derbyAnchor = { x: 0, z: 0 };
  state.kothNeedsAnchor = true;
  hideArenaMeshes(deps);
}

export function resetBattleSessionStop(
  deps: BattleSessionResetDeps,
  state: BattleSessionResetState,
  cur: SimulatorViewportProps,
  objs: SceneObject[] = [],
): void {
  state.battleCamInit = false;
  state.battleLastCamPreset = '';
  state.battleLastZoneKey = '';
  deps.restoreSniperHiddenHero();
  if (Math.abs(deps.camera.fov - 52) > 0.1) {
    deps.camera.fov = 52;
    deps.camera.updateProjectionMatrix();
  }
  const restoreIds = new Set<string>([
    ...deps.battleAgentMap.keys(),
    ...(deps.fireStateMap ? deps.fireStateMap.keys() : []),
    ...(deps.damageMap ? deps.damageMap.keys() : []),
    ...(deps.knockbackMap ? deps.knockbackMap.keys() : []),
  ]);
  restoreIds.forEach((bid) => {
    const be = deps.rigMap.get(bid);
    if (!be) return;
    be.rig.root.visible = be.meta.visible;
    be.shadowDisc.visible = be.meta.visible && be.meta.assetId !== 'road_strip';
    be.rig.root.rotation.x = 0;
    be.rig.root.rotation.z = 0;
    be.rig.bodyGroup.rotation.set(0, 0, 0);
    be.rig.bodyGroup.position.y = 0;
    be.rig.bodyGroup.scale.set(1, 1, 1);
    updateRigColor(be.rig, be.meta.color);
    if (deps.sampleWorldGround && (be.meta.interaction !== 'aircraft' || be.meta.isParked)) {
      const gy = deps.sampleWorldGround(cur.terrain, objs, be.rig.root.position.x, be.rig.root.position.z);
      be.rig.root.position.y = gy;
      be.shadowDisc.position.set(be.rig.root.position.x, gy + 0.04, be.rig.root.position.z);
      const ds = deps.dynMap?.get(bid);
      if (ds) { ds.position.y = gy; ds.speed = 0; ds.verticalVel = 0; }
    }
  });
  deps.fireStateMap?.clear();
  deps.damageMap?.clear();
  deps.knockbackMap?.clear();
  deps.actorAirHopMap?.clear();
  deps.battleAgentMap.clear();
  deps.battleRepelVelMap.clear();
  deps.battleSmoothYMap.clear();
  deps.battleRagdollMap.clear();
  deps.monsterSlamUntilMap.clear();
  deps.bossSummonedIds.clear();
  state.activeAirDrop = null;
  deps.heroAuraRing.visible = false;
  state.battleLockedTargetId = null;
  state.battlePrevSniperTargetId = null;
  deps.sniperSightLine.visible = false;
  state.activeBossTelegraph = null;
  deps.coverStateMap.clear();
  state.heroEvo = createHeroEvolutionState();
  hideArenaMeshes(deps);
  cur.onBattleHud?.(null);
}
