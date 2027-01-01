import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloBatch6PropsHost {
  update: (action: VClipAction, timeSec: number, lt: number, propColor: string | undefined, hasHand: boolean, localHand: THREE.Vector3) => boolean;
  dispose: () => void;
}

function buildTable(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#5c3d28', roughness: 0.72 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.46), wood); top.position.set(0, 0.72, 0.48);
  const legGeo = new THREE.BoxGeometry(0.045, 0.72, 0.045);
  for (const [lx, lz] of [[-0.39, 0.3], [0.39, 0.3], [-0.39, 0.65], [0.39, 0.65]]) {
    const leg = new THREE.Mesh(legGeo, wood); leg.position.set(lx, 0.36, lz); g.add(leg);
  }
  g.add(top);
  return g;
}

function buildMirror(): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.58, 0.07), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.52 }));
  frame.position.set(0, 0.92, 0.64);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.44, 0.082), new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#93c5fd', emissiveIntensity: 0.28, metalness: 0.85, roughness: 0.14 }));
  glass.position.set(0, 0.92, 0.64);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.34), new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 }));
  base.position.set(0, 0.03, 0.64);
  g.add(frame, glass, base);
  return g;
}

function buildDoorKit(): { frame: THREE.Group; hinge: THREE.Group; panelMat: THREE.MeshStandardMaterial } {
  const frame = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, 0.12), trim); l.position.set(-0.48, 0.99, -0.45);
  const r = l.clone(); r.position.x = 0.48;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.09, 0.12), trim); top.position.set(0, 1.98, -0.45);
  frame.add(l, r, top);

  const hinge = new THREE.Group(); hinge.position.set(-0.44, 0, -0.45);
  const panelMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.62 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.92, 0.055), panelMat); panel.position.set(0.44, 0.96, 0);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 }));
  knob.position.set(0.76, 0.96, 0.055);
  const knobB = knob.clone(); knobB.position.z = -0.055;
  hinge.add(panel, knob, knobB);
  return { frame, hinge, panelMat };
}

function buildRingBox(): { group: THREE.Group; boxMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.6 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.14), boxMat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 16), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.92, roughness: 0.16, emissive: '#f59e0b', emissiveIntensity: 0.22 }));
  ring.position.y = 0.085;
  group.add(box, ring);
  return { group, boxMat };
}

/**
 * Modular Batch 6 solo-memory prop bundle: sweep_desk, pound_table, look_mirror, close_door, place_ring.
 */
export function createSoloBatch6Props(root: THREE.Group): SoloBatch6PropsHost {
  const table = buildTable();
  const mugMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.12, 10), mugMat);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.16), new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.72 }));
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.28), new THREE.MeshStandardMaterial({ color: '#fef9e7', roughness: 0.85 }));
  const mirror = buildMirror();
  const door = buildDoorKit();
  const ringBox = buildRingBox();
  const objs: THREE.Object3D[] = [table, mug, book, paper, mirror, door.frame, door.hinge, ringBox.group];
  root.add(...objs);

  const update = (action: VClipAction, _timeSec: number, lt: number, propColor: string | undefined, _hasHand: boolean, _localHand: THREE.Vector3): boolean => {
    for (const o of objs) o.visible = false;
    if (action === 'sweep_desk') {
      mugMat.color.set(propColor || '#38bdf8');
      table.visible = true; mug.visible = true; book.visible = true; paper.visible = true;
      const fly = Math.min(1, Math.max(0, (lt - 0.45) / 0.65));
      mug.position.set(-0.18 + fly * 0.78, Math.max(0.06, 0.80 - fly * fly * 0.74), 0.48 + fly * 0.22);
      mug.rotation.set(fly * 1.4, 0, -fly * 1.5);
      book.position.set(0.08 + fly * 0.56, Math.max(0.03, 0.78 - fly * fly * 0.75), 0.5 + fly * 0.3);
      book.rotation.set(fly * 0.4, fly * 0.9, -fly * 0.5);
      paper.position.set(0.24 + fly * 0.46, Math.max(0.015, 0.76 - fly * 0.74), 0.46 + fly * 0.38);
      paper.rotation.set(fly * 0.2, fly * 1.4, 0);
      return true;
    }
    if (action === 'pound_table') {
      const hop = lt >= 0.65 && lt < 0.9 ? Math.sin(((lt - 0.65) / 0.25) * Math.PI) * 0.08 : 0;
      table.visible = true; book.visible = true; mug.visible = true;
      book.position.set(-0.18, 0.78 + hop, 0.48); book.rotation.set(0, 0.15, hop * 1.4);
      mug.position.set(0.26, 0.80 + hop * 0.8, 0.48); mug.rotation.set(0, 0, hop * 1.8);
      return true;
    }
    if (action === 'look_mirror') {
      mirror.visible = true; return true;
    }
    if (action === 'close_door') {
      door.panelMat.color.set(propColor || '#78350f');
      const shut = Math.min(1, Math.max(0, lt / 1.15));
      door.frame.visible = true; door.hinge.visible = true;
      door.hinge.rotation.y = (1 - shut) * 0.95;
      return true;
    }
    if (action === 'place_ring') {
      ringBox.boxMat.color.set(propColor || '#be123c');
      const p = Math.min(1, Math.max(0, lt / 1.15));
      table.visible = true; ringBox.group.visible = true;
      ringBox.group.position.set(-0.08, 1.08 - p * 0.29, 0.48);
      return true;
    }
    return false;
  };

  return { update, dispose: () => { objs.forEach(disposeObject3D); } };
}
