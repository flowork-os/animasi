import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface VClipDuoPropsHost {
  update: (action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, visible: boolean) => void;
  dispose: () => void;
}

function buildSharedUmbrella(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25, metalness: 0.8 });
  const canopy = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd', transparent: true, opacity: 0.48, roughness: 0.14, side: THREE.DoubleSide,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.38, 8), metal);
  shaft.position.y = 1.38;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.84, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), canopy);
  dome.position.y = 1.56;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.02, 0.12, 8), metal);
  tip.position.y = 2.42;
  g.add(shaft, dome, tip);
  return g;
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
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.075, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 }),
  );
  bucket.position.set(-0.22, 0.72, -0.35);
  const corn = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.8 }),
  );
  corn.scale.set(1, 0.55, 1);
  corn.position.set(-0.22, 0.82, -0.35);
  group.add(frame, screen, bucket, corn);
  return { group, screenMat };
}

function buildHorseKit(): { group: THREE.Group; legs: THREE.Mesh[] } {
  const group = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: '#6d3b1d', roughness: 0.72 });
  const mane = new THREE.MeshStandardMaterial({ color: '#1c120d', roughness: 0.85 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 1.52), coat);
  body.position.set(0, 0.92, 0.04);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.68, 0.34), coat);
  neck.position.set(0, 1.28, -0.68);
  neck.rotation.x = 0.42;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.54), coat);
  head.position.set(0, 1.56, -0.94);
  head.rotation.x = 0.18;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), mane);
  tail.position.set(0, 0.88, 0.86);
  tail.rotation.x = 0.32;
  const legGeo = new THREE.BoxGeometry(0.12, 0.78, 0.12);
  const coords: [number, number][] = [[-0.18, -0.52], [0.18, -0.52], [-0.18, 0.56], [0.18, 0.56]];
  const legs = coords.map(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, coat);
    leg.position.set(lx, 0.39, lz);
    group.add(leg);
    return leg;
  });
  group.add(body, neck, head, tail);
  group.rotation.y = Math.PI * 0.5;
  return { group, legs };
}

/**
 * Lightweight, disposable 3D prop overlay host for Fase 4 memory_duo interludes.
 */
export function createDuoPropsHost(scene: THREE.Scene): VClipDuoPropsHost {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const umbrella = buildSharedUmbrella();
  const cinema = buildCinemaKit();
  const horse = buildHorseKit();
  root.add(umbrella, cinema.group, horse.group);

  const update = (action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, visible: boolean) => {
    umbrella.visible = false;
    cinema.group.visible = false;
    horse.group.visible = false;
    root.visible = visible;
    if (!visible) return;
    const sy = anchors.sidewalkY;

    if (action === 'duo_umbrella') {
      umbrella.visible = true;
      umbrella.position.set(anchors.actorOrigin.x, sy, 0);
      umbrella.rotation.set(0.1 + Math.sin(timeSec * 1.4) * 0.03, 0, -0.05);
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
    }
  };

  return {
    update,
    dispose: () => {
      disposeObject3D(umbrella);
      disposeObject3D(cinema.group);
      disposeObject3D(horse.group);
      scene.remove(root);
    },
  };
}
