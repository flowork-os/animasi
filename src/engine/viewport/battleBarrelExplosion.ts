import type * as THREE from 'three';
import {
  BATTLE_BARREL_BLAST_RADIUS,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
  findChainExplosionTargets,
  isBattleCombatant,
  type BattleAgentState,
} from '../../sim/battle.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BarrelExplosionDeps {
  rigMap: Map<string, SceneRigEntry>;
  battleAgentMap: Map<string, BattleAgentState>;
  detonatedBarrelIds: Set<string>;
  brokenSet: Set<string>;
  camera: THREE.PerspectiveCamera;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  getHpScale: (meta: SceneObject, id: string) => number | undefined;
  recordBattleKo: (meta: SceneObject, id: string, killerId: string, weaponLabel: string, pos: THREE.Vector3, silent: boolean) => void;
  emitHitMarker: (kind: 'hit' | 'kill') => void;
  damageArenaCover: (coverId: string, amount: number, shooterId: string) => void;
  applyVehicleFireDamage: (vid: string, deltaDmg: number) => void;
}

export function detonateBattleExplosiveBarrel(
  deps: BarrelExplosionDeps,
  state: { cameraShake: number },
  cur: SimulatorViewportProps,
  heroId: string | null,
  barrelId: string,
  shooterId: string,
  clockElapsed: number,
  depth = 0,
): void {
  if (depth > 4 || deps.detonatedBarrelIds.has(barrelId)) return;
  const bEntry = deps.rigMap.get(barrelId);
  if (!bEntry || !bEntry.meta.isExplosiveBarrel) return;
  deps.detonatedBarrelIds.add(barrelId);
  deps.brokenSet.add(barrelId);
  bEntry.rig.root.visible = false;
  bEntry.shadowDisc.visible = false;

  const originPt = bEntry.rig.root.position.clone();
  deps.realisticVfx.emitExplosionPlume(originPt);
  deps.realisticVfx.emitFlame(originPt, 2.1, 1.3);
  deps.realisticVfx.emitSparks(originPt, 26, 1.8);
  deps.realisticVfx.emitSmoke(originPt, '#3f3f46', 10, 2.2, 0.9);
  deps.weaponFx.spawnWave(originPt, BATTLE_BARREL_BLAST_RADIUS * 1.15, 0.65, '#f97316');
  const camD = deps.camera.position.distanceTo(originPt);
  state.cameraShake = Math.max(state.cameraShake, Math.max(0.18, 0.72 * Math.max(0.2, 1 - camD / 85)));
  const barrelGain = computeSpatialGain(deps.camera.position, originPt, 'explosion');
  if (barrelGain > 0.02) {
    cur.audioEngine.playExplosion(0.85, {
      priority: shooterId === heroId,
      distanceScale: barrelGain,
    });
  }

  const nearList: Array<{ id: string; x: number; y: number; z: number }> = [];
  deps.rigMap.forEach((o, oid) => {
    if (oid === barrelId || !o.rig.root.visible) return;
    nearList.push({ id: oid, x: o.rig.root.position.x, y: o.rig.root.position.y, z: o.rig.root.position.z });
  });
  const hits = findChainExplosionTargets(originPt, nearList, BATTLE_BARREL_BLAST_RADIUS, barrelId);
  for (const h of hits) {
    const target = deps.rigMap.get(h.id);
    if (!target) continue;
    if (target.meta.isExplosiveBarrel && !deps.detonatedBarrelIds.has(h.id)) {
      detonateBattleExplosiveBarrel(deps, state, cur, heroId, h.id, shooterId, clockElapsed, depth + 1);
    } else if (isBattleCombatant(target.meta)) {
      const bag = deps.battleAgentMap.get(h.id);
      if (bag && bag.respawnAt === null) {
        const dmgRes = applyBattleDamage(
          bag.hp, false, shooterId === heroId ? 1.4 * BATTLE_HERO_DAMAGE_MULT : 1.1,
          clockElapsed, h.id === heroId ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
          h.id === heroId, deps.getHpScale(target.meta, h.id),
        );
        bag.hp = dmgRes.nextHp;
        bag.respawnAt = dmgRes.respawnAt;
        if (dmgRes.justKo) {
          deps.realisticVfx.emitExplosionPlume(target.rig.root.position);
          deps.recordBattleKo(target.meta, h.id, shooterId, 'TONG PELEDAK', target.rig.root.position, false);
        } else if (shooterId === heroId && h.id !== heroId) {
          deps.emitHitMarker('hit');
        }
      }
    } else if (target.meta.isArenaCover) {
      deps.damageArenaCover(h.id, 75, shooterId);
    } else if (target.meta.interaction === 'vehicle' || target.meta.interaction === 'aircraft') {
      deps.applyVehicleFireDamage(h.id, shooterId === heroId ? 2.5 : 0.75);
    }
  }
}
