import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 26,
  id: 'frog',
  name: 'Katak',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#22c55e',
  defaultScale: 1,
  halfExtents: { x: 0.26, y: 0.28, z: 0.34 },
  mass: 2,
  maxSpeed: 5,
  tags: ['hewan', 'katak', 'kodok', 'air'],
  description:
    'Katak hijau ceria bermata bulat menonjol, perut krem cerah, kaki belakang panjang siap melompat.',
  build3D({ rig, bodyGroup, paintMat }) {
    const bellyMat = mat('#dcfce7', 0.72, 0.0);
    const spotMat = mat('#15803d', 0.65, 0.02);
    const eyeWhite = mat('#fef9c3', 0.22, 0.05);
    const pupilMat = mat('#0f172a', 0.12, 0.1);
    const cheekMat = mat('#fb7185', 0.6, 0.02);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.2, 0);

    const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), paintMat));
    body.scale.set(1.08, 0.68, 1.18);
    torsoGroup.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bellyMat);
    belly.scale.set(0.95, 0.56, 1.1);
    belly.position.set(0, -0.055, -0.04);
    torsoGroup.add(belly);

    for (const [sx, sz] of [[-0.08, 0.06], [0.09, -0.02], [0.02, 0.14]]) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), spotMat);
      spot.scale.set(1.0, 0.35, 1.0);
      spot.position.set(sx, 0.13, sz);
      torsoGroup.add(spot);
    }

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.06, -0.18);

    const jaw = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), paintMat));
    jaw.scale.set(1.18, 0.55, 0.9);
    jaw.position.set(0, 0.02, -0.06);
    headPivot.add(jaw);

    for (const s of [-1, 1]) {
      const eyeBump = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), paintMat));
      eyeBump.position.set(s * 0.1, 0.11, -0.06);
      headPivot.add(eyeBump);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeWhite);
      eye.position.set(s * 0.105, 0.12, -0.11);
      headPivot.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), pupilMat);
      pupil.position.set(s * 0.11, 0.125, -0.15);
      headPivot.add(pupil);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), cheekMat);
      cheek.scale.set(1, 0.55, 0.6);
      cheek.position.set(s * 0.14, 0.02, -0.12);
      headPivot.add(cheek);
    }
    torsoGroup.add(headPivot);

    bodyGroup.add(torsoGroup);

    // 4 frog limbs [FL, FR, BL, BR]
    const legCoords: Array<[number, number, boolean]> = [
      [-0.17, -0.14, false],
      [0.17, -0.14, false],
      [-0.2, 0.15, true],
      [0.2, 0.15, true],
    ];
    for (const [lx, lz, isBack] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, isBack ? 0.18 : 0.14, lz);
      if (isBack) {
        const thigh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 4, 8), spotMat));
        thigh.rotation.x = Math.PI / 2 - 0.35;
        thigh.position.set(lx < 0 ? -0.04 : 0.04, -0.02, 0.02);
        lp.add(thigh);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.18), paintMat);
        foot.position.set(lx < 0 ? -0.05 : 0.05, -0.16, -0.02);
        lp.add(foot);
      } else {
        const leg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.1, 4, 8), paintMat));
        leg.position.y = -0.06;
        lp.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.024, 0.11), paintMat);
        foot.position.set(0, -0.125, -0.025);
        lp.add(foot);
      }
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
