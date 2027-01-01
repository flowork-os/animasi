import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch4PropsHost {
  update: (action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number, propColor?: string) => boolean;
  dispose: () => void;
}

function buildScarf(): { group: THREE.Group; mat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.78, emissive: '#9f1239', emissiveIntensity: 0.14 });
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 8, 18), mat);
  loop.rotation.x = Math.PI * 0.5;
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.045), mat);
  tail1.position.set(-0.07, -0.22, -0.14); tail1.rotation.z = 0.14;
  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.045), mat);
  tail2.position.set(0.08, -0.18, -0.14); tail2.rotation.z = -0.12;
  group.add(loop, tail1, tail2);
  return { group, mat };
}

function buildPicnicKit(): THREE.Group {
  const group = new THREE.Group();
  const matA = new THREE.MeshStandardMaterial({ color: '#fecdd3', roughness: 0.88 });
  const matB = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.88 });
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.025, 1.95), matA);
  blanket.position.y = 0.015;
  group.add(blanket);
  for (let i = -2; i <= 2; i += 2) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 1.95), matB);
    stripe.position.set(i * 0.22, 0.016, 0);
    group.add(stripe);
  }
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.30), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.8 }));
  basket.position.set(-0.18, 0.15, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }));
  handle.position.set(-0.18, 0.28, 0);
  const cupMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.09, 10), cupMat);
  cup1.position.set(0.12, 0.065, 0.24);
  const cup2 = cup1.clone(); cup2.position.z = -0.24;
  group.add(basket, handle, cup1, cup2);
  return group;
}

function buildBirthdayKit(): { group: THREE.Group; flames: THREE.Mesh[]; smoke: THREE.Mesh[]; light: THREE.PointLight } {
  const group = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 16), standMat);
  base.position.y = 0.025;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.72, 12), standMat);
  pole.position.y = 0.39;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.045, 16), standMat);
  top.position.y = 0.76;
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 16), new THREE.MeshStandardMaterial({ color: '#fbcfe8', roughness: 0.55 }));
  cake.position.y = 0.86;
  const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.45 }));
  icing.position.y = 0.94;
  group.add(base, pole, top);
  const candleMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.45, depthWrite: false });
  const flames: THREE.Mesh[] = [];
  const smoke: THREE.Mesh[] = [];
  for (let i = -1; i <= 1; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), candleMat);
    c.position.set(i * 0.065, 1.03, 0);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.085, 8), flameMat);
    f.position.set(i * 0.065, 1.14, 0);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), smokeMat);
    s.position.set(i * 0.065, 1.15, 0);
    group.add(c, f, s);
    flames.push(f); smoke.push(s);
  }
  const light = new THREE.PointLight('#fbbf24', 5.0, 6.0);
  light.position.y = 1.25;
  group.add(cake, icing, light);
  return { group, flames, smoke, light };
}

/**
 * Modular Batch 4 duo-memory prop bundle: duo_share_scarf, duo_picnic, duo_birthday.
 */
export function createDuoBatch4Props(root: THREE.Group): DuoBatch4PropsHost {
  const scarf = buildScarf();
  const picnic = buildPicnicKit();
  const bday = buildBirthdayKit();
  root.add(scarf.group, picnic, bday.group);

  const update = (action: VClipAction, _sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number, propColor?: string): boolean => {
    scarf.group.visible = false; picnic.visible = false; bday.group.visible = false;
    const sy = anchors.sidewalkY;
    const ax = anchors.actorOrigin.x;

    if (action === 'duo_share_scarf') {
      scarf.mat.color.set(propColor || '#e11d48');
      const p = Math.min(1, Math.max(0, (lt - 0.35) / 1.1));
      scarf.group.visible = true;
      // Moves smoothly from giver (-0.36) onto receiver neck (+0.42), camera-readable offset
      scarf.group.position.set(ax - 0.04 * (1 - p), sy + 1.22 + Math.sin(p * Math.PI) * 0.16, -0.22 + p * 0.64);
      scarf.group.rotation.set(0.18 * (1 - p), 0, 0);
      return true;
    }
    if (action === 'duo_picnic') {
      picnic.visible = true;
      picnic.position.set(ax, sy, 0);
      return true;
    }
    if (action === 'duo_birthday') {
      const blown = lt >= 1.75;
      bday.group.visible = true;
      bday.group.position.set(ax - 0.18, sy, 0);
      bday.flames.forEach((f, i) => {
        f.visible = !blown;
        if (!blown) f.scale.set(1, 0.85 + Math.sin(timeSec * 14 + i) * 0.25, 1);
      });
      bday.light.intensity = blown ? 0 : 4.8 + Math.sin(timeSec * 16) * 1.2;
      bday.smoke.forEach((s, i) => {
        const age = blown ? lt - 1.75 : -1;
        s.visible = age >= 0 && age < 2.8;
        if (s.visible) {
          s.position.set((i - 1) * 0.065 + Math.sin(age * 2 + i) * 0.04, 1.16 + age * 0.28, 0);
          s.scale.setScalar(0.8 + age * 0.85);
        }
      });
      return true;
    }
    return false;
  };

  return { update, dispose: () => { disposeObject3D(scarf.group); disposeObject3D(picnic); disposeObject3D(bday.group); } };
}
