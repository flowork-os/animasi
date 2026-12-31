import * as THREE from 'three';
import type { AdBillboardItem } from '../sim/adBillboards.ts';
import type { ConvoyOrderEpisodePlan, ConvoyOrderPose } from '../sim/convoyOrder/index.ts';
import type { SceneObject } from '../sim/types.ts';
import { disposeColorObjectTree } from './colorTunnel/archBuilder.ts';
import { buildConvoyRoadAndGate, type ConvoyRoadBuild } from './convoyOrder/roadAndGate.ts';
import { buildConvoyWagon, type ConvoyWagonEntry } from './convoyOrder/wagonBuilder.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export interface ConvoyOrderStageHandle {
  root: THREE.Group;
  populate: (
    plan: ConvoyOrderEpisodePlan,
    groundSampler: (x: number, z: number) => number,
    adItems?: readonly AdBillboardItem[],
  ) => void;
  updatePose: (
    plan: ConvoyOrderEpisodePlan,
    pose: ConvoyOrderPose,
    groundSampler: (x: number, z: number) => number,
    clockSec: number,
    dt: number,
  ) => void;
  getLeaderWorldPos: () => THREE.Vector3;
  dispose: () => void;
}

function makeLeaderObject(plan: ConvoyOrderEpisodePlan): SceneObject {
  const start = plan.path[0];
  return {
    id: `convoy_leader_${plan.leader.assetId}`,
    name: plan.leader.assetId,
    assetId: plan.leader.assetId,
    category: 'kendaraan',
    interaction: 'vehicle',
    position: { x: start.x, y: 0, z: start.z },
    rotationY: start.rotY,
    scale: plan.leader.scale,
    color: '#ffffff',
    visible: true,
    maxSpeed: 20,
    waypoints: [],
    halfExtents: { x: 1.2, y: 1.1, z: 2.5 },
    mass: 1800,
    isMainVehicle: true,
  };
}

export function createConvoyOrderStage(): ConvoyOrderStageHandle {
  const root = new THREE.Group();
  root.name = 'convoy_order_stage';
  root.visible = false;

  const roadHolder = new THREE.Group();
  const wagonHolder = new THREE.Group();
  const leaderHolder = new THREE.Group();
  root.add(roadHolder, wagonHolder, leaderHolder);

  let roadBuild: ConvoyRoadBuild | null = null;
  let wagons: ConvoyWagonEntry[] = [];
  let leaderRig: ModelRig | null = null;
  let wheelSpin = 0;
  const leaderPos = new THREE.Vector3();

  const clearStage = () => {
    if (roadBuild) {
      roadBuild.dispose();
      disposeColorObjectTree(roadBuild.group);
      roadHolder.remove(roadBuild.group);
      roadBuild = null;
    }
    for (const w of wagons) {
      w.blockTex.dispose();
      disposeColorObjectTree(w.group);
      wagonHolder.remove(w.group);
    }
    wagons = [];
    if (leaderRig) {
      leaderHolder.remove(leaderRig.root);
      leaderRig = null;
    }
    wheelSpin = 0;
  };

  const populate = (
    plan: ConvoyOrderEpisodePlan,
    groundSampler: (x: number, z: number) => number,
    adItems?: readonly AdBillboardItem[],
  ) => {
    clearStage();
    roadBuild = buildConvoyRoadAndGate(plan, groundSampler, adItems);
    roadHolder.add(roadBuild.group);

    wagons = plan.items.map((item) => {
      const entry = buildConvoyWagon(item);
      const gy = groundSampler(item.x, item.z);
      entry.group.position.set(item.x, gy + 0.14, item.z);
      entry.group.rotation.y = item.headingRad;
      wagonHolder.add(entry.group);
      return entry;
    });

    let rig: ModelRig;
    try {
      rig = buildSceneObjectRig(makeLeaderObject(plan));
    } catch {
      rig = buildSceneObjectRig(makeLeaderObject({ ...plan, leader: { ...plan.leader, assetId: 'suv_offroad' } }));
    }
    leaderRig = rig;
    leaderHolder.add(rig.root);
    const s0 = plan.path[0];
    leaderPos.set(s0.x, groundSampler(s0.x, s0.z) + 0.14, s0.z);
    rig.root.position.copy(leaderPos);
    rig.root.rotation.set(0, s0.rotY, 0);
  };

  const updatePose = (
    plan: ConvoyOrderEpisodePlan,
    pose: ConvoyOrderPose,
    groundSampler: (x: number, z: number) => number,
    clockSec: number,
    dt: number,
  ) => {
    if (!leaderRig) return;
    const gy = groundSampler(pose.leader.x, pose.leader.z);
    leaderPos.set(pose.leader.x, gy + 0.14, pose.leader.z);
    leaderRig.root.position.copy(leaderPos);
    leaderRig.root.rotation.set(0, pose.leader.rotY, 0);

    wheelSpin += pose.speedNorm * dt * 11.2;
    leaderRig.wheels.forEach((w) => { w.rotation.x = -wheelSpin; });
    leaderRig.bodyGroup.position.y = pose.celebrating
      ? Math.abs(Math.sin(clockSec * 5.2)) * 0.28
      : Math.sin(clockSec * 9.0) * 0.025 * pose.speedNorm;

    const attachedCount = pose.wagons.length;
    for (let i = 0; i < wagons.length; i++) {
      const w = wagons[i];
      if (i < attachedCount) {
        const wp = pose.wagons[i];
        const wgy = groundSampler(wp.x, wp.z);
        const bounce = pose.pickupSnapIndex === i ? Math.sin(pose.pickupSnapAlpha * Math.PI) * 0.85 : 0;
        w.group.position.set(wp.x, wgy + 0.14 + bounce, wp.z);
        w.group.rotation.set(0, wp.rotY, 0);
        w.ringMesh.visible = false;
        w.wheels.forEach((wh) => { wh.rotation.x = -wheelSpin; });
      } else {
        const it = plan.items[i];
        const bgy = groundSampler(it.x, it.z);
        const bob = Math.sin(clockSec * 3.4 + i) * 0.18;
        w.group.position.set(it.x, bgy + 0.2 + Math.max(0, bob), it.z);
        w.group.rotation.set(0, it.headingRad + Math.sin(clockSec * 1.4 + i) * 0.18, 0);
        w.ringMesh.visible = true;
        const pulse = 1 + Math.sin(clockSec * 5 + i) * 0.12;
        w.ringMesh.scale.set(pulse, pulse, 1);
      }
    }
  };

  return {
    root,
    populate,
    updatePose,
    getLeaderWorldPos: () => leaderPos.clone(),
    dispose: clearStage,
  };
}
