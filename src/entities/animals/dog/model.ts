import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 15,
  id: 'dog',
  name: 'Anjing',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#b45309',
  defaultScale: 1,
  halfExtents: { x: 0.28, y: 0.42, z: 0.55 },
  mass: 30,
  maxSpeed: 6,
  tags: ['hewan', 'anjing'],
  description:
    'Anjing lincah sculpted berkalung lonceng, moncong & telinga terkulai bergerak, cakar halus, serta animasi trot diagonal dan kibas ekor cepat.',
  build3D({ rig, bodyGroup, paintMat }) {
    const chestFur = mat('#fef3c7', 0.9, 0.0);
    const noseMat = mat('#111827', 0.35, 0.12);
    const earMat = mat('#78350f', 0.88, 0.02);
    const collarMat = mat('#dc2626', 0.45, 0.15);
    const bellMat = mat('#facc15', 0.2, 0.85);
    const tongueMat = mat('#fb7185', 0.55, 0.02);
    const eyeWhite = mat('#f8fafc', 0.2, 0.05);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.52, 0);

    // Sculpted rounded dog torso + fluffy chest bib
    const body = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.44, 6, 12), paintMat));
    body.rotation.x = Math.PI / 2;
    body.scale.set(0.96, 1.0, 0.92);
    torsoGroup.add(body);

    const chest = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.195, 12, 10), chestFur));
    chest.position.set(0, -0.02, -0.24);
    chest.scale.set(0.92, 0.95, 0.85);
    torsoGroup.add(chest);

    // Red collar + gold tag
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 6, 14), collarMat);
    collar.position.set(0, 0.08, -0.32);
    collar.rotation.x = 0.55;
    torsoGroup.add(collar);
    const tag = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bellMat);
    tag.position.set(0, -0.06, -0.39);
    torsoGroup.add(tag);

    // Articulated head pivot (facing -Z)
    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.14, -0.34);

    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.14, 0.2, 10), paintMat));
    neck.rotation.x = 0.4;
    neck.position.set(0, -0.02, -0.02);
    headPivot.add(neck);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), paintMat));
    skull.position.set(0, 0.1, -0.13);
    skull.scale.set(0.96, 0.94, 1.04);
    headPivot.add(skull);

    // Tapered muzzle + shiny dark nose + happy pink tongue
    const muzzle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.085, 0.18, 10), chestFur));
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.045, -0.28);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), noseMat);
    nose.scale.set(1.2, 0.85, 0.9);
    nose.position.set(0, 0.072, -0.37);
    headPivot.add(nose);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.09), tongueMat);
    tongue.position.set(0, -0.008, -0.32);
    tongue.rotation.x = 0.35;
    headPivot.add(tongue);

    // Expressive eyes + floppy articulated ears
    for (const s of [-1, 1]) {
      const eW = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeWhite);
      eW.position.set(s * 0.078, 0.145, -0.25);
      headPivot.add(eW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), noseMat);
      pupil.position.set(s * 0.08, 0.145, -0.275);
      headPivot.add(pupil);

      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.125, 0.2, -0.1);
      const ear = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.12, 4, 8), earMat));
      ear.position.set(s * 0.03, -0.07, 0.01);
      ear.rotation.z = s * -0.4;
      ear.rotation.x = -0.18;
      earPivot.add(ear);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    // Happy wagging curved tail pivot (+Z)
    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.08, 0.36);
    const tail = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.26, 4, 8), earMat));
    tail.position.set(0, 0.12, 0.12);
    tail.rotation.x = -0.68;
    tailPivot.add(tail);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), chestFur);
    tailTip.position.set(0, 0.24, 0.23);
    tailPivot.add(tailTip);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    // 4 sculpted legs ordered strictly [FL, FR, BL, BR] for diagonal trot gait
    const legCoords: Array<[number, number]> = [
      [-0.13, -0.24], // FL
      [0.13, -0.24], // FR
      [-0.13, 0.24], // BL
      [0.13, 0.24], // BR
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.38, lz);
      const leg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.26, 4, 8), paintMat));
      leg.position.y = -0.17;
      lp.add(leg);
      const paw = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), chestFur));
      paw.scale.set(0.96, 0.62, 1.28);
      paw.position.set(0, -0.34, -0.025);
      lp.add(paw);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
