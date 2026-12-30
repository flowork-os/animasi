import * as THREE from 'three';
import type { BattleSettings } from '../../sim/battle.ts';
import { isWeaponHittable } from '../../sim/pluggable.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { getWeaponFireProfile } from '../../sim/weaponVisuals.ts';
import { stepProjectileMotion } from '../../sim/weapons.ts';
import {
  NEON_PLANK_COLLIDER,
  testObbProjectileHit,
  type BorderTreeData,
  type WorldPropSmashState,
} from '../../sim/worldColliders.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';
import {
  applyProjectileBlastDamage,
  type ProjectileBlastDeps,
  type ProjectileBlastState,
} from './projectileBlastDamage.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ProjectileStepState extends ProjectileBlastState {
  scorchIdx: number;
}

export interface ProjectileStepDeps extends ProjectileBlastDeps {
  smashFlyMap: Map<string, unknown>;
  borderTrunks: THREE.InstancedMesh;
  getBorderTrees: () => BorderTreeData[];
  worldBillboardSmash: Map<'domain' | 'cta', WorldPropSmashState>;
  neonPlanks: { domainPlank: THREE.Object3D; ctaPlank: THREE.Object3D };
  adBillboardEntries: Map<string, AdBillboardEntry>;
  countingTowerGroup: THREE.Group;
  birthdayGroup: THREE.Group;
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>;
  scorchPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[];
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  triggerBorderTreeTopple: (bt: BorderTreeData, dx: number, dz: number, force: number) => void;
  triggerWorldBillboardSmash: (key: 'domain' | 'cta', dx: number, dz: number, force: number) => void;
  triggerAdBillboardSmash: (entry: AdBillboardEntry, dx: number, dz: number, force: number) => void;
  triggerStudioPropSmash: (key: 'counting_tower' | 'birthday_cake', dx: number, dz: number, force: number) => void;
  applyTerrainCraterAt: (x: number, z: number, radius: number, depth: number) => void;
  blastWorldProps: (origin: THREE.Vector3, radius: number, force: number) => void;
}

export function stepProjectiles(
  deps: ProjectileStepDeps,
  state: ProjectileStepState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  primaryVehicleId: string | null,
  battleHeroId: string | null,
  battleActiveNow: boolean,
  battleCfg: BattleSettings | undefined,
  dt: number,
  clockElapsed: number,
): void {
  for (const p of deps.weaponFx.projectiles) {
    if (!p.active) continue;
    p.age += dt;
    if (p.age >= p.maxAge) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    const homingTargetPos = p.homingId ? deps.rigMap.get(p.homingId)?.rig.root.position ?? null : null;
    const next = stepProjectileMotion(
      p.mesh.position,
      p.vel,
      p.spec.gravity,
      dt,
      homingTargetPos ? { x: homingTargetPos.x, y: homingTargetPos.y, z: homingTargetPos.z } : null,
      6.2,
    );
    p.mesh.position.set(next.pos.x, next.pos.y, next.pos.z);
    p.vel.set(next.vel.x, next.vel.y, next.vel.z);
    p.mesh.lookAt(next.pos.x + next.vel.x, next.pos.y + next.vel.y, next.pos.z + next.vel.z);

    const pProf = getWeaponFireProfile(p.spec.weaponId);
    if (Math.random() < pProf.trailFlameChance) {
      deps.realisticVfx.emitFlame(p.mesh.position, pProf.trailFlameIntensity, pProf.isFireball ? 0.62 : 0.3, pProf.flameColor);
    }
    if (Math.random() < pProf.trailSmokeChance) {
      deps.realisticVfx.emitSmoke(
        p.mesh.position,
        pProf.smokeColor,
        p.spec.weaponId === 'bazoka_blok' ? 2 : 1,
        pProf.isFireball ? 0.72 : 0.52,
        0.46,
      );
    }
    if (Math.random() < pProf.trailEmberChance) {
      deps.realisticVfx.emitSparks(p.mesh.position, pProf.isFireball ? 3 : 2, 0.55, pProf.emberColor);
    }

    const gy = deps.sampleWorldGround(cur.terrain, objs, next.pos.x, next.pos.z);
    let hitObjId: string | null = null;
    deps.rigMap.forEach((o, oid) => {
      if (hitObjId || oid === p.ownerId || deps.brokenSet.has(oid) || deps.smashFlyMap.has(oid)) return;
      if (!isWeaponHittable(o.meta)) return;
      const dx = o.rig.root.position.x - next.pos.x;
      const dy = o.rig.root.position.y + Math.max(1.0, o.meta.halfExtents.y * o.meta.scale) - next.pos.y;
      const dz = o.rig.root.position.z - next.pos.z;
      const rad =
        o.meta.assetId === 'street_lamp'
          ? 1.5
          : o.meta.interaction === 'destructible' || o.meta.interaction === 'dynamic'
            ? Math.max(2.2, Math.max(o.meta.halfExtents.x, o.meta.halfExtents.z) * o.meta.scale * 1.1)
            : o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft' || o.meta.interaction === 'trailer'
              ? 3.2
              : Math.max(2.6, Math.max(o.meta.halfExtents.x, o.meta.halfExtents.z) * o.meta.scale * 1.05);
      if (Math.hypot(dx, dy, dz) < rad) hitObjId = oid;
    });

    let hitWorldProp = false;
    if (!hitObjId && deps.borderTrunks.visible) {
      const borderTrees = deps.getBorderTrees();
      for (let i = 0; i < borderTrees.length; i++) {
        const bt = borderTrees[i];
        if (bt.hitAt !== null) continue;
        if (
          next.pos.y >= bt.y - 0.5 &&
          next.pos.y <= bt.y + bt.height + 0.8 &&
          Math.hypot(next.pos.x - bt.x, next.pos.z - bt.z) <= Math.max(2.1, bt.radius * 1.45)
        ) {
          hitWorldProp = true;
          deps.triggerBorderTreeTopple(bt, next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(16, p.spec.knockback));
          break;
        }
      }
    }
    if (!hitObjId && !hitWorldProp) {
      for (const key of ['domain', 'cta'] as const) {
        const plank = key === 'domain' ? deps.neonPlanks.domainPlank : deps.neonPlanks.ctaPlank;
        if (!plank.visible) continue;
        if (testObbProjectileHit(next.pos, plank.position, plank.rotation.y, NEON_PLANK_COLLIDER.halfW, NEON_PLANK_COLLIDER.halfD, NEON_PLANK_COLLIDER.boardMaxY)) {
          hitWorldProp = true;
          // Mandatory branding planks ('domain' / 'cta') are indestructible; emit subtle spark only.
          deps.realisticVfx.emitSparks(new THREE.Vector3(next.pos.x, next.pos.y, next.pos.z), 4, 0.45, '#fde047');
          break;
        }
      }
    }
    if (!hitObjId && !hitWorldProp) {
      for (const entry of deps.adBillboardEntries.values()) {
        if (entry.smash || !entry.rig.group.visible || entry.placement.placementKind === 'road_decal') continue;
        if (testObbProjectileHit(next.pos, entry.rig.group.position, entry.placement.rotationY, entry.rig.collider.halfW, entry.rig.collider.halfD, entry.rig.collider.maxY)) {
          hitWorldProp = true;
          deps.triggerAdBillboardSmash(entry, next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(16, p.spec.knockback));
          break;
        }
      }
    }
    if (!hitObjId && !hitWorldProp) {
      if (
        deps.countingTowerGroup.visible &&
        !deps.studioPropSmash.has('counting_tower') &&
        next.pos.y <= deps.countingTowerGroup.position.y + 13 &&
        Math.hypot(next.pos.x - deps.countingTowerGroup.position.x, next.pos.z - deps.countingTowerGroup.position.z) <= 2.9
      ) {
        hitWorldProp = true;
        deps.triggerStudioPropSmash('counting_tower', next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(16, p.spec.knockback));
      } else if (
        deps.birthdayGroup.visible &&
        !deps.studioPropSmash.has('birthday_cake') &&
        next.pos.y <= deps.birthdayGroup.position.y + 8 &&
        Math.hypot(next.pos.x - deps.birthdayGroup.position.x, next.pos.z - deps.birthdayGroup.position.z) <= 4.1
      ) {
        hitWorldProp = true;
        deps.triggerStudioPropSmash('birthday_cake', next.pos.x - p.mesh.position.x, next.pos.z - p.mesh.position.z, Math.max(16, p.spec.knockback));
      }
    }

    if (hitObjId || hitWorldProp || next.pos.y <= gy + 0.35) {
      const hitGroundDirectly = !hitObjId && !hitWorldProp && next.pos.y <= gy + 0.35;
      const impactPos = p.mesh.position.clone();
      p.active = false;
      p.mesh.visible = false;

      if (pProf.heavyExplosion || p.spec.effectKind === 'fire' || p.spec.blastRadius >= 5.0) {
        deps.realisticVfx.emitExplosionPlume(impactPos);
        deps.weaponFx.spawnWave(impactPos, Math.max(4.8, p.spec.blastRadius * 1.45), 0.56, pProf.waveColor);
        const blastGain = computeSpatialGain(deps.camera.position, impactPos, 'explosion');
        const isHeroProj = p.ownerId === primaryVehicleId || (battleHeroId !== null && p.ownerId === battleHeroId);
        if (blastGain > 0.02) {
          cur.audioEngine.playExplosion(isHeroProj ? 0.65 : 0.55, {
            priority: isHeroProj,
            distanceScale: blastGain,
          });
        }
        const sc = deps.scorchPool[state.scorchIdx++ % deps.scorchPool.length];
        sc.mesh.position.set(impactPos.x, gy + 0.06, impactPos.z);
        sc.mesh.scale.setScalar(hitGroundDirectly ? 1.25 : 1.0);
        sc.mesh.visible = true;
        sc.mat.opacity = 0.78;
        sc.life = 16;
        if (hitGroundDirectly || impactPos.y <= gy + 2.5) {
          deps.applyTerrainCraterAt(impactPos.x, impactPos.z, Math.max(4.5, p.spec.blastRadius * 0.85), 0.55);
        }
      } else {
        deps.realisticVfx.emitFireExplosion(impactPos, pProf.impactFlameScale, pProf.impactSparkCount, pProf.flameColor);
        deps.weaponFx.spawnWave(impactPos, Math.max(3.6, p.spec.blastRadius * 1.25), 0.4, pProf.waveColor);
        const sc = deps.scorchPool[state.scorchIdx++ % deps.scorchPool.length];
        sc.mesh.position.set(impactPos.x, gy + 0.06, impactPos.z);
        sc.mesh.scale.setScalar(0.85);
        sc.mesh.visible = true;
        sc.mat.opacity = 0.58;
        sc.life = 14;
        const crashGain = computeSpatialGain(deps.camera.position, impactPos, 'crash');
        if (crashGain > 0.02) cur.audioEngine.playCrash(0.42, crashGain);
      }
      deps.blastWorldProps(impactPos, p.spec.blastRadius, Math.max(14, p.spec.knockback));
      applyProjectileBlastDamage(deps, state, cur, p.ownerId, p.spec, impactPos, primaryVehicleId, battleHeroId, battleActiveNow, battleCfg, clockElapsed, objs);
    }
  }
}
