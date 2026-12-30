import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 23,
  id: 'crow',
  name: 'Burung Gagak',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#1e293b',
  defaultScale: 1,
  halfExtents: { x: 0.22, y: 0.36, z: 0.38 },
  mass: 2,
  maxSpeed: 7,
  tags: ['hewan', 'burung', 'gagak'],
  description:
    'Burung gagak hitam mengilap dengan paruh panjang tegas, sayap ramping gelap kebiruan, dan ekor kipas.',
  build3D({ rig, bodyGroup, paintMat }) {
    const sheenMat = mat('#334155', 0.4, 0.35);
    const beakMat = mat('#0f172a', 0.36, 0.22);
    const eyeMat = mat('#f8fafc', 0.2, 0.08);
    const pupilMat = mat('#020617', 0.12, 0.1);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.36, 0);

    const body = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.28, 6, 12), paintMat));
    body.rotation.x = Math.PI / 2 - 0.35;
    torsoGroup.add(body);

    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), sheenMat));
      wing.scale.set(0.28, 0.72, 1.45);
      wing.position.set(s * 0.155, 0.02, 0.04);
      wing.rotation.x = -0.25;
      torsoGroup.add(wing);
    }

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.12, -0.18);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), paintMat));
    skull.position.set(0, 0.09, -0.05);
    headPivot.add(skull);

    const beak = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.19, 6), beakMat));
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.075, -0.22);
    headPivot.add(beak);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eye.position.set(s * 0.085, 0.115, -0.11);
      headPivot.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), pupilMat);
      pupil.position.set(s * 0.092, 0.115, -0.125);
      headPivot.add(pupil);
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, -0.08, 0.24);
    const tail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.28), sheenMat));
    tail.rotation.x = -0.28;
    tail.position.set(0, -0.04, 0.14);
    tailPivot.add(tail);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    for (const lx of [-0.07, 0.07]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.22, 0.02);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.2, 8), beakMat));
      leg.position.y = -0.1;
      lp.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.11), beakMat);
      foot.position.set(0, -0.205, -0.02);
      lp.add(foot);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
