import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 29,
  id: 'wolf',
  name: 'Serigala',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#94a3b8',
  defaultScale: 1,
  halfExtents: { x: 0.34, y: 0.64, z: 0.85 },
  mass: 48,
  maxSpeed: 8,
  tags: ['hewan', 'serigala', 'liar', 'hutan'],
  description:
    'Serigala abu-abu gagah bermoncong lancip, telinga tegak tajam, mata kuning tajam, bulu leher tebal, dan ekor lebat.',
  build3D({ rig, bodyGroup, paintMat }) {
    const chestMat = mat('#f1f5f9', 0.9, 0.0);
    const backDark = mat('#475569', 0.88, 0.02);
    const noseMat = mat('#0f172a', 0.35, 0.1);
    const eyeMat = mat('#facc15', 0.18, 0.12);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.68, 0);

    const body = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.62, 6, 12), paintMat));
    body.rotation.x = Math.PI / 2;
    body.scale.set(0.92, 1.0, 0.94);
    torsoGroup.add(body);

    const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.56, 6, 10), backDark);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, 0.1, 0.02);
    ridge.scale.set(0.85, 0.92, 0.72);
    torsoGroup.add(ridge);

    const ruff = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), chestMat));
    ruff.position.set(0, 0.04, -0.34);
    ruff.scale.set(0.98, 1.0, 0.82);
    torsoGroup.add(ruff);

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.18, -0.44);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), paintMat));
    skull.scale.set(1.0, 0.92, 1.08);
    skull.position.set(0, 0.08, -0.14);
    headPivot.add(skull);

    const muzzle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 0.28, 10), chestMat));
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.03, -0.34);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), noseMat);
    nose.position.set(0, 0.05, -0.48);
    headPivot.add(nose);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
      eye.position.set(s * 0.09, 0.13, -0.27);
      headPivot.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), noseMat);
      pupil.position.set(s * 0.095, 0.13, -0.292);
      headPivot.add(pupil);

      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.115, 0.22, -0.09);
      const ear = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), backDark));
      ear.position.y = 0.08;
      ear.rotation.z = s * -0.18;
      earPivot.add(ear);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.08, 0.5);
    const tail = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 4, 8), backDark));
    tail.position.set(0, -0.06, 0.24);
    tail.rotation.x = Math.PI / 2 + 0.35;
    tailPivot.add(tail);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), chestMat);
    tip.position.set(0, -0.14, 0.48);
    tailPivot.add(tip);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    const legCoords: Array<[number, number]> = [
      [-0.17, -0.34],
      [0.17, -0.34],
      [-0.17, 0.34],
      [0.17, 0.34],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.5, lz);
      const leg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 4, 8), paintMat));
      leg.position.y = -0.22;
      lp.add(leg);
      const paw = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), backDark));
      paw.scale.set(0.95, 0.6, 1.3);
      paw.position.set(0, -0.45, -0.025);
      lp.add(paw);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
