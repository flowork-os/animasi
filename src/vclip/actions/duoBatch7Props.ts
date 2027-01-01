import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch7PropsHost {
  update: (
    action: VClipAction,
    sitX: number,
    anchors: VClipStageAnchors,
    timeSec: number,
    lt: number,
    propColor?: string,
    vehicleColor?: string,
  ) => boolean;
  dispose: () => void;
}

function buildConvertibleKit(): { group: THREE.Group; paintMat: THREE.MeshStandardMaterial; wheels: THREE.Mesh[] } {
  const group = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.32, metalness: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42, roughness: 0.1 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.25 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.36, 1.56), paintMat);
  chassis.position.set(0, 0.46, 0);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 1.50), paintMat);
  hood.position.set(-1.02, 0.70, 0);
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 1.50), paintMat);
  trunk.position.set(1.16, 0.70, 0);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 0.08), paintMat);
  sideL.position.set(0.12, 0.68, 0.74);
  const sideR = sideL.clone(); sideR.position.z = -0.74;
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.48), glass);
  wind.position.set(-0.56, 1.02, 0); wind.rotation.z = 0.38;
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 16), dark);
  steer.position.set(-0.38, 0.90, -0.34); steer.rotation.y = Math.PI * 0.5; steer.rotation.x = 0.32;
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.5 });
  const hlL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lampMat); hlL.position.set(-1.58, 0.56, 0.52);
  const hlR = hlL.clone(); hlR.position.z = -0.52;
  const tailMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.4 });
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.28), tailMat); tlL.position.set(1.58, 0.58, 0.52);
  const tlR = tlL.clone(); tlR.position.z = -0.52;
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [[-0.98, 0.80], [-0.98, -0.80], [0.98, 0.80], [0.98, -0.80]]) {
    const w = new THREE.Mesh(wheelGeo, dark);
    w.rotation.x = Math.PI * 0.5; w.position.set(wx, 0.32, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 10), chrome);
    w.add(hub);
    group.add(w); wheels.push(w);
  }
  group.add(chassis, hood, trunk, sideL, sideR, wind, steer, hlL, hlR, tlL, tlR);
  return { group, paintMat, wheels };
}

function buildTrainKit(): { group: THREE.Group; seatMat: THREE.MeshStandardMaterial; poles: THREE.Mesh[] } {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.82 });
  const winMat = new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.1), wallMat); backWall.position.set(-0.35, 0.42, -1.25);
  const topWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 0.1), wallMat); topWall.position.set(-0.35, 2.25, -1.25);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.14), wallMat); sideL.position.set(-1.62, 1.2, -1.25);
  const sideR = sideL.clone(); sideR.position.x = 0.92;
  const sunWin = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 1.38), winMat); sunWin.position.set(-0.35, 1.48, -1.28);
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 1.82), seatMat); seatBase.position.set(0.02, 0.24, -0.35);
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 1.82), seatMat); seatBack.position.set(0.32, 0.68, -0.35);
  const poleMat = new THREE.MeshBasicMaterial({ color: '#451a03' });
  const poles = [0, 1].map(() => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.04), poleMat);
    p.position.set(0, 1.48, -1.26);
    group.add(p);
    return p;
  });
  group.add(backWall, topWall, sideL, sideR, sunWin, seatBase, seatBack);
  return { group, seatMat, poles };
}

function buildFerrisKit(): { group: THREE.Group; wheel: THREE.Group; gondolas: THREE.Mesh[]; accentMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.42, emissive: '#ec4899', emissiveIntensity: 0.28 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.5, roughness: 0.45 });
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.75, 0.12), legMat); legL.position.set(-0.55, 1.25, -0.1); legL.rotation.z = -0.24;
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.75, 0.12), legMat); legR.position.set(0.55, 1.25, -0.1); legR.rotation.z = 0.24;

  const wheel = new THREE.Group(); wheel.position.set(0, 2.55, -0.2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.075, 8, 24), accentMat);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const gondolas: THREE.Mesh[] = [];
  const colors = ['#38bdf8', '#fbbf24', '#fb7185', '#4ade80'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.96, 0.035), legMat);
    spoke.rotation.z = a;
    if (i < 4) wheel.add(spoke);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), bulbMat);
    bulb.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0.08);
    wheel.add(bulb);
    const gond = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.30, 0.28),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.45 }),
    );
    gond.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0.12);
    wheel.add(gond);
    gondolas.push(gond);
  }
  wheel.add(rim);
  group.add(legL, legR, wheel);
  group.position.set(0, 0, -1.95);
  return { group, wheel, gondolas, accentMat };
}

/**
 * Modular Batch 7 duo-memory prop bundle: duo_road_trip, duo_train_ride, duo_amusement_park.
 */
export function createDuoBatch7Props(root: THREE.Group): DuoBatch7PropsHost {
  const car = buildConvertibleKit();
  const train = buildTrainKit();
  const ferris = buildFerrisKit();
  root.add(car.group, train.group, ferris.group);

  const update = (
    action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, _lt: number,
    propColor?: string, vehicleColor?: string,
  ): boolean => {
    car.group.visible = false; train.group.visible = false; ferris.group.visible = false;
    const sy = anchors.sidewalkY;
    const ax = anchors.actorOrigin.x;

    if (action === 'duo_road_trip') {
      car.paintMat.color.set(vehicleColor || '#2563eb');
      car.group.visible = true;
      car.group.position.set(ax, sy + Math.sin(timeSec * 18) * 0.008, 0);
      for (const w of car.wheels) w.rotation.y = timeSec * 14;
      return true;
    }
    if (action === 'duo_train_ride') {
      train.seatMat.color.set(propColor || '#b45309');
      train.group.visible = true;
      train.group.position.set(sitX, sy, 0);
      train.poles.forEach((p, i) => {
        const px = (((timeSec * 3.8 + i * 1.3) % 2.6) - 1.3);
        p.position.x = -0.35 - px;
      });
      return true;
    }
    if (action === 'duo_amusement_park') {
      ferris.accentMat.color.set(propColor || '#f472b6');
      ferris.group.visible = true;
      ferris.group.position.set(ax, sy, -1.95);
      ferris.wheel.rotation.z = timeSec * 0.34;
      for (const g of ferris.gondolas) g.rotation.z = -ferris.wheel.rotation.z;
      return true;
    }
    return false;
  };

  return { update, dispose: () => { disposeObject3D(car.group); disposeObject3D(train.group); disposeObject3D(ferris.group); } };
}
