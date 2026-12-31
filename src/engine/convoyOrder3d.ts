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
  return {
    id: `convoy_leader_${plan.leader.assetId}`,
    name: plan.leader.assetId,
    assetId: plan.leader.assetId,
    category: 'kendaraan',
    interaction: 'vehicle',
    position: { x: plan.spawn.x, y: 0, z: plan.spawn.z },
    rotationY: plan.spawn.rotY,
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

  const gateHolder = new THREE.Group();
  const wagonHolder = new THREE.Group();
  const leaderHolder = new THREE.Group();
  root.add(gateHolder, wagonHolder, leaderHolder);

  let gateBuild: ConvoyRoadBuild | null = null;
  let wagons: ConvoyWagonEntry[] = [];
  let leaderRig: ModelRig | null = null;
  let wheelSpin = 0;
  const leaderPos = new THREE.Vector3();

  const clearStage = () => {
    if (gateBuild) {
      gateBuild.dispose();
      disposeColorObjectTree(gateBuild.group);
      gateHolder.remove(gateBuild.group);
      gateBuild = null;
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
    gateBuild = buildConvoyRoadAndGate(plan, groundSampler, adItems);
    gateHolder.add(gateBuild.group);

    wagons = plan.items.map((item) => {
      const entry = buildConvoyWagon(item);
      const gy = groundSampler(item.x, item.z);
      entry.group.position.set(item.x, gy + 0.1, item.z);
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
    leaderPos.set(plan.spawn.x, groundSampler(plan.spawn.x, plan.spawn.z) + 0.08, plan.spawn.z);
    rig.root.position.copy(leaderPos);
    rig.root.rotation.set(0, plan.spawn.rotY, 0);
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
    leaderPos.set(pose.leader.x, gy + 0.08, pose.leader.z);
    leaderRig.root.position.copy(leaderPos);
    leaderRig.root.rotation.set(0, pose.leader.rotY, 0);

    wheelSpin += pose.speedNorm * dt * 11.2;
    leaderRig.wheels.forEach((w) => { w.rotation.x = -wheelSpin; });
    leaderRig.bodyGroup.position.y = pose.celebrating
      ? Math.abs(Math.sin(clockSec * 5.2)) * 0.28
      : Math.sin(clockSec * 9.0) * 0.03 * pose.speedNorm;

    const attachedCount = pose.wagons.length;
    for (let i = 0; i < wagons.length; i++) {
      const w = wagons[i];
      if (i < attachedCount) {
        const wp = pose.wagons[i];
        const wgy = groundSampler(wp.x, wp.z);
        const bounce = pose.pickupSnapIndex === i ? Math.sin(pose.pickupSnapAlpha * Math.PI) * 0.85 : 0;
        w.group.position.set(wp.x, wgy + 0.08 + bounce, wp.z);
        w.group.rotation.set(0, wp.rotY, 0);
        w.ringMesh.visible = false;
        w.beaconMesh.visible = false;
        w.wheels.forEach((wh) => { wh.rotation.x = -wheelSpin; });
      } else {
        const it = plan.items[i];
        const bgy = groundSampler(it.x, it.z);
        const isNextTarget = i === attachedCount;
        const bob = Math.sin(clockSec * (isNextTarget ? 4.2 : 2.5) + i) * (isNextTarget ? 0.34 : 0.14);
        w.group.position.set(it.x, bgy + 0.18 + Math.max(0, bob), it.z);
        w.group.rotation.set(0, it.headingRad + Math.sin(clockSec * 1.4 + i) * 0.25, 0);
        w.ringMesh.visible = true;
        const pulse = isNextTarget
          ? 1.15 + Math.sin(clockSec * 6.5) * 0.2
          : 0.92 + Math.sin(clockSec * 3.0 + i) * 0.08;
        w.ringMesh.scale.set(pulse, pulse, 1);
        w.beaconMesh.visible = isNextTarget;
        if (isNextTarget) {
          (w.beaconMesh.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(clockSec * 5.0) * 0.12;
        }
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
