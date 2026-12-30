import * as THREE from 'three';
import {
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
  computeAirstrikeTargets,
  isBattleCombatant,
  type BattleAgentState,
  type BattleSettings,
} from '../../sim/battle.ts';
import { isHeavyStructure, isSolidObstacle, isTreeAsset } from '../../sim/pluggable.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { AirstrikeSlot } from './battleArenaProps.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleAirstrikeState {
  battleNextAirstrikeAt: number;
  cameraShake: number;
  scorchIdx: number;
}

export interface BattleAirstrikeDeps {
  airstrikes: AirstrikeSlot[];
  rigMap: Map<string, SceneRigEntry>;
  battleAgentMap: Map<string, BattleAgentState>;
  detonatedBarrelIds: Set<string>;
  scorchPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[];
  camera: THREE.PerspectiveCamera;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  applyTerrainCraterAt: (x: number, z: number, radius: number, depth: number) => void;
  blastWorldProps: (origin: THREE.Vector3, radius: number, force: number) => void;
  detonateExplosiveBarrel: (barrelId: string, shooterId: string, depth: number) => void;
  getHpScale: (meta: SceneObject, id: string) => number | undefined;
  recordBattleKo: (meta: SceneObject, id: string, killerId: string, weaponLabel: string, pos: THREE.Vector3, silent: boolean) => void;
  triggerTreeTopple: (id: string, dx: number, dz: number, force: number) => void;
  triggerSmashLaunch: (id: string, dx: number, dz: number, force: number, isHeavy: boolean, speakEdu: boolean) => void;
}

export function stepBattleAirstrikes(
  deps: BattleAirstrikeDeps,
  state: BattleAirstrikeState,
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
  if (battleCfg.airstrikeMode === false || !battleHeroEntry) {
    deps.airstrikes.forEach((s) => {
      s.active = false;
      s.ring.visible = false;
      s.meteor.visible = false;
    });
    return;
  }

  if (clockElapsed >= state.battleNextAirstrikeAt && deps.airstrikes.every((s) => !s.active)) {
    const enemyPts: Array<{ x: number; y: number; z: number }> = [];
    for (const [cid, ce] of combatantEntries) {
      if (cid !== heroId && ce.rig.root.visible) {
        enemyPts.push({ x: ce.rig.root.position.x, y: ce.rig.root.position.y, z: ce.rig.root.position.z });
      }
    }
    const targets = computeAirstrikeTargets(enemyPts, battleHeroEntry.rig.root.position, arenaLimit, 3, clockElapsed * 2.3);
    targets.forEach((t, i) => {
      const slot = deps.airstrikes[i];
      if (!slot) return;
      const gy = deps.sampleWorldGround(cur.terrain, objs, t.x, t.z);
      slot.active = true;
      slot.x = t.x;
      slot.z = t.z;
      slot.groundY = gy;
      slot.radius = t.radius;
      slot.startAt = clockElapsed + i * 0.25;
      slot.impactAt = slot.startAt + 1.55;
      slot.ring.position.set(t.x, gy + 0.16, t.z);
      slot.ring.scale.setScalar(t.radius);
      slot.ring.visible = true;
      slot.meteor.visible = false;
    });
    state.battleNextAirstrikeAt = clockElapsed + 9.5 + Math.random() * 4;
  }

  for (const s of deps.airstrikes) {
    if (!s.active) continue;
    const progress = (clockElapsed - s.startAt) / Math.max(0.1, s.impactAt - s.startAt);
    if (progress < 0) continue;
    s.ring.scale.setScalar(s.radius * Math.max(0.28, 1 - progress * 0.72));
    s.ringMat.opacity = 0.45 + Math.sin(clockElapsed * 22) * 0.35;
    if (progress > 0.35 && progress < 1) {
      const mY = s.groundY + (1 - (progress - 0.35) / 0.65) * 62;
      s.meteor.position.set(s.x, mY, s.z);
      s.meteor.rotation.x += dt * 9;
      s.meteor.rotation.z += dt * 7;
      s.meteor.visible = true;
      if (Math.random() < 0.7) {
        deps.realisticVfx.emitFlame(s.meteor.position, 1.3, 0.9);
        deps.realisticVfx.emitSmoke(s.meteor.position, '#475569', 1, 1.1, 0.5);
      }
    }
    if (clockElapsed >= s.impactAt) {
      s.active = false;
      s.ring.visible = false;
      s.meteor.visible = false;
      const imp = new THREE.Vector3(s.x, s.groundY + 0.3, s.z);
      deps.realisticVfx.emitExplosionPlume(imp);
      deps.realisticVfx.emitFlame(imp, 2.4, 1.4);
      deps.realisticVfx.emitSparks(imp, 28, 1.9);
      deps.weaponFx.spawnWave(imp, s.radius * 2.1, 0.68, '#ef4444');
      state.cameraShake = Math.max(state.cameraShake, 0.45);
      const airstrikeGain = computeSpatialGain(deps.camera.position, imp, 'explosion');
      if (airstrikeGain > 0.02) cur.audioEngine.playExplosion(0.75, { priority: false, distanceScale: airstrikeGain });
      const mSc = deps.scorchPool[state.scorchIdx++ % deps.scorchPool.length];
      mSc.mesh.position.set(s.x, s.groundY + 0.06, s.z);
      mSc.mesh.scale.setScalar(1.4);
      mSc.mesh.visible = true;
      mSc.mat.opacity = 0.78;
      mSc.life = 18;
      deps.applyTerrainCraterAt(s.x, s.z, Math.max(5.5, s.radius * 0.9), 0.75);
      deps.blastWorldProps(imp, s.radius + 2.5, 22);
      deps.rigMap.forEach((o, oid) => {
        if (!o.rig.root.visible) return;
        if (o.rig.root.position.distanceTo(imp) > s.radius + 2.5) return;
        if (o.meta.isExplosiveBarrel && !deps.detonatedBarrelIds.has(oid)) {
          deps.detonateExplosiveBarrel(oid, heroId ?? '', 0);
        } else if (isBattleCombatant(o.meta) && oid !== heroId) {
          const bag = deps.battleAgentMap.get(oid);
          if (bag && bag.respawnAt === null) {
            const dr = applyBattleDamage(bag.hp, false, 1.6, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, false, deps.getHpScale(o.meta, oid));
            bag.hp = dr.nextHp;
            bag.respawnAt = dr.respawnAt;
            if (dr.justKo) deps.recordBattleKo(o.meta, oid, heroId ?? '', 'METEOR', o.rig.root.position, false);
          }
        } else if (isTreeAsset(o.meta.assetId)) {
          deps.triggerTreeTopple(oid, o.rig.root.position.x - s.x, o.rig.root.position.z - s.z, 22);
        } else if (o.meta.interaction === 'destructible' || isSolidObstacle(o.meta)) {
          deps.triggerSmashLaunch(oid, o.rig.root.position.x - s.x, o.rig.root.position.z - s.z, 22, isHeavyStructure(o.meta.assetId), false);
        }
      });
    }
  }
}
