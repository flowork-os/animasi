import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 27,
  id: 'lion',
  name: 'Singa',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#d97706',
  defaultScale: 1,
  halfExtents: { x: 0.45, y: 0.78, z: 1.05 },
  mass: 190,
  maxSpeed: 8.5,
  tags: ['hewan', 'singa', 'liar', 'raja'],
  description:
    'Singa jantan gagah bersurai lebat cokelat tua, moncong tegas, cakar kuat, dan ekor panjang berjumbai.',
  build3D({ rig, bodyGroup, paintMat }) {
    const maneMat = mat('#78350f', 0.92, 0.02);
    const bellyMat = mat('#fde68a', 0.88, 0.0);
    const noseMat = mat('#1c1917', 0.38, 0.1);
    const eyeMat = mat('#facc15', 0.18, 0.1);
    const pupilMat = mat('#020617', 0.12, 0.1);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.86, 0);

    const barrel = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.84, 8, 14), paintMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.scale.set(0.95, 1.0, 0.96);
    torsoGroup.add(barrel);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bellyMat);
    belly.scale.set(0.88, 0.65, 1.7);
    belly.position.set(0, -0.16, 0);
    torsoGroup.add(belly);

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.14, -0.62);

    // Sculpted majestic lion mane
    const mane = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 12), maneMat));
    mane.scale.set(1.06, 1.08, 0.82);
    mane.position.set(0, 0.08, -0.05);
    headPivot.add(mane);

    const skull = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.34), paintMat));
    skull.position.set(0, 0.07, -0.2);
    headPivot.add(skull);

    const muzzle = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), bellyMat));
    muzzle.position.set(0, -0.02, -0.39);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), noseMat);
    nose.scale.set(1.25, 0.8, 0.9);
    nose.position.set(0, 0.04, -0.48);
    headPivot.add(nose);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
      eye.position.set(s * 0.11, 0.14, -0.35);
      headPivot.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), pupilMat);
      pupil.position.set(s * 0.115, 0.14, -0.376);
      headPivot.add(pupil);

      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.2, 0.3, -0.1);
      const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), paintMat));
      ear.scale.set(1.0, 1.0, 0.5);
      earPivot.add(ear);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.12, 0.66);
    const shaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.64, 8), paintMat));
    shaft.position.set(0, -0.22, 0.14);
    shaft.rotation.x = -0.48;
    tailPivot.add(shaft);
    const tuft = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 8), maneMat));
    tuft.scale.set(0.9, 1.35, 0.9);
    tuft.position.set(0, -0.5, 0.28);
    tailPivot.add(tuft);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    const legCoords: Array<[number, number]> = [
      [-0.22, -0.46],
      [0.22, -0.46],
      [-0.22, 0.46],
      [0.22, 0.46],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.62, lz);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.5, 10), paintMat));
      leg.position.y = -0.25;
      lp.add(leg);
      const paw = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 8), bellyMat));
      paw.scale.set(1.0, 0.55, 1.28);
      paw.position.set(0, -0.54, -0.03);
      lp.add(paw);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
