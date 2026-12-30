import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 22,
  id: 'owl',
  name: 'Burung Hantu',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#78350f',
  defaultScale: 1,
  halfExtents: { x: 0.24, y: 0.42, z: 0.26 },
  mass: 3,
  maxSpeed: 6,
  tags: ['hewan', 'burung', 'hantu', 'malam'],
  description:
    'Burung hantu bermata besar emas, cakram wajah krem, jumbai telinga khas, sayap cokelat rapi, dan paruh kecil melengkung.',
  build3D({ rig, bodyGroup, paintMat }) {
    const bellyMat = mat('#e7d3b3', 0.9, 0.0);
    const wingMat = mat('#451a03', 0.85, 0.02);
    const eyeRingMat = mat('#f59e0b', 0.25, 0.08);
    const pupilMat = mat('#0f172a', 0.12, 0.12);
    const beakMat = mat('#d97706', 0.42, 0.08);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.42, 0);

    const body = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.28, 8, 12), paintMat));
    body.scale.set(1.0, 1.0, 0.9);
    torsoGroup.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), bellyMat);
    belly.scale.set(0.95, 1.15, 0.55);
    belly.position.set(0, -0.04, -0.115);
    torsoGroup.add(belly);

    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), wingMat));
      wing.scale.set(0.35, 1.35, 0.95);
      wing.position.set(s * 0.2, 0.0, 0.02);
      wing.rotation.z = s * 0.12;
      torsoGroup.add(wing);
    }

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.22, 0);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), paintMat));
    skull.scale.set(1.12, 0.92, 0.96);
    skull.position.set(0, 0.08, 0);
    headPivot.add(skull);

    // Facial disc + big golden eyes
    for (const s of [-1, 1]) {
      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), bellyMat);
      disc.scale.set(1.0, 1.0, 0.35);
      disc.position.set(s * 0.08, 0.09, -0.155);
      headPivot.add(disc);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), eyeRingMat);
      iris.position.set(s * 0.08, 0.09, -0.178);
      headPivot.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), pupilMat);
      pupil.position.set(s * 0.08, 0.09, -0.21);
      headPivot.add(pupil);

      const tuftPivot = new THREE.Group();
      tuftPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      tuftPivot.position.set(s * 0.12, 0.21, -0.02);
      const tuft = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 6), wingMat));
      tuft.position.y = 0.05;
      tuft.rotation.z = s * -0.45;
      tuftPivot.add(tuft);
      headPivot.add(tuftPivot);
    }

    const beak = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.085, 6), beakMat));
    beak.rotation.x = Math.PI / 2 + 0.5;
    beak.position.set(0, 0.04, -0.195);
    headPivot.add(beak);
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, -0.18, 0.16);
    const tail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), wingMat));
    tail.rotation.x = -0.55;
    tail.position.set(0, -0.04, 0.08);
    tailPivot.add(tail);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    for (const lx of [-0.085, 0.085]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.16, 0);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.14, 8), beakMat));
      leg.position.y = -0.07;
      lp.add(leg);
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 0.11), beakMat);
      claw.position.set(0, -0.145, -0.02);
      lp.add(claw);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
