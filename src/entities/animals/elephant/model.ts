import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 28,
  id: 'elephant',
  name: 'Gajah',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#64748b',
  defaultScale: 1,
  halfExtents: { x: 0.78, y: 1.28, z: 1.5 },
  mass: 1600,
  maxSpeed: 5,
  tags: ['hewan', 'gajah', 'liar', 'besar'],
  description:
    'Gajah megah bertelinga lebar melambai, belalai panjang melengkung, sepasang gading gading putih, dan kaki pilar kokoh.',
  build3D({ rig, bodyGroup, paintMat }) {
    const innerEarMat = mat('#94a3b8', 0.88, 0.0);
    const tuskMat = mat('#fef3c7', 0.3, 0.12);
    const nailMat = mat('#cbd5e1', 0.55, 0.08);
    const eyeMat = mat('#0f172a', 0.18, 0.1);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 1.48, 0);

    const barrel = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 1.18, 8, 14), paintMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.scale.set(1.02, 1.0, 1.06);
    torsoGroup.add(barrel);

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.24, -0.92);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 12), paintMat));
    skull.scale.set(1.0, 1.04, 0.96);
    skull.position.set(0, 0.12, -0.18);
    headPivot.add(skull);

    // Long curved elephant trunk
    const trunkSegs: Array<[number, number, number, number, number]> = [
      [0, -0.06, -0.62, 0.16, 0.35],
      [0, -0.34, -0.78, 0.14, 0.22],
      [0, -0.64, -0.84, 0.115, 0.08],
      [0, -0.9, -0.79, 0.095, -0.35],
    ];
    for (const [tx, ty, tz, r, rx] of trunkSegs) {
      const seg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(r, 0.22, 6, 10), paintMat));
      seg.position.set(tx, ty, tz);
      seg.rotation.x = rx;
      headPivot.add(seg);
    }

    for (const s of [-1, 1]) {
      // Ivory tusks
      const tusk = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.62, 8), tuskMat));
      tusk.position.set(s * 0.24, -0.22, -0.78);
      tusk.rotation.x = -Math.PI / 2 - 0.35;
      tusk.rotation.z = s * -0.15;
      headPivot.add(tusk);

      // Eyes
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), eyeMat);
      eye.position.set(s * 0.42, 0.16, -0.44);
      headPivot.add(eye);

      // Giant floppy fan ears
      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.48, 0.18, -0.05);
      const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), paintMat));
      ear.scale.set(0.22, 1.12, 0.92);
      ear.position.set(s * 0.28, -0.06, 0.12);
      ear.rotation.y = s * -0.45;
      earPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), innerEarMat);
      inner.scale.set(0.18, 0.95, 0.78);
      inner.position.set(s * 0.24, -0.06, 0.08);
      inner.rotation.y = s * -0.45;
      earPivot.add(inner);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.05, 1.12);
    const tail = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.65, 8), paintMat));
    tail.position.set(0, -0.28, 0.08);
    tail.rotation.x = -0.22;
    tailPivot.add(tail);
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
    tuft.position.set(0, -0.62, 0.16);
    tailPivot.add(tuft);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    const legCoords: Array<[number, number]> = [
      [-0.4, -0.66],
      [0.4, -0.66],
      [-0.4, 0.66],
      [0.4, 0.66],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 1.02, lz);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.94, 12), paintMat));
      leg.position.y = -0.47;
      lp.add(leg);
      const foot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.16, 12), paintMat));
      foot.position.y = -0.94;
      lp.add(foot);
      for (const nx of [-0.09, 0, 0.09]) {
        const nail = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), nailMat);
        nail.position.set(nx, -0.97, -0.2);
        lp.add(nail);
      }
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
