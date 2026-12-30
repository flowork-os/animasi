import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 21,
  id: 'duck',
  name: 'Bebek',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#facc15',
  defaultScale: 1,
  halfExtents: { x: 0.22, y: 0.34, z: 0.38 },
  mass: 4,
  maxSpeed: 4,
  tags: ['hewan', 'burung', 'bebek', 'air'],
  description:
    'Bebek kuning imut berparuh pipih oranye, sayap kecil mengembang, ekor mungil mencuat, dan kaki berselaput.',
  build3D({ rig, bodyGroup, paintMat }) {
    const beakMat = mat('#ea580c', 0.42, 0.04);
    const wingMat = mat('#eab308', 0.72, 0.02);
    const eyeMat = mat('#0f172a', 0.16, 0.12);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.32, 0);

    const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), paintMat));
    body.scale.set(0.95, 0.82, 1.32);
    torsoGroup.add(body);

    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), wingMat));
      wing.scale.set(0.35, 0.7, 1.35);
      wing.position.set(s * 0.2, 0.03, 0.02);
      torsoGroup.add(wing);
    }

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.12, -0.2);

    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 10), paintMat));
    neck.position.set(0, 0.07, -0.02);
    headPivot.add(neck);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), paintMat));
    skull.position.set(0, 0.2, -0.04);
    headPivot.add(skull);

    // Wide flat duck bill
    const bill = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.048, 0.15), beakMat));
    bill.position.set(0, 0.17, -0.19);
    headPivot.add(bill);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eye.position.set(s * 0.095, 0.23, -0.12);
      headPivot.add(eye);
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.08, 0.27);
    const tail = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.15, 8), paintMat));
    tail.rotation.x = 0.85;
    tail.position.set(0, 0.05, 0.06);
    tailPivot.add(tail);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    for (const lx of [-0.095, 0.095]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.18, 0.02);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.16, 8), beakMat));
      leg.position.y = -0.08;
      lp.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.14), beakMat);
      foot.position.set(0, -0.165, -0.03);
      lp.add(foot);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
