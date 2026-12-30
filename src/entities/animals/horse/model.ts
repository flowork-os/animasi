import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 17,
  id: 'horse',
  name: 'Kuda',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#7c2d12',
  defaultScale: 1,
  halfExtents: { x: 0.45, y: 0.98, z: 1.2 },
  mass: 420,
  maxSpeed: 9,
  tags: ['hewan', 'kuda', 'ladang'],
  description:
    'Kuda gagah sculpted berleher lengkung, surai tebal & ekor panjang berkibar, pelana kulit, kuku besi, serta animasi langkah trot/gallop diagonal.',
  build3D({ rig, bodyGroup, paintMat }) {
    const maneMat = mat('#1c1917', 0.88, 0.04);
    const hoofMat = mat('#18181b', 0.5, 0.22);
    const saddleMat = mat('#92400e', 0.62, 0.08);
    const blanketMat = mat('#b91c1c', 0.82, 0.02);
    const eyeMat = mat('#0f172a', 0.16, 0.15);
    const muzzleMat = mat('#292524', 0.68, 0.04);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 1.18, 0);

    // Muscular sculpted equine barrel torso
    const barrel = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.98, 8, 14), paintMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.scale.set(0.95, 1.0, 1.02);
    torsoGroup.add(barrel);

    // Saddle blanket & leather saddle with stirrup straps
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.62), blanketMat);
    blanket.position.set(0, 0.3, -0.02);
    torsoGroup.add(blanket);
    const saddle = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.44), saddleMat));
    saddle.position.set(0, 0.38, -0.02);
    torsoGroup.add(saddle);

    // Arched proud neck + sculpted head + flowing dark mane (`animal_head`)
    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.18, -0.68);

    const neckGeo = buildProfileExtrude(
      [
        [-0.16, -0.1],
        [0.24, -0.12],
        [0.44, 0.64],
        [0.18, 0.72],
        [-0.18, 0.24],
      ],
      0.26,
      0.045,
      0.03,
      2,
    );
    const neck = shadow(new THREE.Mesh(neckGeo, paintMat));
    headPivot.add(neck);

    // Flowing dark crest mane along the top ridge of the neck
    for (let i = 0; i < 4; i++) {
      const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.16), maneMat));
      m.position.set(0, 0.18 + i * 0.15, 0.08 - i * 0.085);
      m.rotation.x = 0.55;
      headPivot.add(m);
    }

    // Tapered equine head & snout
    const skull = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.36), paintMat));
    skull.position.set(0, 0.68, -0.34);
    skull.rotation.x = 0.42;
    headPivot.add(skull);
    const snout = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.36, 10), muzzleMat));
    snout.rotation.x = Math.PI / 2 + 0.42;
    snout.position.set(0, 0.52, -0.58);
    headPivot.add(snout);

    // Alert pointed ears & dark eyes
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
      eye.position.set(s * 0.135, 0.72, -0.4);
      headPivot.add(eye);

      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.095, 0.84, -0.26);
      const ear = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 6), paintMat));
      ear.position.y = 0.08;
      ear.rotation.z = s * -0.18;
      earPivot.add(ear);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    // Flowing long equine tail (`animal_tail`)
    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.16, 0.76);
    const tailUpper = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 4, 8), maneMat));
    tailUpper.position.set(0, -0.14, 0.14);
    tailUpper.rotation.x = -0.55;
    tailPivot.add(tailUpper);
    const tailLower = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 8), maneMat));
    tailLower.rotation.x = Math.PI + 0.12;
    tailLower.position.set(0, -0.52, 0.24);
    tailPivot.add(tailLower);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    // 4 tall athletic legs ordered strictly [FL, FR, BL, BR] with knees & dark hooves
    const legCoords: Array<[number, number]> = [
      [-0.22, -0.56], // FL
      [0.22, -0.56], // FR
      [-0.22, 0.56], // BL
      [0.22, 0.56], // BR
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.9, lz);
      const upper = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.062, 0.44, 10), paintMat));
      upper.position.y = -0.22;
      lp.add(upper);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), paintMat);
      knee.position.y = -0.44;
      lp.add(knee);
      const lower = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.38, 10), paintMat));
      lower.position.y = -0.62;
      lp.add(lower);
      const hoof = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.1, 10), hoofMat));
      hoof.position.y = -0.85;
      lp.add(hoof);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
