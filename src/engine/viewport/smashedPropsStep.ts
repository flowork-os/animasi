import * as THREE from 'three';
import { stepAdBillboardSmash } from '../../sim/adBillboards.ts';
import { computeTreeToppleState } from '../../sim/pluggable.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import {
  getBorderTreePose,
  stepWorldPropSmash,
  type BorderTreeData,
  type WorldPropSmashState,
} from '../../sim/worldColliders.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';
import type { TreeToppleState } from './destructibleTriggers.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SmashFlyState } from './smashLaunchTrigger.ts';

export interface SmashedPropsStepDeps {
  rigMap: Map<string, SceneRigEntry>;
  ballVelMap: Map<string, { vx: number; vy: number; vz: number; yOff: number }>;
  smashFlyMap: Map<string, SmashFlyState>;
  brokenHomeMap: Map<string, { x: number; y: number; z: number; rotY: number; scale: number }>;
  brokenSet: Set<string>;
  brokenAtMap: Map<string, number>;
  treeToppleMap: Map<string, TreeToppleState>;
  worldBillboardSmash: Map<'domain' | 'cta', WorldPropSmashState>;
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>;
  adBillboardEntries: Map<string, AdBillboardEntry>;
  neonPlanks: { domainPlank: THREE.Object3D; ctaPlank: THREE.Object3D };
  countingTowerGroup: THREE.Group;
  birthdayGroup: THREE.Group;
  borderTrunks: THREE.InstancedMesh;
  borderCrowns: THREE.InstancedMesh;
  getBorderTrees: () => BorderTreeData[];
  isBorderDirty: () => boolean;
  clearBorderDirty: () => void;
  applyBorderTreeInstance: (bt: BorderTreeData, t: number) => void;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  onPlayPop: () => void;
}

export function stepSmashedPropsAndTrees(
  deps: SmashedPropsStepDeps,
  terrain: TerrainState,
  objs: SceneObject[],
  boundsHalf: number,
  dt: number,
  clockElapsed: number,
  countingTowerActive: boolean,
  birthdayActive: boolean,
): void {
  deps.ballVelMap.forEach((vel, bid) => {
    const entry = deps.rigMap.get(bid);
    if (!entry) return;
    entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + vel.vx * dt));
    entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + vel.vz * dt));
    vel.vy -= 21 * dt;
    vel.yOff += vel.vy * dt;
    if (vel.yOff < 0) {
      vel.yOff = 0;
      vel.vy = Math.abs(vel.vy) > 1.8 ? -vel.vy * 0.64 : 0;
    }
    const gy = deps.sampleWorldGround(terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
    entry.rig.root.position.y = gy + vel.yOff;
    entry.rig.bodyGroup.rotation.x += (vel.vz * dt) / Math.max(0.4, entry.meta.scale);
    entry.rig.bodyGroup.rotation.z -= (vel.vx * dt) / Math.max(0.4, entry.meta.scale);
    entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
    vel.vx *= Math.max(0, 1 - dt * 0.72);
    vel.vz *= Math.max(0, 1 - dt * 0.72);
    if (Math.hypot(vel.vx, vel.vz) < 0.08 && vel.yOff === 0 && Math.abs(vel.vy) < 0.1) {
      deps.ballVelMap.delete(bid);
    }
  });

  deps.smashFlyMap.forEach((info, sid) => {
    const entry = deps.rigMap.get(sid);
    if (!entry) {
      deps.smashFlyMap.delete(sid);
      return;
    }
    entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + info.vx * dt));
    entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + info.vz * dt));
    info.vy -= 24 * dt;
    info.yOff += info.vy * dt;
    if (info.yOff < 0) {
      info.yOff = 0;
      if (Math.abs(info.vy) > 2.2) {
        info.vy = -info.vy * (info.isHeavy ? 0.36 : 0.48);
        info.vx *= 0.68;
        info.vz *= 0.68;
        info.spinX *= 0.6;
        info.spinZ *= 0.6;
        if (info.bounces < 2) {
          info.bounces += 1;
          deps.spawnBurst(entry.rig.root.position, entry.meta.color, 6);
        }
      } else {
        info.vy = 0;
      }
    }
    const gy = deps.sampleWorldGround(terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
    entry.rig.root.position.y = gy + info.yOff;
    entry.rig.bodyGroup.rotation.x += info.spinX * dt;
    entry.rig.bodyGroup.rotation.z += info.spinZ * dt;
    entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
    if (clockElapsed >= info.settleAt) {
      deps.spawnBurst(entry.rig.root.position, entry.meta.color, 12);
      entry.rig.root.visible = false;
      entry.shadowDisc.visible = false;
      deps.brokenHomeMap.set(sid, {
        x: info.homeX,
        y: info.homeY,
        z: info.homeZ,
        rotY: info.homeRotY,
        scale: info.homeScale,
      });
      deps.brokenSet.add(sid);
      deps.brokenAtMap.set(sid, clockElapsed);
      deps.smashFlyMap.delete(sid);
    }
  });

  deps.treeToppleMap.forEach((info, tid) => {
    const entry = deps.rigMap.get(tid);
    if (!entry) {
      deps.treeToppleMap.delete(tid);
      return;
    }
    const st = computeTreeToppleState(clockElapsed - info.hitAt, 0.75, 7.0, 1.4);
    if (st.phase === 'standing') {
      entry.rig.root.rotation.set(0, entry.meta.rotationY, 0);
      entry.rig.root.scale.setScalar(info.homeScale);
      entry.rig.bodyGroup.rotation.set(0, 0, 0);
      deps.treeToppleMap.delete(tid);
      return;
    }
    if (st.phase === 'regrowing' && !info.regrowBurstDone) {
      info.regrowBurstDone = true;
      deps.spawnBurst(entry.rig.root.position, '#4ade80', 10);
      deps.onPlayPop();
    }
    entry.rig.root.scale.setScalar(info.homeScale * st.scale);
    entry.rig.bodyGroup.rotation.set(info.axisX * st.tiltRad, 0, info.axisZ * st.tiltRad);
  });

  const activeBorderTrees = deps.getBorderTrees();
  for (let i = 0; i < activeBorderTrees.length; i++) {
    const bt = activeBorderTrees[i];
    if (bt.hitAt === null) continue;
    const pose = getBorderTreePose(bt, clockElapsed);
    if (pose.phase === 'standing') {
      bt.hitAt = null;
      bt.regrowBurstDone = false;
      deps.applyBorderTreeInstance(bt, clockElapsed);
    } else {
      if (pose.phase === 'regrowing' && !bt.regrowBurstDone) {
        bt.regrowBurstDone = true;
        deps.spawnBurst(new THREE.Vector3(bt.x, bt.y + 1.5, bt.z), '#4ade80', 8);
      }
      deps.applyBorderTreeInstance(bt, clockElapsed);
    }
  }
  if (deps.isBorderDirty()) {
    deps.borderTrunks.instanceMatrix.needsUpdate = true;
    deps.borderCrowns.instanceMatrix.needsUpdate = true;
    deps.clearBorderDirty();
  }

  for (const key of ['domain', 'cta'] as const) {
    const ws = deps.worldBillboardSmash.get(key);
    if (!ws) continue;
    const plankObj = key === 'domain' ? deps.neonPlanks.domainPlank : deps.neonPlanks.ctaPlank;
    const gy = deps.sampleWorldGround(terrain, objs, ws.x, ws.z);
    const status = stepWorldPropSmash(ws, dt, gy, boundsHalf, clockElapsed);
    if (status === 'flying') {
      plankObj.position.set(ws.x, ws.y, ws.z);
      plankObj.rotation.set(ws.rotX, ws.rotY, ws.rotZ);
    } else if (status === 'hidden') {
      if (plankObj.visible) {
        deps.spawnBurst(new THREE.Vector3(ws.x, ws.y + 3.0, ws.z), key === 'domain' ? '#00f0ff' : '#ff2bd6', 16);
        plankObj.visible = false;
      }
    } else if (status === 'respawned') {
      plankObj.position.set(ws.homeX, ws.homeY, ws.homeZ);
      plankObj.rotation.set(0, ws.homeRotY, 0);
      plankObj.visible = true;
      deps.spawnBurst(new THREE.Vector3(ws.homeX, ws.homeY + 4.5, ws.homeZ), '#fef08a', 14);
      deps.worldBillboardSmash.delete(key);
    }
  }

  deps.adBillboardEntries.forEach((entry) => {
    const s = entry.smash;
    if (!s) {
      if (entry.wobbleTimer > 0) {
        entry.wobbleTimer = Math.max(0, entry.wobbleTimer - dt);
        const env = entry.wobbleTimer / 0.55;
        const shake = Math.sin(clockElapsed * 28) * 0.08 * env;
        entry.rig.group.rotation.set(shake, entry.placement.rotationY, shake * 0.5);
        if (entry.wobbleTimer === 0) entry.rig.group.rotation.set(0, entry.placement.rotationY, 0);
      }
      return;
    }
    const gy = deps.sampleWorldGround(terrain, objs, s.x, s.z);
    const status = stepAdBillboardSmash(s, dt, gy, boundsHalf, clockElapsed);
    if (status === 'falling' || status === 'fallen') {
      entry.rig.group.position.set(s.x, s.y, s.z);
      entry.rig.group.rotation.set(s.tiltRad, s.homeRotY, s.rollRad);
    } else if (status === 'respawned') {
      entry.smash = null;
      entry.rig.group.position.set(s.homeX, s.homeY, s.homeZ);
      entry.rig.group.rotation.set(0, s.homeRotY, 0);
      deps.spawnBurst(
        new THREE.Vector3(s.homeX, s.homeY + entry.rig.collider.boardCenterY, s.homeZ),
        entry.placement.item.frameColor || '#f59e0b',
        12,
      );
    }
  });

  for (const key of ['counting_tower', 'birthday_cake'] as const) {
    const ws = deps.studioPropSmash.get(key);
    if (!ws) continue;
    const grp = key === 'counting_tower' ? deps.countingTowerGroup : deps.birthdayGroup;
    const gy = deps.sampleWorldGround(terrain, objs, ws.x, ws.z);
    const status = stepWorldPropSmash(ws, dt, gy, boundsHalf, clockElapsed);
    if (status === 'flying') {
      grp.position.set(ws.x, ws.y, ws.z);
      grp.rotation.set(ws.rotX, ws.rotY, ws.rotZ);
    } else if (status === 'hidden') {
      grp.visible = false;
    } else if (status === 'respawned') {
      grp.position.set(ws.homeX, ws.homeY, ws.homeZ);
      grp.rotation.set(0, ws.homeRotY, 0);
      grp.visible = key === 'counting_tower' ? countingTowerActive : birthdayActive;
      deps.studioPropSmash.delete(key);
    }
  }
}
