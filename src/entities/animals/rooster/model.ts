import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 20,
  id: 'rooster',
  name: 'Ayam Jantan',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#f8fafc',
  defaultScale: 1,
  halfExtents: { x: 0.24, y: 0.45, z: 0.38 },
  mass: 5,
  maxSpeed: 4.5,
  tags: ['hewan', 'burung', 'ayam', 'ternak'],
  description:
    'Ayam jantan gagah berjengger merah menyala, paruh kuning lancip, ekor lengkung hijau-emas, serta dua kaki lincah.',
  build3D({ rig, bodyGroup, paintMat }) {
    const combMat = mat('#dc2626', 0.52, 0.04);
    const beakMat = mat('#f59e0b', 0.38, 0.08);
    const tailDark = mat('#065f46', 0.48, 0.14);
    const tailGold = mat('#b45309', 0.52, 0.12);
    const legMat = mat('#facc15', 0.5, 0.04);
    const eyeMat = mat('#0f172a', 0.18, 0.1);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.44, 0);

    const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), paintMat));
    body.scale.set(0.88, 0.88, 1.25);
    torsoGroup.add(body);

    // Side wings
    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), tailGold));
      wing.scale.set(0.35, 0.85, 1.25);
      wing.position.set(s * 0.21, 0.02, 0.02);
      wing.rotation.z = s * -0.15;
      torsoGroup.add(wing);
    }

    // Neck & head pivot
    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.14, -0.2);

    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 0.26, 10), paintMat));
    neck.position.set(0, 0.1, -0.04);
    neck.rotation.x = 0.28;
    headPivot.add(neck);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), paintMat));
    skull.position.set(0, 0.24, -0.09);
    headPivot.add(skull);

    // Bright red rooster comb (3 scalloped puffs)
    for (let i = 0; i < 3; i++) {
      const c = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.042 - i * 0.004, 8, 8), combMat));
      c.scale.set(0.55, 1.15, 0.9);
      c.position.set(0, 0.36 - i * 0.012, -0.12 + i * 0.055);
      headPivot.add(c);
    }
    // Red wattle under beak
    const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), combMat);
    wattle.scale.set(0.7, 1.2, 0.7);
    wattle.position.set(0, 0.145, -0.185);
    headPivot.add(wattle);

    const beak = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 6), beakMat));
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.22, -0.23);
    headPivot.add(beak);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
      eye.position.set(s * 0.088, 0.265, -0.15);
      headPivot.add(eye);
    }
    torsoGroup.add(headPivot);

    // Plumed sickle tail feathers
    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.12, 0.25);
    for (let i = -1; i <= 1; i++) {
      const feather = shadow(
        new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.3, 4, 8), i === 0 ? tailDark : tailGold),
      );
      feather.position.set(i * 0.055, 0.18, 0.12);
      feather.rotation.x = -0.62;
      feather.rotation.z = i * -0.18;
      tailPivot.add(feather);
    }
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    // 2 sturdy yellow legs
    for (const lx of [-0.09, 0.09]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.28, 0.02);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.26, 8), legMat));
      leg.position.y = -0.13;
      lp.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.12), legMat);
      foot.position.set(0, -0.265, -0.025);
      lp.add(foot);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
