import * as THREE from 'three';
import { canTriggerMeleeParry } from '../../sim/actorModes.ts';
import {
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
  type BattleAgentState,
  type BattleSettings,
} from '../../sim/battle.ts';
import {
  computeDerbyRamImpact,
  computeDerbyRingRadius,
  isOutsideDerbyRing,
} from '../../sim/battleV4.ts';
import { checkMeleeParryClash, computeRammingDamageBonus } from '../../sim/meleeDuel.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import { triggerSlowMo, type SlowMoState } from '../../sim/realism.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

const HEAVY_RAM_ASSETS = new Set([
  'monster_truck',
  'tank_mini',
  'tank_abrams',
  'tank_leopard',
  'tank_t90',
  'tank_merkava',
  'dump_truck',
]);

export interface BattleDerbyAndDuelState {
  derbyRingRadiusLive: number;
  lastRamHighlightAt: number;
  lastMeleeParryAt: number;
  slowMoState: SlowMoState;
  cameraShake: number;
}

export interface BattleDerbyAndDuelDeps {
  derbyRingMesh: THREE.Mesh;
  derbyRingMat: THREE.MeshBasicMaterial;
  derbyWallMesh: THREE.Mesh;
  derbyAnchor: { x: number; z: number };
  dynMap: Map<string, VehicleDynState>;
  battleAgentMap: Map<string, BattleAgentState>;
  ninjaSlashMap: Map<string, unknown>;
  ninjaLeapMap: Map<string, unknown>;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  getHpScale: (meta: SceneObject, id: string) => number | undefined;
  recordBattleKo: (meta: SceneObject, id: string, killerId: string, weaponLabel: string, pos: THREE.Vector3, silent: boolean) => void;
}

export function stepBattleDerbyAndDuel(
  deps: BattleDerbyAndDuelDeps,
  state: BattleDerbyAndDuelState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleCfg: BattleSettings,
  combatantEntries: Array<[string, SceneRigEntry]>,
  heroId: string | null,
  battleStartElapsed: number,
  arenaLimit: number,
  dt: number,
  clockElapsed: number,
): void {
  if (battleCfg.battleMode === 'derby') {
    state.derbyRingRadiusLive = computeDerbyRingRadius(clockElapsed - battleStartElapsed, Math.min(72, arenaLimit * 0.92), 20, 44);
    const anchorPos = deps.derbyAnchor;
    const gyRing = deps.sampleWorldGround(cur.terrain, objs, anchorPos.x, anchorPos.z) + 0.35;
    deps.derbyRingMesh.visible = true;
    deps.derbyRingMesh.position.set(anchorPos.x, gyRing, anchorPos.z);
    deps.derbyRingMesh.scale.setScalar(state.derbyRingRadiusLive);
    deps.derbyRingMat.opacity = 0.65 + Math.sin(clockElapsed * 8) * 0.25;
    deps.derbyWallMesh.visible = true;
    deps.derbyWallMesh.position.set(anchorPos.x, gyRing + 2.4, anchorPos.z);
    deps.derbyWallMesh.scale.set(state.derbyRingRadiusLive, 1, state.derbyRingRadiusLive);

    for (const [cid, ce] of combatantEntries) {
      if (!ce.rig.root.visible) continue;
      const bag = deps.battleAgentMap.get(cid);
      if (!bag || bag.respawnAt !== null) continue;
      if (isOutsideDerbyRing(ce.rig.root.position, anchorPos, state.derbyRingRadiusLive)) {
        const dr = applyBattleDamage(
          bag.hp, false, 0.14 * dt, clockElapsed,
          cid === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
          cid === heroId, deps.getHpScale(ce.meta, cid),
        );
        bag.hp = dr.nextHp;
        bag.respawnAt = dr.respawnAt;
        if (Math.random() < 0.22) deps.realisticVfx.emitSparks(ce.rig.root.position, 2, 0.7);
        if (dr.justKo) deps.recordBattleKo(ce.meta, cid, '', 'DERBY RING', ce.rig.root.position, false);
      }
    }
    for (let i = 0; i < combatantEntries.length; i++) {
      const [idA, entA] = combatantEntries[i];
      if (!entA.rig.root.visible) continue;
      const dsA = deps.dynMap.get(idA);
      const bagA = deps.battleAgentMap.get(idA);
      if (!bagA || bagA.respawnAt !== null) continue;
      for (let j = i + 1; j < combatantEntries.length; j++) {
        const [idB, entB] = combatantEntries[j];
        if (!entB.rig.root.visible) continue;
        const dsB = deps.dynMap.get(idB);
        const bagB = deps.battleAgentMap.get(idB);
        if (!bagB || bagB.respawnAt !== null) continue;
        const spdA = Math.abs(dsA?.speed ?? 12);
        const spdB = Math.abs(dsB?.speed ?? 12);
        const ram = computeDerbyRamImpact(entA.rig.root.position, entB.rig.root.position, spdA, spdB);
        if (!ram.hit) continue;
        const relSpd = Math.hypot(spdA, spdB);
        const bonusToA = computeRammingDamageBonus(relSpd, HEAVY_RAM_ASSETS.has(entB.meta.assetId));
        const bonusToB = computeRammingDamageBonus(relSpd, HEAVY_RAM_ASSETS.has(entA.meta.assetId));
        const pushDist = ram.knockback * dt * 0.9;
        entA.rig.root.position.x -= ram.nx * pushDist;
        entA.rig.root.position.z -= ram.nz * pushDist;
        entB.rig.root.position.x += ram.nx * pushDist;
        entB.rig.root.position.z += ram.nz * pushDist;
        deps.realisticVfx.emitSparks(entA.rig.root.position, 6, 0.9);
        const dA = applyBattleDamage(bagA.hp, false, (ram.damageToA + bonusToA) * dt * 3, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, idA === heroId, deps.getHpScale(entA.meta, idA));
        const dB = applyBattleDamage(bagB.hp, false, (ram.damageToB + bonusToB) * dt * 3, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, idB === heroId, deps.getHpScale(entB.meta, idB));
        bagA.hp = dA.nextHp;
        bagA.respawnAt = dA.respawnAt;
        bagB.hp = dB.nextHp;
        bagB.respawnAt = dB.respawnAt;
        if (clockElapsed - state.lastRamHighlightAt > 4.5 && relSpd > 16) {
          state.lastRamHighlightAt = clockElapsed;
          cur.onHighlightEvent?.(
            'ramming',
            `Tabrakan Keras: ${entA.meta.name} vs ${entB.meta.name}`,
            'Benturan kecepatan tinggi memicu percikan api!',
            Math.max(0, clockElapsed - battleStartElapsed),
          );
        }
        if (dA.justKo) deps.recordBattleKo(entA.meta, idA, idB, entB.meta.name, entA.rig.root.position, false);
        if (dB.justKo) deps.recordBattleKo(entB.meta, idB, idA, entA.meta.name, entB.rig.root.position, false);
      }
    }
  } else {
    deps.derbyRingMesh.visible = false;
    deps.derbyWallMesh.visible = false;
  }

  // Melee Duel: Sword/hammer PARRY clash with golden sparks, thin slow-mo & dash knockback
  if (clockElapsed - state.lastMeleeParryAt >= 1.8) {
    outerParry: for (let i = 0; i < combatantEntries.length; i++) {
      const [idA, entA] = combatantEntries[i];
      if (!entA.rig.root.visible || !canTriggerMeleeParry(entA.meta.assetId)) continue;
      const swingA = Boolean(deps.ninjaSlashMap.get(idA) || deps.ninjaLeapMap.get(idA));
      if (!swingA) continue;
      for (let j = i + 1; j < combatantEntries.length; j++) {
        const [idB, entB] = combatantEntries[j];
        if (!entB.rig.root.visible || !canTriggerMeleeParry(entB.meta.assetId)) continue;
        const swingB = entB.meta.assetId !== 'ninja_unit' || Boolean(deps.ninjaSlashMap.get(idB) || deps.ninjaLeapMap.get(idB));
        const parry = checkMeleeParryClash({
          posA: entA.rig.root.position, posB: entB.rig.root.position,
          isSwingingA: swingA, isSwingingB: swingB,
          nowSec: clockElapsed, lastParryAtSec: state.lastMeleeParryAt,
        });
        if (!parry.triggered) continue;
        state.lastMeleeParryAt = clockElapsed;
        const midVec = new THREE.Vector3(parry.midpoint.x, Math.max(entA.rig.root.position.y, entB.rig.root.position.y) + 1.6, parry.midpoint.z);
        deps.realisticVfx.emitSparks(midVec, 24, 1.55);
        deps.weaponFx.spawnWave(new THREE.Vector3(midVec.x, midVec.y - 0.8, midVec.z), 7.5, 0.36, '#fde047');
        state.slowMoState = triggerSlowMo(midVec, parry.slowMoDurationSec);
        state.cameraShake = Math.max(state.cameraShake, 0.32);
        cur.audioEngine.playExplosion(0.28, { priority: true, distanceScale: 0.9 });
        const dx = entB.rig.root.position.x - entA.rig.root.position.x;
        const dz = entB.rig.root.position.z - entA.rig.root.position.z;
        const len = Math.hypot(dx, dz) || 1;
        entA.rig.root.position.x -= (dx / len) * parry.knockbackDist;
        entA.rig.root.position.z -= (dz / len) * parry.knockbackDist;
        entB.rig.root.position.x += (dx / len) * parry.knockbackDist;
        entB.rig.root.position.z += (dz / len) * parry.knockbackDist;
        cur.onHighlightEvent?.(
          'parry',
          `PARRY CLASH! ${entA.meta.name} vs ${entB.meta.name}`,
          'Benturan senjata memicu percikan emas & slow-mo!',
          Math.max(0, clockElapsed - battleStartElapsed),
        );
        break outerParry;
      }
    }
  }
}
