import * as THREE from 'three';
import type { BattleAgentState, BattleSettings } from '../../sim/battle.ts';
import {
  createKothZoneState,
  pickNextKothAnchor,
  registerHeroKillEvolution,
  stepKothZone,
  type HeroEvolutionState,
  type KothZoneState,
} from '../../sim/battleV4.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleKothState {
  kothNeedsAnchor: boolean;
  kothZone: KothZoneState;
  heroEvo: HeroEvolutionState;
}

export interface BattleKothDeps {
  kothGroup: THREE.Group;
  kothMat: THREE.MeshBasicMaterial;
  kothDiscMat: THREE.MeshBasicMaterial;
  kothBeamMat: THREE.MeshBasicMaterial;
  battleAgentMap: Map<string, BattleAgentState>;
  battleStats: { lastEvent: string | null };
  weaponFx: WeaponVisualSystem;
  realisticVfx: RealisticVfxSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export function stepBattleKoth(
  deps: BattleKothDeps,
  state: BattleKothState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleCfg: BattleSettings,
  combatantEntries: Array<[string, SceneRigEntry]>,
  battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  heroId: string | null,
  arenaLimit: number,
  dt: number,
  clockElapsed: number,
): void {
  if (battleCfg.battleMode !== 'koth') {
    deps.kothGroup.visible = false;
    return;
  }
  if (state.kothNeedsAnchor && battleHeroEntry) {
    const hp = battleHeroEntry.rig.root.position;
    state.kothZone = createKothZoneState(hp.x + 8, hp.z - 8, 13);
    state.kothNeedsAnchor = false;
  }
  const gyZone = deps.sampleWorldGround(cur.terrain, objs, state.kothZone.x, state.kothZone.z) + 0.28;
  deps.kothGroup.visible = true;
  deps.kothGroup.position.set(state.kothZone.x, gyZone, state.kothZone.z);
  deps.kothGroup.scale.set(state.kothZone.radius, 1, state.kothZone.radius);
  const enemyPts = combatantEntries
    .filter(([cid, ce]) => cid !== heroId && ce.rig.root.visible)
    .map(([, ce]) => ({ x: ce.rig.root.position.x, z: ce.rig.root.position.z }));
  const kRes = stepKothZone(
    state.kothZone,
    battleHeroEntry ? { x: battleHeroEntry.rig.root.position.x, z: battleHeroEntry.rig.root.position.z } : null,
    enemyPts,
    dt,
  );
  state.kothZone = kRes.next;
  const zColor =
    state.kothZone.status === 'capturing'
      ? '#10b981'
      : state.kothZone.status === 'contested'
        ? '#f59e0b'
        : '#38bdf8';
  deps.kothMat.color.set(zColor);
  deps.kothDiscMat.color.set(zColor);
  deps.kothBeamMat.color.set(zColor);
  deps.kothBeamMat.opacity = 0.08 + (state.kothZone.progressPct / 100) * 0.22;
  if (kRes.justCaptured) {
    const zp = new THREE.Vector3(state.kothZone.x, gyZone + 0.8, state.kothZone.z);
    deps.weaponFx.spawnWave(zp, 20, 0.85, '#10b981');
    deps.realisticVfx.emitSparks(zp, 34, 1.9);
    cur.audioEngine.playFireworkBurst();
    if (heroId) {
      const hb = deps.battleAgentMap.get(heroId);
      if (hb) hb.hp = Math.min(1, hb.hp + 0.35);
    }
    if (battleCfg.comboEvolution !== false) {
      state.heroEvo = registerHeroKillEvolution(state.heroEvo, 'zone').next;
    }
    deps.battleStats.lastEvent = `ZONE #${state.kothZone.capturesCount} CAPTURED!`;
    const nextSpot = pickNextKothAnchor(arenaLimit, clockElapsed * 2.1 + state.kothZone.capturesCount, state.kothZone.zoneIndex);
    state.kothZone = {
      ...state.kothZone,
      x: nextSpot.x,
      z: nextSpot.z,
      zoneIndex: nextSpot.zoneIndex,
      progressPct: 0,
      status: 'idle',
    };
  }
}
