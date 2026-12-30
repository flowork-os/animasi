import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 25,
  id: 'songbird',
  name: 'Burung Kicau',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#38bdf8',
  defaultScale: 1,
  halfExtents: { x: 0.18, y: 0.3, z: 0.3 },
  mass: 1.2,
  maxSpeed: 7.5,
  tags: ['hewan', 'burung', 'kicau', 'bluejay'],
  description:
    'Burung kicau biru ceria berdada putih, jambul tipis di kepala, sayap bergaris putih, dan ekor panjang ramping.',
  build3D({ rig, bodyGroup, paintMat }) {
    const bellyMat = mat('#f8fafc', 0.85, 0.0);
    const wingDark = mat('#0369a1', 0.6, 0.08);
    const beakMat = mat('#1e293b', 0.4, 0.18);
    const eyeMat = mat('#020617', 0.14, 0.12);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.3, 0);

    const body = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12), paintMat));
    body.rotation.x = Math.PI / 2 - 0.3;
    torsoGroup.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.118, 10, 8), bellyMat);
    belly.position.set(0, -0.025, -0.075);
    belly.scale.set(0.95, 0.9, 1.0);
    torsoGroup.add(belly);

    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), wingDark));
      wing.scale.set(0.28, 0.68, 1.32);
      wing.position.set(s * 0.13, 0.02, 0.03);
      torsoGroup.add(wing);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.12), bellyMat);
      bar.position.set(s * 0.155, 0.03, 0.01);
      torsoGroup.add(bar);
    }

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.1, -0.15);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), paintMat));
    skull.position.set(0, 0.08, -0.02);
    headPivot.add(skull);

    // Cute bluejay crest
    const crest = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 6), wingDark));
    crest.position.set(0, 0.19, 0.03);
    crest.rotation.x = -0.55;
    headPivot.add(crest);

    const beak = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.11, 6), beakMat));
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.07, -0.15);
    headPivot.add(beak);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
      eye.position.set(s * 0.075, 0.1, -0.085);
      headPivot.add(eye);
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, -0.06, 0.19);
    const tail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.28), wingDark));
    tail.rotation.x = -0.22;
    tail.position.set(0, -0.02, 0.13);
    tailPivot.add(tail);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    for (const lx of [-0.055, 0.055]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.18, 0.02);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.17, 6), beakMat));
      leg.position.y = -0.085;
      lp.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.09), beakMat);
      foot.position.set(0, -0.175, -0.02);
      lp.add(foot);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
