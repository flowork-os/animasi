import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 19,
  id: 'cat',
  name: 'Kucing',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#f59e0b',
  defaultScale: 1,
  halfExtents: { x: 0.22, y: 0.36, z: 0.48 },
  mass: 8,
  maxSpeed: 6.5,
  tags: ['hewan', 'kucing', 'peliharaan'],
  description:
    'Kucing belang oranye manis bertelinga lancip, kumis tipis, kerah lonceng biru, ekor panjang melengkung ke atas, serta langkah lincah.',
  build3D({ rig, bodyGroup, paintMat }) {
    const bellyMat = mat('#fef3c7', 0.9, 0.0);
    const stripeMat = mat('#b45309', 0.88, 0.02);
    const innerEarMat = mat('#fda4af', 0.72, 0.02);
    const noseMat = mat('#fb7185', 0.45, 0.05);
    const eyeMat = mat('#10b981', 0.16, 0.12);
    const pupilMat = mat('#0f172a', 0.12, 0.1);
    const collarMat = mat('#2563eb', 0.45, 0.15);
    const bellMat = mat('#facc15', 0.22, 0.85);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.42, 0);

    const body = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.38, 6, 12), paintMat));
    body.rotation.x = Math.PI / 2;
    body.scale.set(0.92, 1.0, 0.92);
    torsoGroup.add(body);

    const chest = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), bellyMat));
    chest.position.set(0, -0.02, -0.2);
    torsoGroup.add(chest);

    for (const sz of [-0.08, 0.08, 0.2]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.055), stripeMat);
      stripe.position.set(0, 0.115, sz);
      torsoGroup.add(stripe);
    }

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 14), collarMat);
    collar.position.set(0, 0.07, -0.26);
    collar.rotation.x = 0.52;
    torsoGroup.add(collar);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), bellMat);
    bell.position.set(0, -0.04, -0.32);
    torsoGroup.add(bell);

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.12, -0.28);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), paintMat));
    skull.position.set(0, 0.08, -0.1);
    skull.scale.set(1.06, 0.96, 0.98);
    headPivot.add(skull);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), bellyMat);
    muzzle.position.set(0, 0.035, -0.22);
    muzzle.scale.set(1.25, 0.8, 0.85);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), noseMat);
    nose.position.set(0, 0.06, -0.275);
    headPivot.add(nose);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
      eye.position.set(s * 0.07, 0.11, -0.22);
      headPivot.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), pupilMat);
      pupil.scale.set(0.7, 1.2, 1);
      pupil.position.set(s * 0.072, 0.11, -0.244);
      headPivot.add(pupil);

      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.095, 0.19, -0.09);
      const ear = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 6), paintMat));
      ear.position.y = 0.055;
      ear.rotation.z = s * -0.2;
      earPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.085, 6), innerEarMat);
      inner.position.set(0, 0.048, -0.02);
      inner.rotation.z = s * -0.2;
      earPivot.add(inner);
      headPivot.add(earPivot);

      for (const wy of [0.02, 0.05]) {
        const whisker = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.006, 0.006), mat('#f8fafc', 0.5, 0));
        whisker.position.set(s * 0.11, wy, -0.24);
        whisker.rotation.z = s * (wy > 0.03 ? 0.12 : -0.1);
        headPivot.add(whisker);
      }
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.06, 0.3);
    const tailLow = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 4, 8), paintMat));
    tailLow.position.set(0, 0.14, 0.08);
    tailLow.rotation.x = -0.5;
    tailPivot.add(tailLow);
    const tailTip = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), stripeMat));
    tailTip.position.set(0, 0.32, 0.14);
    tailTip.rotation.x = 0.2;
    tailPivot.add(tailTip);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    const legCoords: Array<[number, number]> = [
      [-0.1, -0.2],
      [0.1, -0.2],
      [-0.1, 0.2],
      [0.1, 0.2],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.3, lz);
      const leg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.2, 4, 8), paintMat));
      leg.position.y = -0.13;
      lp.add(leg);
      const paw = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), bellyMat));
      paw.scale.set(0.95, 0.58, 1.25);
      paw.position.set(0, -0.26, -0.02);
      lp.add(paw);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
