import type * as THREE from 'three';
import { computeCirclePush } from '../../sim/physics.ts';
import {
  NEON_PLANK_COLLIDER,
  testObbCirclePush,
  type BorderTreeData,
  type WorldPropSmashState,
} from '../../sim/worldColliders.ts';
import type { ModelRig } from '../models.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';

export interface WorldPropCollisionDeps {
  borderTrunks: THREE.InstancedMesh;
  getBorderTrees: () => BorderTreeData[];
  neonPlanks: { domainPlank: THREE.Object3D; ctaPlank: THREE.Object3D };
  worldBillboardSmash: Map<'domain' | 'cta', WorldPropSmashState>;
  adBillboardEntries: Map<string, AdBillboardEntry>;
  countingTowerGroup: THREE.Group;
  birthdayGroup: THREE.Group;
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>;
  rescueGroup: THREE.Group;
  strandedRig: ModelRig;
  rescuerRig: ModelRig;
  triggerBorderTreeTopple: (tree: BorderTreeData, nx: number, nz: number, impactSpd: number) => void;
  triggerWorldBillboardSmash: (key: 'domain' | 'cta', nx: number, nz: number, impactSpd: number) => void;
  triggerAdBillboardSmash: (entry: AdBillboardEntry, nx: number, nz: number, impactSpd: number) => void;
  triggerStudioPropSmash: (key: 'counting_tower' | 'birthday_cake', nx: number, nz: number, impactSpd: number) => void;
}

export function createWorldPropCollision(deps: WorldPropCollisionDeps) {
  const collideActorWithWorldProps = (
    pos: { x: number; y: number; z: number },
    actorRadius: number,
    impactSpd: number,
    isRoblox: boolean,
    onPush: (dx: number, dz: number) => void,
    onHitHeavy: (isBillboardOrTower: boolean) => void,
  ) => {
    if (deps.borderTrunks.visible) {
      const borderTrees = deps.getBorderTrees();
      for (let i = 0; i < borderTrees.length; i++) {
        const bt = borderTrees[i];
        if (bt.hitAt !== null) continue;
        const hit = computeCirclePush(pos, actorRadius, bt, bt.radius);
        if (!hit.colliding) continue;
        if (isRoblox || impactSpd > 1.2) {
          deps.triggerBorderTreeTopple(bt, hit.nx, hit.nz, isRoblox ? 18 : impactSpd);
          if (!isRoblox) {
            onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
            onHitHeavy(false);
          }
        } else {
          onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
          onHitHeavy(false);
        }
      }
    }

    for (const key of ['domain', 'cta'] as const) {
      if (deps.worldBillboardSmash.has(key)) continue;
      const plank = key === 'domain' ? deps.neonPlanks.domainPlank : deps.neonPlanks.ctaPlank;
      if (!plank.visible) continue;
      if (pos.y > plank.position.y + NEON_PLANK_COLLIDER.boardMaxY + 0.2) continue;
      const hit = testObbCirclePush(
        pos,
        actorRadius,
        plank.position,
        plank.rotation.y,
        NEON_PLANK_COLLIDER.halfW,
        NEON_PLANK_COLLIDER.halfD,
      );
      if (!hit.colliding) continue;
      if (isRoblox || impactSpd > 2.0) {
        deps.triggerWorldBillboardSmash(key, hit.nx, hit.nz, isRoblox ? 20 : impactSpd);
        if (!isRoblox) {
          onPush(-hit.nx * (hit.overlap + 0.1), -hit.nz * (hit.overlap + 0.1));
          onHitHeavy(true);
        }
      } else {
        onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
        onHitHeavy(false);
      }
    }

    deps.adBillboardEntries.forEach((entry) => {
      if (entry.smash) return;
      if (!entry.rig.group.visible) return;
      if (entry.placement.placementKind === 'road_decal') return;
      if (pos.y > entry.placement.y + entry.rig.collider.maxY + 0.3) return;
      if (entry.placement.overhead) {
        const dx = pos.x - entry.rig.group.position.x;
        const dz = pos.z - entry.rig.group.position.z;
        const cosR = Math.cos(entry.placement.rotationY);
        const sinR = Math.sin(entry.placement.rotationY);
        const localX = cosR * dx - sinR * dz;
        const clearHalfGap = (entry.placement.poleHalfSpan ?? 4.0) - actorRadius * 0.7 - 0.55;
        if (Math.abs(localX) < clearHalfGap) return;
      }
      const hit = testObbCirclePush(
        pos,
        actorRadius,
        entry.rig.group.position,
        entry.placement.rotationY,
        entry.rig.collider.halfW,
        entry.rig.collider.halfD,
      );
      if (!hit.colliding) return;
      if (isRoblox || impactSpd > 1.2) {
        deps.triggerAdBillboardSmash(entry, hit.nx, hit.nz, isRoblox ? 20 : Math.max(8, impactSpd));
        if (!isRoblox) {
          onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
          onHitHeavy(true);
        }
      } else {
        onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
        onHitHeavy(false);
      }
    });

    if (deps.countingTowerGroup.visible && !deps.studioPropSmash.has('counting_tower')) {
      const hit = computeCirclePush(pos, actorRadius, deps.countingTowerGroup.position, 2.5);
      if (hit.colliding) {
        if (isRoblox || impactSpd > 2.0) {
          deps.triggerStudioPropSmash('counting_tower', hit.nx, hit.nz, isRoblox ? 18 : impactSpd);
          if (!isRoblox) {
            onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
            onHitHeavy(true);
          }
        } else {
          onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
        }
      }
    }
    if (deps.birthdayGroup.visible && !deps.studioPropSmash.has('birthday_cake')) {
      const hit = computeCirclePush(pos, actorRadius, deps.birthdayGroup.position, 3.8);
      if (hit.colliding) {
        if (isRoblox || impactSpd > 2.0) {
          deps.triggerStudioPropSmash('birthday_cake', hit.nx, hit.nz, isRoblox ? 18 : impactSpd);
          if (!isRoblox) {
            onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
            onHitHeavy(true);
          }
        } else {
          onPush(-hit.nx * (hit.overlap + 0.06), -hit.nz * (hit.overlap + 0.06));
        }
      }
    }
    if (deps.rescueGroup.visible) {
      for (const rr of [deps.strandedRig, deps.rescuerRig]) {
        const hit = computeCirclePush(pos, actorRadius, rr.root.position, 2.1);
        if (hit.colliding) {
          onPush(-hit.nx * (hit.overlap + 0.08), -hit.nz * (hit.overlap + 0.08));
          onHitHeavy(false);
        }
      }
    }
  };

  const blastWorldProps = (
    origin: { x: number; y: number; z: number },
    radius: number,
    impactSpd: number,
  ) => {
    if (deps.borderTrunks.visible) {
      const borderTrees = deps.getBorderTrees();
      for (let i = 0; i < borderTrees.length; i++) {
        const bt = borderTrees[i];
        if (bt.hitAt !== null) continue;
        const d = Math.hypot(bt.x - origin.x, bt.z - origin.z);
        if (d <= radius + bt.radius) {
          deps.triggerBorderTreeTopple(bt, bt.x - origin.x, bt.z - origin.z, impactSpd);
        }
      }
    }
    for (const key of ['domain', 'cta'] as const) {
      if (deps.worldBillboardSmash.has(key)) continue;
      const plank = key === 'domain' ? deps.neonPlanks.domainPlank : deps.neonPlanks.ctaPlank;
      if (!plank.visible) continue;
      const hit = testObbCirclePush(
        origin,
        radius,
        plank.position,
        plank.rotation.y,
        NEON_PLANK_COLLIDER.halfW,
        NEON_PLANK_COLLIDER.halfD,
      );
      if (hit.colliding) {
        deps.triggerWorldBillboardSmash(key, -hit.nx, -hit.nz, impactSpd);
      }
    }
    deps.adBillboardEntries.forEach((entry) => {
      if (entry.smash || !entry.rig.group.visible) return;
      if (entry.placement.placementKind === 'road_decal') return;
      const hit = testObbCirclePush(
        origin,
        radius,
        entry.rig.group.position,
        entry.placement.rotationY,
        entry.rig.collider.halfW,
        entry.rig.collider.halfD,
      );
      if (hit.colliding) {
        deps.triggerAdBillboardSmash(entry, -hit.nx, -hit.nz, impactSpd);
      }
    });
    if (deps.countingTowerGroup.visible && !deps.studioPropSmash.has('counting_tower')) {
      const d = Math.hypot(deps.countingTowerGroup.position.x - origin.x, deps.countingTowerGroup.position.z - origin.z);
      if (d <= radius + 2.5) {
        deps.triggerStudioPropSmash('counting_tower', deps.countingTowerGroup.position.x - origin.x, deps.countingTowerGroup.position.z - origin.z, impactSpd);
      }
    }
    if (deps.birthdayGroup.visible && !deps.studioPropSmash.has('birthday_cake')) {
      const d = Math.hypot(deps.birthdayGroup.position.x - origin.x, deps.birthdayGroup.position.z - origin.z);
      if (d <= radius + 3.8) {
        deps.triggerStudioPropSmash('birthday_cake', deps.birthdayGroup.position.x - origin.x, deps.birthdayGroup.position.z - origin.z, impactSpd);
      }
    }
  };

  return { collideActorWithWorldProps, blastWorldProps };
}
