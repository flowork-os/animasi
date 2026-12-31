import * as THREE from 'three';
import type { AdBillboardItem } from '../sim/adBillboards.ts';
import type { EpisodeLang } from '../sim/eduAutoDirector.ts';
import type { GarageMatchPose, GarageMatchRound } from '../sim/garageMatch/index.ts';
import type { SceneObject } from '../sim/types.ts';
import { disposeColorObjectTree } from './colorTunnel/archBuilder.ts';
import { buildGarageBayRow, type GarageRowBuild } from './garageMatch/bayBuilder.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export interface GarageMatchStageHandle {
  root: THREE.Group;
  populateRound: (
    round: GarageMatchRound,
    lang: EpisodeLang,
    baseY: number,
    adItems?: readonly AdBillboardItem[],
  ) => void;
  updatePose: (
    round: GarageMatchRound,
    pose: GarageMatchPose,
    baseY: number,
    clockSec: number,
    dt: number,
  ) => void;
  getActorWorldPos: () => THREE.Vector3;
  dispose: () => void;
}

type TintableMat = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | THREE.MeshPhongMaterial;

function makeHostObject(round: GarageMatchRound): SceneObject {
  return {
    id: `garage_match_host_${round.vehicle.assetId}`,
    name: round.vehicle.assetId,
    assetId: round.vehicle.assetId,
    category: 'kendaraan',
    interaction: 'vehicle',
    position: { x: round.startX, y: 0, z: round.startZ },
    rotationY: 0,
    scale: round.vehicle.scale,
    color: round.vehicle.tintHex ?? '#ffffff',
    visible: true,
    maxSpeed: 20,
    waypoints: [],
    halfExtents: { x: 1.2, y: 1.1, z: 2.5 },
    mass: 1800,
    isMainVehicle: true,
  };
}

function applyVehicleTint(root: THREE.Object3D, hex: string): TintableMat[] {
  const cloned: TintableMat[] = [];
  const seen = new Map<THREE.Material, TintableMat>();
  const target = new THREE.Color(hex);
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const raw = mesh.material;
    if (!(raw instanceof THREE.MeshStandardMaterial || raw instanceof THREE.MeshLambertMaterial || raw instanceof THREE.MeshPhongMaterial)) return;
    const name = `${mesh.name} ${raw.name}`.toLowerCase();
    if (/wheel|tire|tyre|glass|window|windshield|light|lamp|siren|beacon|rim|chrome|exhaust|plate|grille|bumper|seat|steering|interior/.test(name)) return;
    const hsl = { h: 0, s: 0, l: 0 };
    raw.color.getHSL(hsl);
    if (hsl.l < 0.1 || raw.transparent || raw.opacity < 0.9) return;
    let c = seen.get(raw);
    if (!c) {
      c = raw.clone() as TintableMat;
      c.color.copy(target);
      if (c instanceof THREE.MeshStandardMaterial) {
        c.roughness = Math.min(c.roughness, 0.30);
        c.metalness = Math.max(c.metalness, 0.14);
        c.emissive.copy(target);
        c.emissiveIntensity = 0.16;
      }
      seen.set(raw, c);
      cloned.push(c);
    }
    mesh.material = c;
  });
  return cloned;
}

export function createGarageMatchStage(): GarageMatchStageHandle {
  const root = new THREE.Group();
  root.name = 'garage_match_stage';
  root.visible = false;

  const rowHolder = new THREE.Group();
  const actorHolder = new THREE.Group();
  root.add(rowHolder, actorHolder);

  let rowBuild: GarageRowBuild | null = null;
  let actorRig: ModelRig | null = null;
  let tintedMats: TintableMat[] = [];
  let wheelSpin = 0;
  const hostPos = new THREE.Vector3();

  const clearStage = () => {
    if (rowBuild) {
      rowBuild.adRig.group.parent?.remove(rowBuild.adRig.group);
      rowBuild.adRig.dispose();
      rowBuild.bays.forEach((b) => b.signTex.dispose());
      disposeColorObjectTree(rowBuild.group);
      rowHolder.remove(rowBuild.group);
      rowBuild = null;
    }
    if (actorRig) {
      actorHolder.remove(actorRig.root);
      actorRig = null;
    }
    tintedMats.forEach((m) => m.dispose());
    tintedMats = [];
    wheelSpin = 0;
  };

  const populateRound = (
    round: GarageMatchRound,
    lang: EpisodeLang,
    baseY: number,
    adItems?: readonly AdBillboardItem[],
  ) => {
    clearStage();
    rowBuild = buildGarageBayRow(round, lang, baseY, adItems);
    rowHolder.add(rowBuild.group);

    let rig: ModelRig;
    try {
      rig = buildSceneObjectRig(makeHostObject(round));
    } catch {
      rig = buildSceneObjectRig(makeHostObject({ ...round, vehicle: { ...round.vehicle, assetId: 'suv_offroad' } }));
    }
    actorRig = rig;
    if (round.vehicle.tintHex) {
      tintedMats = applyVehicleTint(rig.bodyGroup, round.vehicle.tintHex);
    }
    actorHolder.add(rig.root);
    hostPos.set(round.startX, baseY + 0.14, round.startZ);
    rig.root.position.copy(hostPos);
    rig.root.rotation.set(0, round.startHeadingRad, 0);
  };

  const updatePose = (
    round: GarageMatchRound,
    pose: GarageMatchPose,
    baseY: number,
    clockSec: number,
    dt: number,
  ) => {
    if (!actorRig || !rowBuild) return;
    hostPos.set(pose.x, baseY + 0.14 + pose.hopY, pose.z);
    actorRig.root.position.copy(hostPos);
    actorRig.root.rotation.set(0, pose.rotY, 0);

    wheelSpin += pose.speedNorm * dt * 11.0;
    actorRig.wheels.forEach((w) => {
      w.rotation.x = -wheelSpin;
    });
    const bob = pose.parked ? Math.sin(clockSec * 5.0) * 0.05 : Math.sin(clockSec * 9.0) * 0.02 * pose.speedNorm;
    actorRig.bodyGroup.position.y = bob;
    actorRig.bodyGroup.rotation.x = pose.pitchRad;
    actorRig.bodyGroup.rotation.z = pose.rollRad;

    for (const bay of rowBuild.bays) {
      const f = pose.doorOpenFactors[bay.bayIndex] ?? 0;
      bay.doorMesh.position.y = bay.doorClosedY + (bay.doorOpenY - bay.doorClosedY) * f;
      const spec = round.bays[bay.bayIndex];
      if (pose.bayAlertIndex === bay.bayIndex) {
        const flash = 1.4 + Math.sin(clockSec * 22) * 0.7;
        bay.stripMat.emissive.set('#ef4444');
        bay.stripMat.emissiveIntensity = flash;
        bay.padMat.emissive.set('#ef4444');
        bay.padMat.emissiveIntensity = 0.85;
      } else if (pose.baySuccessIndex === bay.bayIndex) {
        bay.stripMat.emissive.set(spec.colorHex);
        bay.stripMat.emissiveIntensity = pose.parked ? 1.55 : 1.15;
        bay.padMat.emissive.set(spec.colorHex);
        bay.padMat.emissiveIntensity = pose.parked ? 0.95 : 0.6;
      } else {
        bay.stripMat.emissive.set(spec.colorHex);
        bay.stripMat.emissiveIntensity = 0.5;
        bay.padMat.emissive.set(spec.colorHex);
        bay.padMat.emissiveIntensity = 0.2;
      }
    }
  };

  return {
    root,
    populateRound,
    updatePose,
    getActorWorldPos: () => hostPos.clone(),
    dispose: clearStage,
  };
}
