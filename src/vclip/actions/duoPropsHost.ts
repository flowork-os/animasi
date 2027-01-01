import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import type { SceneObject } from '../../sim/types.ts';
import { buildSceneObjectRig } from '../../engine/models.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { createDuoBatch3Props } from './duoBatch3Props.ts';
import { createDuoBatch4Props } from './duoBatch4Props.ts';
import { createDuoBatch5Props } from './duoBatch5Props.ts';
import { createDuoBatch6Props } from './duoBatch6Props.ts';
import { createDuoBatch7Props } from './duoBatch7Props.ts';
import { createDuoBatch8Props } from './duoBatch8Props.ts';
import { createDuoBatch9AProps } from './duoBatch9AProps.ts';
import { createDuoBatch9BProps } from './duoBatch9BProps.ts';
import { createDuoBatch10Props } from './duoBatch10Props.ts';
import { createDuoMusicProps } from './duoMusicProps.ts';
import type { VClipAudioBandsFrame } from '../../sim/vclip/types.ts';

export interface VClipDuoPropsHost {
  update: (
    action: VClipAction,
    sitX: number,
    anchors: VClipStageAnchors,
    timeSec: number,
    visible: boolean,
    propColor?: string,
    vehicleColor?: string,
    localSec?: number,
    bands?: VClipAudioBandsFrame,
    beat?: number,
  ) => void;
  dispose: () => void;
}

function buildSharedUmbrella(): { group: THREE.Group; canopyMat: THREE.MeshPhysicalMaterial } {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25, metalness: 0.8 });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd', transparent: true, opacity: 0.66, roughness: 0.14, side: THREE.DoubleSide,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.44, 8), metal);
  shaft.position.y = 1.40;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.88, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), canopyMat);
  dome.position.y = 1.58;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.022, 0.12, 8), metal);
  tip.position.y = 2.48;
  group.add(shaft, dome, tip);
  return { group, canopyMat };
}

function buildCinemaKit(): { group: THREE.Group; screenMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.05, roughness: 0.25,
  });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 3.85), frameMat);
  frame.position.set(-2.9, 1.85, -0.35);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.05, 3.55), screenMat);
  screen.position.set(-2.83, 1.85, -0.35);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.18, 10), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 }));
  bucket.position.set(-0.22, 0.72, -0.35);
  const corn = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.8 }));
  corn.scale.set(1, 0.55, 1);
  corn.position.set(-0.22, 0.82, -0.35);
  group.add(frame, screen, bucket, corn);
  return { group, screenMat };
}

function buildHorseKit(): { group: THREE.Group; legs: THREE.Object3D[] } {
  const group = new THREE.Group();
  const legs: THREE.Object3D[] = [];
  const obj: SceneObject = {
    id: 'vclip_duo_horse', assetId: 'horse', name: 'Kuda', category: 'hewan', kind: 'animal',
    position: { x: 0, y: 0, z: 0 }, rotationY: 0, scale: 1, color: '#6d3b1d',
    halfExtents: { x: 0.45, y: 0.9, z: 1.1 }, isSolid: false, physicsMode: 'static',
    interaction: 'decor', mass: 380, maxSpeed: 0, motionPreset: 'idle', waypointIds: [], tags: ['vclip_horse'],
  };
  try {
    const built = buildSceneObjectRig(obj);
    built.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(built.root);
    const size = new THREE.Vector3(); box.getSize(size);
    const s = Math.min(1.35, 2.05 / Math.max(size.z, size.x, 0.5));
    built.root.scale.setScalar(s); built.root.position.y = -box.min.y * s;
    built.root.traverse((ch) => { if (/leg|hoof|kaki/i.test(ch.name)) legs.push(ch); });
    group.add(built.root);
  } catch {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.95, 8, 12), new THREE.MeshStandardMaterial({ color: '#6d3b1d', roughness: 0.72 }));
    body.rotation.x = Math.PI * 0.5; body.position.set(0, 0.96, 0); group.add(body);
  }
  const leather = new THREE.MeshStandardMaterial({ color: '#3b1e0f', roughness: 0.65, metalness: 0.08 });
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.78), leather); saddle.position.set(0, 1.24, 0.05);
  const reinL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), leather);
  reinL.position.set(-0.2, 1.38, -0.45); reinL.rotation.x = Math.PI * 0.42;
  const reinR = reinL.clone(); reinR.position.x = 0.2;
  group.add(saddle, reinL, reinR); group.rotation.y = Math.PI * 0.5;
  return { group, legs };
}

function buildMotorKit(): { group: THREE.Group; paintMat: THREE.MeshStandardMaterial; wheels: THREE.Mesh[] } {
  const group = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.32, metalness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.62, metalness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.2, metalness: 0.85 });

  const makeWheel = (wx: number) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 10, 20), tireMat);
    w.position.set(wx, 0.4, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), chrome);
    hub.rotation.x = Math.PI * 0.5;
    w.add(hub);
    group.add(w);
    return w;
  };
  const frontW = makeWheel(-0.82);
  const rearW = makeWheel(0.78);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.28), dark);
  frame.position.set(0.02, 0.56, 0);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.36), paintMat);
  tank.position.set(-0.26, 0.84, 0);
  tank.rotation.z = -0.14;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.34), new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.88 }));
  seat.position.set(0.28, 0.78, 0);
  const tailFairing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.32), paintMat);
  tailFairing.position.set(0.82, 0.82, 0);
  tailFairing.rotation.z = 0.2;
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.24), chrome);
  fork.position.set(-0.68, 0.72, 0);
  fork.rotation.z = -0.32;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8), chrome);
  bar.rotation.x = Math.PI * 0.5;
  bar.position.set(-0.56, 1.06, 0);
  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.6 }),
  );
  headlight.position.set(-0.82, 0.86, 0);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 10), chrome);
  exhaust.rotation.z = Math.PI * 0.5;
  exhaust.position.set(0.55, 0.44, 0.21);
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.08, 0.2),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.4 }),
  );
  tailLight.position.set(1.0, 0.82, 0);

  group.add(frame, tank, seat, tailFairing, fork, bar, headlight, exhaust, tailLight);
  return { group, paintMat, wheels: [frontW, rearW] };
}

/**
 * Disposable 3D prop overlay host for memory_duo interludes.
 */
export function createDuoPropsHost(scene: THREE.Scene): VClipDuoPropsHost {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const umbrella = buildSharedUmbrella();
  const cinema = buildCinemaKit();
  const horse = buildHorseKit();
  const motor = buildMotorKit();
  root.add(umbrella.group, cinema.group, horse.group, motor.group);
  const batch3 = createDuoBatch3Props(root);
  const batch4 = createDuoBatch4Props(root);
  const batch5 = createDuoBatch5Props(root);
  const batch6 = createDuoBatch6Props(root);
  const batch7 = createDuoBatch7Props(root);
  const batch8 = createDuoBatch8Props(root);
  const batch9A = createDuoBatch9AProps(root);
  const batch9B = createDuoBatch9BProps(root);
  const batch10 = createDuoBatch10Props(root);
  const music = createDuoMusicProps(root);

  const update = (
    action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, visible: boolean,
    propColor?: string, vehicleColor?: string, localSec?: number, bands?: VClipAudioBandsFrame, beat = 0,
  ) => {
    umbrella.group.visible = false;
    cinema.group.visible = false;
    horse.group.visible = false;
    motor.group.visible = false;
    root.visible = visible;
    if (!visible) return;
    const sy = anchors.sidewalkY;
    const lt = Math.max(0, localSec ?? timeSec);

    if (action === 'duo_umbrella') {
      umbrella.canopyMat.color.set(propColor || '#bae6fd');
      umbrella.group.visible = true;
      umbrella.group.position.set(anchors.actorOrigin.x, sy, 0);
      umbrella.group.rotation.set(0.08 + Math.sin(timeSec * 1.4) * 0.03, 0, -0.05);
    } else if (action === 'duo_cinema') {
      cinema.group.visible = true;
      cinema.group.position.set(sitX, sy, 0);
      const flicker = 0.88 + Math.sin(timeSec * 2.4) * 0.22 + Math.sin(timeSec * 5.7) * 0.08;
      cinema.screenMat.emissiveIntensity = Math.max(0.5, flicker);
    } else if (action === 'duo_horse_ride') {
      const g = Math.sin(timeSec * 5.2);
      horse.group.visible = true;
      horse.group.position.set(anchors.actorOrigin.x, sy + g * 0.035, 0.02);
      horse.group.rotation.set(0, Math.PI * 0.5, g * 0.03);
      horse.legs.forEach((leg, i) => {
        const phase = i < 2 ? 0 : Math.PI;
        leg.rotation.x = Math.sin(timeSec * 6.5 + phase + (i % 2) * 0.5) * 0.42;
      });
    } else if (action === 'duo_motor_ride') {
      const vib = Math.sin(timeSec * 22) * 0.008;
      motor.paintMat.color.set(vehicleColor || '#e11d48');
      motor.group.visible = true;
      motor.group.position.set(anchors.actorOrigin.x, sy + vib, 0.02);
      motor.group.rotation.set(0, 0, Math.sin(timeSec * 2.2) * 0.025);
      for (const w of motor.wheels) w.rotation.z = timeSec * 16;
    }
    batch3.update(action, sitX, anchors, timeSec, lt);
    batch4.update(action, sitX, anchors, timeSec, lt, propColor);
    batch5.update(action, sitX, anchors, timeSec, lt, propColor);
    batch6.update(action, sitX, anchors, timeSec, lt, propColor);
    batch7.update(action, sitX, anchors, timeSec, lt, propColor, vehicleColor);
    batch8.update(action, anchors, propColor);
    batch9A.update(action, anchors, timeSec, propColor, vehicleColor);
    batch9B.update(action, anchors, timeSec, lt, propColor);
    batch10.update(action, anchors, timeSec, lt, propColor);
    music.update(action, anchors, timeSec, propColor, bands, beat);
  };

  return {
    update,
    dispose: () => {
      batch3.dispose(); batch4.dispose(); batch5.dispose(); batch6.dispose(); batch7.dispose(); batch8.dispose();
      batch9A.dispose(); batch9B.dispose(); batch10.dispose(); music.dispose();
      disposeObject3D(umbrella.group);
      disposeObject3D(cinema.group);
      disposeObject3D(horse.group);
      disposeObject3D(motor.group);
      scene.remove(root);
    },
  };
}
