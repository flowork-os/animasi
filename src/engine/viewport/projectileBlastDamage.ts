import * as THREE from 'three';
import {
  BATTLE_BARREL_BLAST_RADIUS,
  BATTLE_BOSS_MAX_HP_SCALE,
  BATTLE_GANK_MAX_HP_SCALE,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_MONSTER_MAX_HP_SCALE,
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
  findChainExplosionTargets,
  isBattleCombatant,
  isGankMotorAsset,
  isMonsterAsset,
  type BattleAgentState,
  type BattleSettings,
} from '../../sim/battle.ts';
import {
  applyCoverDamage,
  createCoverState,
  getCoverColorForStage,
  registerHeroKillEvolution,
  type DestructibleCoverState,
  type HeroEvolutionState,
} from '../../sim/battleV4.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import { isHeavyStructure, isSolidObstacle, isTreeAsset } from '../../sim/pluggable.ts';
import { triggerSlowMo, type SlowMoState } from '../../sim/realism.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import { shouldTriggerEduTts, type VehicleFireState } from '../../sim/traffic.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { WeaponSpec } from '../../sim/weapons.ts';
import { updateRigColor } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ProjectileBlastState {
  battleLastKoAt: number;
  battleLastHitMarkerAt: number;
  slowMoState: SlowMoState;
  cameraShake: number;
  heroEvo: HeroEvolutionState;
}

export interface ProjectileBlastDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  battleAgentMap: Map<string, BattleAgentState>;
  battleStats: { heroKos: number; monsterKos: number; gankKos: number; carKos: number; deaths: number; lastEvent: string | null };
  detonatedBarrelIds: Set<string>;
  brokenSet: Set<string>;
  coverStateMap: Map<string, DestructibleCoverState>;
  fireStateMap: Map<string, VehicleFireState>;
  ballVelMap: Map<string, { vx: number; vy: number; vz: number; yOff: number }>;
  knockbackMap: Map<string, { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; recoverAt: number; cooldownUntil: number }>;
  camera: THREE.PerspectiveCamera;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  sampleWorldGround?: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  spawnBurst: (origin: THREE.Vector3, colorHex: string, count: number) => void;
  applyVehicleFireDamage: (id: string, amt: number) => void;
  triggerTreeTopple: (id: string, dx: number, dz: number, force: number) => void;
  triggerSmashLaunch: (id: string, dx: number, dz: number, force: number, isHeavy: boolean, speakEdu: boolean) => void;
}

export function applyProjectileBlastDamage(
  deps: ProjectileBlastDeps,
  state: ProjectileBlastState,
  cur: SimulatorViewportProps,
  ownerId: string,
  spec: WeaponSpec,
  impactPos: THREE.Vector3,
  primaryVehicleId: string | null,
  battleHeroId: string | null,
  battleActiveNow: boolean,
  battleCfg: BattleSettings | undefined,
  clockElapsed: number,
  objs: SceneObject[] = [],
): void {
  deps.rigMap.forEach((o, oid) => {
    if (oid === ownerId) return;
    const d = o.rig.root.position.distanceTo(impactPos);
    if (d > spec.blastRadius) return;

    const isHeroBlast = ownerId === primaryVehicleId || (battleHeroId !== null && ownerId === battleHeroId);
    const blastDmgMult = isHeroBlast ? BATTLE_HERO_DAMAGE_MULT : 1;

    if (isBattleCombatant(o.meta) && battleActiveNow) {
      const bag = deps.battleAgentMap.get(oid);
      if (bag && bag.respawnAt === null && spec.damage > 0) {
        const falloff = Math.max(0.45, 1 - d / Math.max(1, spec.blastRadius));
        const hpScale = o.meta.isBoss ? BATTLE_BOSS_MAX_HP_SCALE
          : isMonsterAsset(o.meta) ? BATTLE_MONSTER_MAX_HP_SCALE
          : isGankMotorAsset(o.meta) ? BATTLE_GANK_MAX_HP_SCALE : undefined;
        const dmgRes = applyBattleDamage(
          bag.hp, false, spec.damage * falloff * 0.65 * blastDmgMult, clockElapsed,
          o.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
          Boolean(o.meta.isMainVehicle), hpScale,
        );
        bag.hp = dmgRes.nextHp;
        bag.respawnAt = dmgRes.respawnAt;
        if (dmgRes.justKo) {
          deps.realisticVfx.emitExplosionPlume(o.rig.root.position);
          const koGain = computeSpatialGain(deps.camera.position, o.rig.root.position, 'explosion');
          if (isHeroBlast) {
            state.battleLastKoAt = clockElapsed;
            cur.onHeroHitMarker?.('kill');
            if ((o.meta.isBoss || isMonsterAsset(o.meta) || isGankMotorAsset(o.meta)) && battleCfg?.killCamSlowMo !== false) {
              state.slowMoState = triggerSlowMo(o.rig.root.position, o.meta.isBoss ? 0.72 : 0.5);
              state.cameraShake = Math.max(state.cameraShake, o.meta.isBoss ? 0.52 : 0.32);
            }
          }
          if (koGain > 0.02) {
            cur.audioEngine.playExplosion(isHeroBlast ? 0.6 : 0.5, { priority: isHeroBlast, distanceScale: koGain });
          }
          if (o.meta.isMainVehicle) { deps.battleStats.deaths += 1; deps.battleStats.lastEvent = 'KAMU KO!'; }
          else if (isMonsterAsset(o.meta)) { deps.battleStats.monsterKos += 1; deps.battleStats.lastEvent = `KO ${o.meta.name}!`; }
          else if (isGankMotorAsset(o.meta)) { deps.battleStats.gankKos += 1; deps.battleStats.lastEvent = `KO ${o.meta.name}!`; }
          else if (isHeroBlast) { deps.battleStats.heroKos += 1; deps.battleStats.lastEvent = `KO ${o.meta.name}!`; }
        } else if (isHeroBlast && !o.meta.isMainVehicle && clockElapsed - state.battleLastHitMarkerAt >= 0.09) {
          state.battleLastHitMarkerAt = clockElapsed;
          cur.onHeroHitMarker?.('hit');
        }
      }
    } else if (o.meta.isExplosiveBarrel && !deps.detonatedBarrelIds.has(oid)) {
      const barrelOrigin = o.rig.root.position.clone();
      deps.detonatedBarrelIds.add(oid);
      deps.brokenSet.add(oid);
      o.rig.root.visible = false;
      o.shadowDisc.visible = false;
      deps.realisticVfx.emitExplosionPlume(barrelOrigin);
      deps.realisticVfx.emitFlame(barrelOrigin, 2.0, 1.25);
      deps.realisticVfx.emitSparks(barrelOrigin, 24, 1.75);
      deps.weaponFx.spawnWave(barrelOrigin, BATTLE_BARREL_BLAST_RADIUS * 1.15, 0.65, '#f97316');
      state.cameraShake = Math.max(state.cameraShake, 0.55);
      const barrelGain = computeSpatialGain(deps.camera.position, barrelOrigin, 'explosion');
      if (barrelGain > 0.02) cur.audioEngine.playExplosion(0.85, { priority: isHeroBlast, distanceScale: barrelGain });
      const nearTargets: Array<{ id: string; x: number; y: number; z: number }> = [];
      deps.rigMap.forEach((no, nid) => {
        if (nid === oid || !no.rig.root.visible) return;
        nearTargets.push({ id: nid, x: no.rig.root.position.x, y: no.rig.root.position.y, z: no.rig.root.position.z });
      });
      for (const h of findChainExplosionTargets(barrelOrigin, nearTargets, BATTLE_BARREL_BLAST_RADIUS, oid)) {
        const nt = deps.rigMap.get(h.id);
        if (!nt) continue;
        if (nt.meta.isExplosiveBarrel && !deps.detonatedBarrelIds.has(h.id)) {
          deps.detonatedBarrelIds.add(h.id);
          deps.brokenSet.add(h.id);
          nt.rig.root.visible = false;
          nt.shadowDisc.visible = false;
          deps.realisticVfx.emitExplosionPlume(nt.rig.root.position);
          deps.weaponFx.spawnWave(nt.rig.root.position, BATTLE_BARREL_BLAST_RADIUS, 0.55, '#fb923c');
        } else if (isBattleCombatant(nt.meta)) {
          const nbag = deps.battleAgentMap.get(h.id);
          if (nbag && nbag.respawnAt === null) {
            const nRes = applyBattleDamage(
              nbag.hp,
              false,
              isHeroBlast ? 1.2 * BATTLE_HERO_DAMAGE_MULT : 0.9,
              clockElapsed,
              nt.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC,
              Boolean(nt.meta.isMainVehicle),
              nt.meta.isBoss ? BATTLE_BOSS_MAX_HP_SCALE : isMonsterAsset(nt.meta) ? BATTLE_MONSTER_MAX_HP_SCALE : isGankMotorAsset(nt.meta) ? BATTLE_GANK_MAX_HP_SCALE : 1,
            );
            nbag.hp = nRes.nextHp;
            nbag.respawnAt = nRes.respawnAt;
            if (nRes.justKo) {
              deps.realisticVfx.emitExplosionPlume(nt.rig.root.position);
              if (isHeroBlast && !nt.meta.isMainVehicle) {
                state.battleLastKoAt = clockElapsed;
                cur.onHeroHitMarker?.('kill');
              }
              if (isMonsterAsset(nt.meta)) deps.battleStats.monsterKos += 1;
              else if (isGankMotorAsset(nt.meta)) deps.battleStats.gankKos += 1;
              else if (!nt.meta.isMainVehicle) deps.battleStats.heroKos += 1;
            }
          }
        } else if (nt.meta.interaction === 'vehicle' || nt.meta.interaction === 'aircraft') {
          deps.applyVehicleFireDamage(h.id, 1.8);
        }
      }
    } else if (o.meta.isArenaCover && battleActiveNow && battleCfg?.destructibleCover !== false) {
      const cRes = applyCoverDamage(deps.coverStateMap.get(oid) ?? createCoverState(100), Math.max(16, spec.damage * 48));
      deps.coverStateMap.set(oid, cRes.next);
      if (cRes.stageChanged) updateRigColor(o.rig, getCoverColorForStage(cRes.next.stage));
      deps.realisticVfx.emitSparks(o.rig.root.position, cRes.justDestroyed ? 22 : 7, cRes.justDestroyed ? 1.5 : 0.85);
      if (cRes.justDestroyed) {
        deps.brokenSet.add(oid);
        o.rig.root.visible = false;
        o.shadowDisc.visible = false;
        deps.realisticVfx.emitExplosionPlume(o.rig.root.position);
        deps.weaponFx.spawnWave(o.rig.root.position, 7.5, 0.45, '#f59e0b');
        const coverGain = computeSpatialGain(deps.camera.position, o.rig.root.position, 'explosion');
        if (coverGain > 0.02) cur.audioEngine.playExplosion(0.55, { priority: false, distanceScale: coverGain });
        if (isHeroBlast && battleCfg?.comboEvolution !== false) {
          state.heroEvo = registerHeroKillEvolution(state.heroEvo, 'cover').next;
        }
      }
    } else if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
      const prevStage = deps.fireStateMap.get(oid)?.stage;
      deps.applyVehicleFireDamage(oid, Math.max(0.08, spec.damage * blastDmgMult));
      if (battleActiveNow && prevStage !== 'exploded' && deps.fireStateMap.get(oid)?.stage === 'exploded') {
        deps.battleStats.carKos += 1;
        deps.battleStats.lastEvent = `HANCURKAN ${o.meta.name}!`;
      }
      const od = deps.dynMap.get(oid);
      if (od) {
        const dx = o.rig.root.position.x - impactPos.x;
        const dz = o.rig.root.position.z - impactPos.z;
        const len = Math.hypot(dx, dz) || 1;
        od.position.x += (dx / len) * Math.min(3.5, spec.knockback * 0.14);
        od.position.z += (dz / len) * Math.min(3.5, spec.knockback * 0.14);
        od.speed *= -0.35;
        const rawGy = deps.sampleWorldGround ? deps.sampleWorldGround(cur.terrain, objs, od.position.x, od.position.z) : od.position.y;
        const isFlying = o.meta.interaction === 'aircraft' && !o.meta.isParked;
        od.position.y = isFlying ? Math.max(od.position.y, rawGy) : Math.max(o.rig.root.position.y, rawGy);
        o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
        o.shadowDisc.position.set(od.position.x, rawGy + 0.04, od.position.z);
      }
      if (o.meta.isMainVehicle) state.cameraShake = Math.max(state.cameraShake, 0.35);
    } else if (isTreeAsset(o.meta.assetId)) {
      deps.triggerTreeTopple(oid, o.rig.root.position.x - impactPos.x, o.rig.root.position.z - impactPos.z, Math.max(14, spec.knockback));
    } else if (o.meta.interaction === 'dynamic') {
      const dx = o.rig.root.position.x - impactPos.x;
      const dz = o.rig.root.position.z - impactPos.z;
      const len = Math.hypot(dx, dz) || 1;
      const imp = Math.max(14, spec.knockback * 1.3);
      deps.ballVelMap.set(oid, { vx: (dx / len) * imp, vy: 8.5, vz: (dz / len) * imp, yOff: deps.ballVelMap.get(oid)?.yOff ?? 0 });
      deps.spawnBurst(o.rig.root.position, o.meta.color, 8);
      cur.audioEngine.playBoing();
    } else if (o.meta.interaction === 'character' || o.meta.interaction === 'animal') {
      const dx = o.rig.root.position.x - impactPos.x;
      const dz = o.rig.root.position.z - impactPos.z;
      const len = Math.hypot(dx, dz) || 1;
      const kick = Math.max(12, spec.knockback);
      deps.knockbackMap.set(oid, { vx: (dx / len) * kick, vy: 10.2, vz: (dz / len) * kick, yOff: 0, spinX: (Math.random() > 0.5 ? 1 : -1) * 7.8, spinZ: (Math.random() - 0.5) * 6.2, recoverAt: clockElapsed + 2.2, cooldownUntil: clockElapsed + 2.9 });
      deps.spawnBurst(o.rig.root.position, '#fef08a', 10);
    } else if (o.meta.interaction === 'destructible' || o.meta.interaction === 'trailer' || o.meta.assetId === 'domino_block' || o.meta.assetId === 'hot_air_balloon' || isSolidObstacle(o.meta)) {
      deps.triggerSmashLaunch(oid, o.rig.root.position.x - impactPos.x, o.rig.root.position.z - impactPos.z, Math.max(12, spec.knockback), isHeavyStructure(o.meta.assetId), shouldTriggerEduTts(ownerId, primaryVehicleId));
    }
  });
}
