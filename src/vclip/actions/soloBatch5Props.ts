import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloBatch5PropsHost {
  update: (
    action: VClipAction, timeSec: number, lt: number, propColor: string | undefined,
    hasHand: boolean, localHand: THREE.Vector3,
  ) => boolean;
  dispose: () => void;
}

function buildRetroCamera(): { group: THREE.Group; trimMat: THREE.MeshStandardMaterial; flash: THREE.PointLight; halo: THREE.Mesh } {
  const group = new THREE.Group();
  const trimMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.48, metalness: 0.28 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.09), trimMat);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.085), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.72, roughness: 0.25 }));
  top.position.y = 0.085;
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 14), new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.3 }));
  lens.rotation.x = Math.PI * 0.5; lens.position.z = 0.07;
  const flash = new THREE.PointLight('#fef9c3', 0, 7.5);
  flash.position.set(0.06, 0.09, 0.18);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }));
  halo.position.set(0.06, 0.09, 0.16);
  group.add(body, top, lens, flash, halo);
  return { group, trimMat, flash, halo };
}

function buildEaselKit(): { group: THREE.Group; brush: THREE.Group; paintMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 });
  const legGeo = new THREE.BoxGeometry(0.045, 1.55, 0.045);
  const legL = new THREE.Mesh(legGeo, wood); legL.position.set(-0.24, 0.76, 0.88); legL.rotation.set(0.14, 0, -0.1);
  const legR = new THREE.Mesh(legGeo, wood); legR.position.set(0.24, 0.76, 0.88); legR.rotation.set(0.14, 0, 0.1);
  const legB = new THREE.Mesh(legGeo, wood); legB.position.set(0, 0.74, 1.16); legB.rotation.x = -0.32;
  const canvas = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.03), new THREE.MeshStandardMaterial({ color: '#fefce8', roughness: 0.72 }));
  canvas.position.set(0, 1.24, 0.82); canvas.rotation.x = -0.14;
  const sky = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.24, 0.044), new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.5 }));
  sky.position.set(0, 1.34, 0.82); sky.rotation.x = -0.14;
  const paintMat = new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.45 });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), paintMat);
  sun.position.set(0.12, 1.24, 0.80);
  const sunBack = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.046, 12), paintMat);
  sunBack.rotation.x = Math.PI * 0.5 - 0.14; sunBack.position.set(0.12, 1.24, 0.82);
  group.add(legL, legR, legB, canvas, sky, sun, sunBack);

  const brush = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.008, 0.28, 6), wood);
  handle.rotation.x = Math.PI * 0.5;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 6), paintMat);
  tip.rotation.x = Math.PI * 0.5; tip.position.z = 0.16;
  brush.add(handle, tip);
  return { group, brush, paintMat };
}

function buildSwingKit(): { frame: THREE.Group; seatPivot: THREE.Group } {
  const frame = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#5c3d28', roughness: 0.82 });
  const postGeo = new THREE.BoxGeometry(0.09, 2.55, 0.09);
  for (const [px, rz] of [[-0.92, -0.12], [0.92, 0.12]]) {
    const p1 = new THREE.Mesh(postGeo, wood); p1.position.set(px, 1.25, -0.34); p1.rotation.set(0.14, 0, rz);
    const p2 = new THREE.Mesh(postGeo, wood); p2.position.set(px, 1.25, 0.34); p2.rotation.set(-0.14, 0, rz);
    frame.add(p1, p2);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.11, 0.11), wood);
  bar.position.set(0, 2.48, 0);
  frame.add(bar);

  const seatPivot = new THREE.Group();
  seatPivot.position.set(0, 2.44, 0);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 });
  for (const rx of [-0.28, 0.28]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.88, 6), ropeMat);
    rope.position.set(rx, -0.94, 0);
    seatPivot.add(rope);
  }
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.32), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.7 }));
  plank.position.set(0, -1.88, 0);
  seatPivot.add(plank);
  return { frame, seatPivot };
}

function buildWristWatch(): { group: THREE.Group; strapMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const strapMat = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.65 });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 12), strapMat);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 14), new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#e0f2fe', emissiveIntensity: 0.28 }));
  face.rotation.x = Math.PI * 0.5; face.position.y = 0.058;
  group.add(strap, face);
  return { group, strapMat };
}

/**
 * Modular Batch 5 solo-memory prop bundle: take_photo, paint_canvas, sit_swing, check_watch.
 */
export function createSoloBatch5Props(root: THREE.Group): SoloBatch5PropsHost {
  const cam = buildRetroCamera();
  const easel = buildEaselKit();
  const swing = buildSwingKit();
  const watch = buildWristWatch();
  const objs: THREE.Object3D[] = [cam.group, easel.group, easel.brush, swing.frame, swing.seatPivot, watch.group];
  root.add(...objs);

  const update = (action: VClipAction, timeSec: number, lt: number, propColor: string | undefined, _hasHand: boolean, _localHand: THREE.Vector3): boolean => {
    for (const o of objs) o.visible = false;
    if (action === 'take_photo') {
      cam.trimMat.color.set(propColor || '#334155');
      const raise = Math.min(1, Math.max(0, lt / 0.7));
      const lower = Math.min(1, Math.max(0, (lt - 1.55) / 0.85));
      const flashPulse = lt >= 1.1 && lt <= 1.38 ? Math.sin(((lt - 1.1) / 0.28) * Math.PI) : 0;
      cam.group.visible = true;
      cam.group.position.set(0, 1.05 + raise * 0.42 - lower * 0.28, 0.34);
      cam.group.rotation.set(0.2 * lower, 0, 0);
      cam.flash.intensity = flashPulse * 14;
      (cam.halo.material as THREE.MeshBasicMaterial).opacity = flashPulse * 0.85;
      cam.halo.scale.setScalar(0.6 + flashPulse * 1.4);
      return true;
    }
    if (action === 'paint_canvas') {
      easel.paintMat.color.set(propColor || '#f43f5e');
      easel.group.visible = true; easel.brush.visible = true;
      const stroke = Math.sin(timeSec * 2.3);
      easel.brush.position.set(0.08 + stroke * 0.14, 1.24 + Math.cos(timeSec * 1.7) * 0.08, 0.64);
      easel.brush.rotation.set(-0.08, stroke * 0.15, 0);
      return true;
    }
    if (action === 'sit_swing') {
      const sw = Math.sin(timeSec * 1.55);
      swing.frame.visible = true; swing.seatPivot.visible = true;
      swing.seatPivot.rotation.x = -sw * 0.18;
      return true;
    }
    if (action === 'check_watch') {
      watch.strapMat.color.set(propColor || '#7c2d12');
      watch.group.visible = true;
      watch.group.position.set(-0.14, 1.22, 0.34);
      watch.group.rotation.set(-0.6, 0.25, 0.15);
      return true;
    }
    return false;
  };

  return { update, dispose: () => { objs.forEach(disposeObject3D); } };
}
