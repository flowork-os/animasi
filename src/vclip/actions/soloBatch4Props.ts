import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloBatch4PropsHost {
  update: (
    action: VClipAction, timeSec: number, lt: number, propColor: string | undefined,
    hasHand: boolean, localHand: THREE.Vector3,
  ) => boolean;
  dispose: () => void;
}

function buildPhotoFrame(): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.024), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.55 }));
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.028), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.78 }));
  const pic = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.032), new THREE.MeshStandardMaterial({ color: '#60a5fa', emissive: '#f59e0b', emissiveIntensity: 0.16, roughness: 0.45 }));
  g.add(frame, mat, pic);
  return g;
}

function buildTearLetterKit(): { whole: THREE.Mesh; leftHalf: THREE.Mesh; rightHalf: THREE.Mesh; scraps: THREE.Mesh[] } {
  const paperMat = new THREE.MeshStandardMaterial({ color: '#fef9e7', roughness: 0.82, emissive: '#fde68a', emissiveIntensity: 0.08, side: THREE.DoubleSide });
  const whole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.30, 0.014), paperMat);
  const leftHalf = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.30, 0.014), paperMat);
  const rightHalf = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.30, 0.014), paperMat);
  const scraps = Array.from({ length: 6 }, () => new THREE.Mesh(new THREE.PlaneGeometry(0.065, 0.055), paperMat));
  return { whole, leftHalf, rightHalf, scraps };
}

function buildWaterPlantKit(): { potGroup: THREE.Group; canGroup: THREE.Group; canMat: THREE.MeshStandardMaterial; drops: THREE.Mesh[] } {
  const potGroup = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 12), new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.78 }));
  pot.position.y = 0.14;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.03, 12), new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.95 }));
  soil.position.y = 0.27;
  const leafMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.52, emissive: '#15803d', emissiveIntensity: 0.12 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), leafMat);
    leaf.scale.set(1.3, 0.45, 0.75);
    leaf.position.set(Math.cos(a) * 0.1, 0.4 + (i % 2) * 0.08, Math.sin(a) * 0.1);
    leaf.rotation.set(0.3, a, -0.35);
    potGroup.add(leaf);
  }
  const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: '#fb7185', emissive: '#f43f5e', emissiveIntensity: 0.22 }));
  bloom.position.set(0, 0.56, 0);
  potGroup.add(pot, soil, bloom);
  potGroup.position.set(-0.08, 0, 0.62);

  const canGroup = new THREE.Group();
  const canMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.28 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.18, 12), canMat);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.22, 8), canMat);
  spout.position.set(0, 0.02, 0.14); spout.rotation.x = 1.05;
  canGroup.add(body, spout);
  const drops = Array.from({ length: 4 }, () => new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 6, 6),
    new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.85 }),
  ));
  return { potGroup, canGroup, canMat, drops };
}

function buildHeadphones(): { group: THREE.Group; bandMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const bandMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.3 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 8, 18, Math.PI), bandMat);
  band.position.y = 0.04;
  const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.055, 12), bandMat);
  cupL.rotation.z = Math.PI * 0.5; cupL.position.set(0.19, 0.02, 0);
  const padL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 12), cushionMat);
  padL.rotation.z = Math.PI * 0.5; padL.position.set(0.165, 0.02, 0);
  const cupR = cupL.clone(); cupR.position.x = -0.19;
  const padR = padL.clone(); padR.position.x = -0.165;
  group.add(band, cupL, padL, cupR, padR);
  return { group, bandMat };
}

function buildSparkler(): { group: THREE.Group; sparks: THREE.Mesh[]; light: THREE.PointLight } {
  const group = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 6), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.7, roughness: 0.3 }));
  stick.position.y = 0.21;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
  core.position.y = 0.43;
  const light = new THREE.PointLight('#fde047', 4.5, 5.5);
  light.position.y = 0.43;
  const sparks = Array.from({ length: 8 }, (_, i) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#fde047' : '#fb923c' }));
    group.add(s);
    return s;
  });
  group.add(stick, core, light);
  return { group, sparks, light };
}

/**
 * Modular Batch 4 solo-memory prop bundle: look_photo, tear_letter, water_plant, listen_headphones, hold_sparkler.
 */
export function createSoloBatch4Props(root: THREE.Group): SoloBatch4PropsHost {
  const photo = buildPhotoFrame();
  const tear = buildTearLetterKit();
  const plant = buildWaterPlantKit();
  const hp = buildHeadphones();
  const sparkler = buildSparkler();
  const objs: THREE.Object3D[] = [photo, tear.whole, tear.leftHalf, tear.rightHalf, ...tear.scraps, plant.potGroup, plant.canGroup, ...plant.drops, hp.group, sparkler.group];
  root.add(...objs);

  const update = (action: VClipAction, timeSec: number, lt: number, propColor: string | undefined, hasHand: boolean, localHand: THREE.Vector3): boolean => {
    for (const o of objs) o.visible = false;
    if (action === 'look_photo') {
      const tuck = Math.min(1, Math.max(0, (lt - 2.3) / 0.9));
      photo.visible = true;
      photo.position.set(-0.08, 1.24 - tuck * 0.14 + Math.sin(timeSec * 1.8) * 0.012, 0.44 - tuck * 0.16);
      photo.rotation.set(-0.22 + tuck * 0.25, -0.12, 0);
      return true;
    }
    if (action === 'tear_letter') {
      if (lt < 0.7) {
        tear.whole.visible = true; tear.whole.position.set(-0.04, 1.22, 0.42); tear.whole.rotation.set(-0.2, 0, 0);
      } else {
        const rip = Math.min(1, (lt - 0.7) / 0.55);
        const fall = Math.max(0, lt - 1.25);
        tear.leftHalf.visible = true; tear.rightHalf.visible = true;
        tear.leftHalf.position.set(-0.1 - rip * 0.22, Math.max(0.06, 1.22 - fall * 0.65), 0.42);
        tear.rightHalf.position.set(0.06 + rip * 0.22, Math.max(0.06, 1.22 - fall * 0.62), 0.42);
        tear.leftHalf.rotation.set(fall * 1.4, 0, 0.2 + rip * 0.65);
        tear.rightHalf.rotation.set(-fall * 1.2, 0, -0.2 - rip * 0.65);
        tear.scraps.forEach((s, i) => {
          s.visible = true;
          const tFall = Math.max(0, lt - 0.85 - i * 0.08);
          const ang = (i / tear.scraps.length) * Math.PI * 2;
          s.position.set(Math.cos(ang) * (0.14 + tFall * 0.24), Math.max(0.03, 1.18 - tFall * 0.52), 0.42 + Math.sin(ang) * (0.08 + tFall * 0.16));
          s.rotation.set(tFall * 3.1 + i, tFall * 2.2, i * 0.9);
        });
      }
      return true;
    }
    if (action === 'water_plant') {
      plant.canMat.color.set(propColor || '#38bdf8');
      plant.potGroup.visible = true; plant.canGroup.visible = true;
      plant.canGroup.position.set(-0.08, 0.96 + Math.sin(timeSec * 1.45) * 0.04, 0.36);
      plant.canGroup.rotation.set(0.45 + Math.sin(timeSec * 1.45) * 0.12, 0, 0);
      plant.drops.forEach((d, i) => {
        const p = (timeSec * 1.85 + i * 0.25) % 1;
        d.visible = true; d.position.set(-0.08 + Math.sin(i * 2.1) * 0.03, 0.84 - p * 0.42, 0.58);
      });
      return true;
    }
    if (action === 'listen_headphones') {
      hp.bandMat.color.set(propColor || '#38bdf8');
      hp.group.visible = true;
      hp.group.position.set(0, 1.50 + Math.sin(timeSec * 3.5) * 0.012, 0.02);
      hp.group.rotation.set(-0.06 + Math.sin(timeSec * 3.5) * 0.07, 0, -Math.sin(timeSec * 1.75) * 0.08);
      return true;
    }
    if (action === 'hold_sparkler') {
      sparkler.group.visible = true;
      if (hasHand) sparkler.group.position.set(localHand.x - 0.06, localHand.y + 0.04, localHand.z + 0.08);
      else sparkler.group.position.set(0.24, 1.24, 0.38);
      sparkler.group.rotation.set(0.42, 0, -0.32);
      sparkler.light.intensity = 4.6 + Math.sin(timeSec * 28) * 1.6;
      sparkler.sparks.forEach((s, i) => {
        const p = (timeSec * 3.4 + i * 0.125) % 1;
        const a = i * 2.399 + timeSec * 4.5;
        const r = 0.04 + p * 0.30;
        s.position.set(Math.cos(a) * r, 0.43 + Math.sin(a * 0.8) * r * 0.85 - p * p * 0.1, Math.sin(a) * r);
        s.scale.setScalar(1.55 - p * 1.0);
      });
      return true;
    }
    return false;
  };

  return { update, dispose: () => { objs.forEach(disposeObject3D); } };
}
