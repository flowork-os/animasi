import * as THREE from 'three';
import type { AdBillboardItem } from '../sim/adBillboards.ts';
import {
  colorHeadingForward,
  type ColorEpisodePlan,
  type ColorStagePose,
} from '../sim/colorMode/index.ts';
import type { SceneObject } from '../sim/types.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import {
  buildPaintArch,
  disposeColorObjectTree,
  type PaintArchEntry,
} from './colorTunnel/archBuilder.ts';
import { buildColorTourRoad, resolveTunnelAdItem } from './colorTunnel/roadAndAdBuilder.ts';

export interface ColorTunnelStageHandle {
  root: THREE.Group;
  populateEpisode: (
    plan: ColorEpisodePlan,
    groundSampler: (x: number, z: number) => number,
    adItems?: readonly AdBillboardItem[],
  ) => void;
  updatePose: (
    plan: ColorEpisodePlan,
    pose: ColorStagePose,
    clockSec: number,
    dt: number,
    groundSampler: (x: number, z: number) => number,
  ) => void;
  getActorWorldPos: () => THREE.Vector3;
  dispose: () => void;
}

interface DropletState {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  mat: THREE.MeshBasicMaterial;
}

function makeHostSceneObject(assetId: string, colorHex: string): SceneObject {
  return {
    id: `color_host_${assetId}`,
    name: assetId,
    assetId,
    category: 'kendaraan',
    interaction: 'vehicle',
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0,
    scale: 1.05,
    color: colorHex,
    visible: true,
    maxSpeed: 20,
    waypoints: [],
    halfExtents: { x: 1.2, y: 1.1, z: 2.5 },
    mass: 1800,
    isMainVehicle: true,
  };
}

type PaintableMat = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | THREE.MeshPhongMaterial;

function collectPaintableMaterials(root: THREE.Object3D): PaintableMat[] {
  const result: PaintableMat[] = [];
  const clonedByOrig = new Map<THREE.Material, PaintableMat>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const raw = mesh.material;
    if (
      !(
        raw instanceof THREE.MeshStandardMaterial ||
        raw instanceof THREE.MeshLambertMaterial ||
        raw instanceof THREE.MeshPhongMaterial
      )
    ) {
      return;
    }
    const name = `${mesh.name} ${raw.name}`.toLowerCase();
    if (/wheel|tire|tyre|glass|window|windshield|light|lamp|siren|beacon|rim|chrome|exhaust|plate|grille|bumper|seat|steering|interior/.test(name)) {
      return;
    }
    const hsl = { h: 0, s: 0, l: 0 };
    raw.color.getHSL(hsl);
    if (hsl.l < 0.1 || raw.transparent || raw.opacity < 0.9) return;
    if ('emissiveIntensity' in raw && raw.emissiveIntensity > 0.65) return;

    let cloned = clonedByOrig.get(raw);
    if (!cloned) {
      cloned = raw.clone() as PaintableMat;
      if (cloned instanceof THREE.MeshStandardMaterial) {
        cloned.roughness = Math.min(cloned.roughness, 0.30);
        cloned.metalness = Math.max(cloned.metalness, 0.14);
      }
      clonedByOrig.set(raw, cloned);
      result.push(cloned);
    }
    mesh.material = cloned;
  });
  return result;
}

export function createColorTunnelStage(): ColorTunnelStageHandle {
  const root = new THREE.Group();
  root.name = 'color_tunnel_stage';
  root.visible = false;

  const archesGroup = new THREE.Group();
  const roadGroup = new THREE.Group();
  const actorGroup = new THREE.Group();
  const dropletsGroup = new THREE.Group();
  root.add(roadGroup, archesGroup, actorGroup, dropletsGroup);

  let arches: PaintArchEntry[] = [];
  let actorRig: ModelRig | null = null;
  let paintableMats: PaintableMat[] = [];
  let wheelSpin = 0;
  let currentGroundY = 0;
  const hostWorldPos = new THREE.Vector3();
  const fromColor = new THREE.Color();
  const toColor = new THREE.Color();
  const mixedColor = new THREE.Color();

  const dropGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const droplets: DropletState[] = [];
  for (let i = 0; i < 36; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(dropGeo, mat);
    mesh.visible = false;
    dropletsGroup.add(mesh);
    droplets.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.9, mat });
  }
  let dropCursor = 0;
  let spawnAccum = 0;

  const clearStage = () => {
    arches.forEach((a) => {
      a.group.remove(a.adRig.group);
      a.adRig.dispose();
      a.marqueeTex.dispose();
      disposeColorObjectTree(a.group);
      archesGroup.remove(a.group);
    });
    arches = [];
    while (roadGroup.children.length > 0) {
      const c = roadGroup.children.pop()!;
      disposeColorObjectTree(c);
    }
    if (actorRig) {
      actorGroup.remove(actorRig.root);
      actorRig = null;
    }
    for (let i = 0; i < paintableMats.length; i++) {
      paintableMats[i].dispose();
    }
    paintableMats = [];
    droplets.forEach((d) => {
      d.mesh.visible = false;
      d.life = 0;
    });
  };

  const populateEpisode = (
    plan: ColorEpisodePlan,
    groundSampler: (x: number, z: number) => number,
    adItems?: readonly AdBillboardItem[],
  ) => {
    clearStage();

    const road = buildColorTourRoad(plan, groundSampler);
    roadGroup.add(road);

    for (const st of plan.stations) {
      const gy = groundSampler(st.x, st.z);
      const adItem = resolveTunnelAdItem(adItems, st.adSlotIndex);
      const arch = buildPaintArch(st, gy + 0.14, plan.lang, adItem);
      arches.push(arch);
      archesGroup.add(arch.group);
    }

    let rig: ModelRig;
    try {
      rig = buildSceneObjectRig(makeHostSceneObject(plan.vehicle.assetId, plan.initialColor.hex));
    } catch {
      rig = buildSceneObjectRig(makeHostSceneObject('suv_offroad', plan.initialColor.hex));
    }
    actorRig = rig;
    paintableMats = collectPaintableMaterials(rig.bodyGroup);
    actorGroup.add(rig.root);

    const startGy = groundSampler(plan.startPos.x, plan.startPos.z);
    currentGroundY = startGy;
    rig.root.position.set(plan.startPos.x, startGy + 0.16, plan.startPos.z);
    rig.root.rotation.set(0, plan.startHeadingRad, 0);
    hostWorldPos.set(plan.startPos.x, startGy + 0.16, plan.startPos.z);
    wheelSpin = 0;
  };

  const spawnSprayDroplets = (
    x: number,
    y: number,
    z: number,
    headingRad: number,
    colorHex: string,
    count: number,
  ) => {
    const fwd = colorHeadingForward(headingRad);
    const rx = -fwd.z;
    const rz = fwd.x;
    for (let i = 0; i < count; i++) {
      const d = droplets[dropCursor];
      dropCursor = (dropCursor + 1) % droplets.length;
      const lat = (Math.random() - 0.5) * 6.4;
      const lon = (Math.random() - 0.5) * 4.5;
      d.mesh.visible = true;
      d.mesh.position.set(
        x + rx * lat + fwd.x * lon,
        y + 5.8 + (Math.random() - 0.5) * 0.8,
        z + rz * lat + fwd.z * lon,
      );
      d.vel.set((Math.random() - 0.5) * 2.4, -5.2 - Math.random() * 3.8, (Math.random() - 0.5) * 2.4);
      d.life = 0;
      d.maxLife = 0.65 + Math.random() * 0.45;
      d.mat.color.set(colorHex);
      d.mat.opacity = 0.92;
      d.mesh.scale.setScalar(0.75 + Math.random() * 0.9);
    }
  };

  const updatePose = (
    plan: ColorEpisodePlan,
    pose: ColorStagePose,
    clockSec: number,
    dt: number,
    groundSampler: (x: number, z: number) => number,
  ) => {
    if (!actorRig) return;
    const gy = groundSampler(pose.x, pose.z);
    currentGroundY = gy;

    actorRig.root.position.set(pose.x, gy + 0.16, pose.z);
    actorRig.root.rotation.set(0, pose.rotY, 0);
    hostWorldPos.set(pose.x, gy + 0.16, pose.z);

    wheelSpin += pose.speedNorm * dt * 11.5;
    actorRig.wheels.forEach((w) => {
      w.rotation.x = -wheelSpin;
    });
    const bob = pose.showcase
      ? Math.sin(clockSec * 5.2) * 0.06
      : Math.sin(clockSec * 9.0) * 0.025 * pose.speedNorm;
    actorRig.bodyGroup.position.y = bob;
    actorRig.bodyGroup.rotation.x = pose.spraying ? 0.02 : -pose.speedNorm * 0.018;

    fromColor.set(pose.fromHex);
    toColor.set(pose.toHex);
    mixedColor.copy(fromColor).lerp(toColor, pose.paintBlend);
    for (let i = 0; i < paintableMats.length; i++) {
      const m = paintableMats[i];
      m.color.copy(mixedColor);
      m.emissive.copy(mixedColor);
      m.emissiveIntensity = pose.showcase ? 0.24 : pose.spraying ? 0.20 : 0.14;
    }

    for (let i = 0; i < arches.length; i++) {
      const a = arches[i];
      const active = a.stationIndex === pose.activeStationIndex;
      if (active && pose.spraying) {
        a.ledMat.emissiveIntensity = 1.4 + Math.sin(clockSec * 16) * 0.5;
        a.sprayCurtainMat.opacity = 0.28 + Math.sin(clockSec * 12 + i) * 0.1;
        a.exitPadMat.emissiveIntensity = 0.85;
      } else if (active && pose.showcase) {
        a.ledMat.emissiveIntensity = 1.15 + Math.sin(clockSec * 6) * 0.25;
        a.sprayCurtainMat.opacity = 0.05;
        a.exitPadMat.emissiveIntensity = 1.05;
      } else {
        a.ledMat.emissiveIntensity = 0.65;
        a.sprayCurtainMat.opacity = 0.04;
        a.exitPadMat.emissiveIntensity = 0.22;
      }
    }

    if (pose.spraying) {
      spawnAccum += dt;
      if (spawnAccum >= 0.045) {
        spawnAccum = 0;
        const st = plan.stations[pose.activeStationIndex];
        spawnSprayDroplets(st.x, gy, st.z, st.headingRad, pose.toHex, 3);
      }
    }

    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      if (!d.mesh.visible) continue;
      d.life += dt;
      if (d.life >= d.maxLife || d.mesh.position.y < currentGroundY + 0.1) {
        d.mesh.visible = false;
        continue;
      }
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mat.opacity = 0.9 * (1 - d.life / d.maxLife);
    }
  };

  return {
    root,
    populateEpisode,
    updatePose,
    getActorWorldPos: () => hostWorldPos.clone(),
    dispose: clearStage,
  };
}
