import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 24,
  id: 'chick',
  name: 'Anak Ayam',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#fde047',
  defaultScale: 1,
  halfExtents: { x: 0.18, y: 0.28, z: 0.24 },
  mass: 1.5,
  maxSpeed: 3.5,
  tags: ['hewan', 'burung', 'anak ayam', 'imut'],
  description:
    'Anak ayam berbulu bulat kuning cerah, jambul kecil di kepala, sayap mungil, paruh oranye, dan kaki kecil lincah.',
  build3D({ rig, bodyGroup, paintMat }) {
    const beakMat = mat('#fb923c', 0.42, 0.04);
    const eyeMat = mat('#0f172a', 0.14, 0.12);
    const wingMat = mat('#facc15', 0.85, 0.0);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.28, 0);

    const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), paintMat));
    body.scale.set(1.0, 0.94, 1.08);
    torsoGroup.add(body);

    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), wingMat));
      wing.scale.set(0.38, 0.72, 1.15);
      wing.position.set(s * 0.17, 0.0, 0.02);
      torsoGroup.add(wing);
    }

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.12, -0.1);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), paintMat));
    skull.position.set(0, 0.09, -0.02);
    headPivot.add(skull);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 6), paintMat);
    tuft.position.set(0, 0.23, 0.0);
    tuft.rotation.x = -0.3;
    headPivot.add(tuft);

    const beak = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 6), beakMat));
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.07, -0.16);
    headPivot.add(beak);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eye.position.set(s * 0.082, 0.11, -0.115);
      headPivot.add(eye);
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.04, 0.18);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), wingMat);
    tailPivot.add(tail);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    for (const lx of [-0.065, 0.065]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.14, 0.01);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.12, 6), beakMat));
      leg.position.y = -0.06;
      lp.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.02, 0.09), beakMat);
      foot.position.set(0, -0.125, -0.02);
      lp.add(foot);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
