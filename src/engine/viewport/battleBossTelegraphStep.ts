import * as THREE from 'three';
import {
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
  isBattleCombatant,
  isMonsterAsset,
  shouldBossSummonMinions,
  type BattleAgentState,
  type BattleSettings,
} from '../../sim/battle.ts';
import {
  createBossTelegraphAttack,
  isPointInTelegraph,
  stepBossTelegraph,
  type BossTelegraphAttack,
} from '../../sim/battleV4.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BossTelegraphState {
  activeBossTelegraph: BossTelegraphAttack | null;
  battleLastTelegraphAt: number;
  cameraShake: number;
}

export interface BossTelegraphDeps {
  rigMap: Map<string, SceneRigEntry>;
  battleAgentMap: Map<string, BattleAgentState>;
  bossSummonedIds: Set<string>;
  detonatedBarrelIds: Set<string>;
  camera?: THREE.PerspectiveCamera;
  teleRingMesh: THREE.Mesh;
  teleRingMat: THREE.MeshBasicMaterial;
  teleFillMesh: THREE.Mesh;
  teleFillMat: THREE.MeshBasicMaterial;
  teleLaneMesh: THREE.Mesh;
  teleLaneMat: THREE.MeshBasicMaterial;
  weaponFx: WeaponVisualSystem;
  realisticVfx: RealisticVfxSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  damageArenaCover: (oid: string, dmg: number, attackerId: string) => void;
  detonateExplosiveBarrel: (barrelId: string, shooterId: string, depth: number) => void;
  getHpScale: (meta: SceneObject, id: string) => number | undefined;
  recordBattleKo: (meta: SceneObject, id: string, killerId: string, weaponLabel: string, pos: THREE.Vector3, silent: boolean) => void;
}

export function stepBossTelegraphs(
  deps: BossTelegraphDeps,
  state: BossTelegraphState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleCfg: BattleSettings,
  combatantEntries: Array<[string, SceneRigEntry]>,
  battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  heroId: string | null,
  battleStartElapsed: number,
  clockElapsed: number,
): void {
  const bossCandidate = combatantEntries.find(
    ([cid, ce]) => cid !== heroId && ce.rig.root.visible && (ce.meta.isBoss || isMonsterAsset(ce.meta)),
  );
  if (battleCfg.bossTelegraphs !== false && bossCandidate && battleHeroEntry) {
    const [bossId, bossEnt] = bossCandidate;
    const bossAgent = deps.battleAgentMap.get(bossId);
    if (
      bossAgent &&
      shouldBossSummonMinions(
        bossAgent.hp,
        deps.bossSummonedIds.has(bossId),
        Boolean(bossEnt.meta.isBoss || isMonsterAsset(bossEnt.meta)),
      )
    ) {
      deps.bossSummonedIds.add(bossId);
      const bp = bossEnt.rig.root.position;
      deps.weaponFx.spawnWave(new THREE.Vector3(bp.x, bp.y + 0.35, bp.z), 22, 0.85, '#dc2626');
      deps.realisticVfx.emitExplosionPlume(new THREE.Vector3(bp.x, bp.y + 1.4, bp.z));
      deps.realisticVfx.emitSparks(new THREE.Vector3(bp.x, bp.y + 2.2, bp.z), 28, 1.8);
      const rageGain = deps.camera ? computeSpatialGain(deps.camera.position, bp, 'vocal') : 1;
      if (rageGain > 0.02) cur.audioEngine.playVocalReaction('rage', { priority: true, distanceScale: rageGain });
      state.cameraShake = Math.max(state.cameraShake, 0.45);
      cur.onBossSummonMinions?.({ x: bp.x, y: bp.y, z: bp.z });
      cur.onHighlightEvent?.(
        'boss_summon',
        'BOSS SUMMON: Pasukan Mini!',
        `${bossEnt.meta.name} mengamuk di bawah 50% HP dan memanggil bantuan!`,
        Math.max(0, clockElapsed - battleStartElapsed),
      );
    }
    if (!state.activeBossTelegraph && clockElapsed - state.battleLastTelegraphAt >= 6.8) {
      state.activeBossTelegraph = createBossTelegraphAttack(
        bossEnt.rig.root.position,
        battleHeroEntry.rig.root.position,
        clockElapsed,
        clockElapsed * 1.9 + bossId.length,
      );
      state.battleLastTelegraphAt = clockElapsed;
      const rageGain = deps.camera ? computeSpatialGain(deps.camera.position, bossEnt.rig.root.position, 'vocal') : 0.94;
      if (rageGain > 0.02) cur.audioEngine.playVocalReaction('rage', { priority: true, distanceScale: 0.94 * rageGain });
    }
    if (state.activeBossTelegraph) {
      const tRes = stepBossTelegraph(state.activeBossTelegraph, clockElapsed);
      const atk = state.activeBossTelegraph;
      const groundYAtk = deps.sampleWorldGround(cur.terrain, objs, atk.x, atk.z) + 0.25;
      const flash = 0.55 + Math.sin(clockElapsed * (12 + tRes.progress * 18)) * 0.35;
      if (atk.kind === 'ground_slam') {
        deps.teleLaneMesh.visible = false;
        deps.teleRingMesh.visible = true;
        deps.teleRingMesh.position.set(atk.x, groundYAtk, atk.z);
        deps.teleRingMesh.scale.setScalar(atk.radius);
        deps.teleRingMat.opacity = flash;
        deps.teleFillMesh.visible = true;
        deps.teleFillMesh.position.set(atk.x, groundYAtk - 0.03, atk.z);
        deps.teleFillMesh.scale.setScalar(Math.max(1, atk.radius * tRes.progress));
        deps.teleFillMat.opacity = 0.18 + tRes.progress * 0.42;
      } else {
        deps.teleRingMesh.visible = false;
        deps.teleFillMesh.visible = false;
        deps.teleLaneMesh.visible = true;
        const cx = atk.x + atk.dirX * atk.length * 0.5;
        const cz = atk.z + atk.dirZ * atk.length * 0.5;
        deps.teleLaneMesh.position.set(cx, groundYAtk, cz);
        deps.teleLaneMesh.rotation.y = Math.atan2(atk.dirX, atk.dirZ);
        deps.teleLaneMesh.scale.set(atk.width, 1, atk.length);
        deps.teleLaneMat.opacity = 0.2 + tRes.progress * flash * 0.6;
      }
      if (tRes.phase === 'detonate') {
        atk.detonated = true;
        deps.teleRingMesh.visible = false;
        deps.teleFillMesh.visible = false;
        deps.teleLaneMesh.visible = false;
        const impPt = new THREE.Vector3(
          atk.kind === 'ground_slam' ? atk.x : atk.x + atk.dirX * atk.length * 0.45,
          groundYAtk + 0.5,
          atk.kind === 'ground_slam' ? atk.z : atk.z + atk.dirZ * atk.length * 0.45,
        );
        deps.realisticVfx.emitExplosionPlume(impPt);
        deps.realisticVfx.emitSparks(impPt, 30, 1.9);
        deps.weaponFx.spawnWave(impPt, atk.kind === 'ground_slam' ? atk.radius * 1.4 : 16, 0.72, '#f43f5e');
        state.cameraShake = Math.max(state.cameraShake, 0.52);
        const slamGain = deps.camera ? computeSpatialGain(deps.camera.position, impPt, 'explosion') : 0.9;
        if (slamGain > 0.02) cur.audioEngine.playExplosion(0.8, { priority: true, distanceScale: slamGain });
        deps.rigMap.forEach((o, oid) => {
          if (!o.rig.root.visible || oid === bossId || !isPointInTelegraph(o.rig.root.position, atk)) return;
          if (o.meta.isArenaCover) {
            deps.damageArenaCover(oid, 65, bossId);
          } else if (o.meta.isExplosiveBarrel && !deps.detonatedBarrelIds.has(oid)) {
            deps.detonateExplosiveBarrel(oid, bossId, 0);
          } else if (isBattleCombatant(o.meta)) {
            const bag = deps.battleAgentMap.get(oid);
            if (bag && bag.respawnAt === null) {
              const dr = applyBattleDamage(
                bag.hp, false, atk.damage, clockElapsed,
                oid === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
                oid === heroId, deps.getHpScale(o.meta, oid),
              );
              bag.hp = dr.nextHp;
              bag.respawnAt = dr.respawnAt;
              if (dr.justKo) deps.recordBattleKo(o.meta, oid, bossId, bossEnt.meta.name, o.rig.root.position, false);
            }
          }
        });
        state.activeBossTelegraph = null;
      }
    }
  } else {
    state.activeBossTelegraph = null;
    deps.teleRingMesh.visible = false;
    deps.teleFillMesh.visible = false;
    deps.teleLaneMesh.visible = false;
  }
}
