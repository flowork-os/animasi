import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 18,
  id: 'sheep',
  name: 'Domba',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#e2e8f0',
  defaultScale: 1,
  halfExtents: { x: 0.38, y: 0.55, z: 0.65 },
  mass: 65,
  maxSpeed: 3.5,
  tags: ['hewan', 'domba', 'ternak'],
  description:
    'Domba berbulu tebal menggumpal alami dengan wajah gelap ramah, telinga terkulai, kuku kecil, serta gerak merumput dan kibas ekor imut.',
  build3D({ obj, rig, bodyGroup }) {
    const woolMat = mat(obj.color || '#e2e8f0', 0.96, 0.0);
    const faceMat = mat('#334155', 0.85, 0.02);
    const hoofMat = mat('#111827', 0.65, 0.12);
    const eyeWhite = mat('#f8fafc', 0.25, 0.05);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.66, 0);

    // Core wool body + overlapping fluffy rounded fleece clouds
    const core = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), woolMat));
    core.scale.set(0.96, 0.84, 1.38);
    torsoGroup.add(core);

    const puffs: Array<[number, number, number, number]> = [
      [-0.22, 0.12, -0.24, 0.24],
      [0.22, 0.12, -0.24, 0.24],
      [-0.24, 0.08, 0.2, 0.25],
      [0.24, 0.08, 0.2, 0.25],
      [0.0, 0.22, -0.02, 0.28],
      [0.0, 0.16, 0.34, 0.26],
      [0.0, 0.16, -0.36, 0.24],
    ];
    for (const [px, py, pz, r] of puffs) {
      const puff = shadow(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), woolMat));
      puff.position.set(px, py, pz);
      torsoGroup.add(puff);
    }

    // Friendly dark sheep head with fluffy wool cap & droopy ears (`animal_head`)
    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.08, -0.48);

    const skull = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.16, 6, 10), faceMat));
    skull.rotation.x = Math.PI / 2 + 0.32;
    skull.position.set(0, 0.02, -0.14);
    headPivot.add(skull);

    // Fluffy forehead wool tuft
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), woolMat);
    tuft.position.set(0, 0.16, -0.06);
    tuft.scale.set(1.15, 0.72, 1.0);
    headPivot.add(tuft);

    for (const s of [-1, 1]) {
      const eW = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeWhite);
      eW.position.set(s * 0.095, 0.06, -0.2);
      headPivot.add(eW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), hoofMat);
      pupil.position.set(s * 0.105, 0.06, -0.22);
      headPivot.add(pupil);

      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.13, 0.08, -0.08);
      const ear = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 4, 8), faceMat));
      ear.rotation.z = s * 1.15;
      ear.position.x = s * 0.06;
      earPivot.add(ear);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    // Cute fluffy bobtail (`animal_tail`)
    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.04, 0.56);
    const tail = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), woolMat));
    tail.scale.set(0.9, 1.25, 0.9);
    tail.position.set(0, -0.04, 0.06);
    tailPivot.add(tail);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    // 4 cute slender dark legs ordered strictly [FL, FR, BL, BR]
    const legCoords: Array<[number, number]> = [
      [-0.2, -0.32], // FL
      [0.2, -0.32], // FR
      [-0.2, 0.32], // BL
      [0.2, 0.32], // BR
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.42, lz);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.34, 8), faceMat));
      leg.position.y = -0.17;
      lp.add(leg);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.08, 8), hoofMat);
      hoof.position.y = -0.38;
      lp.add(hoof);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
