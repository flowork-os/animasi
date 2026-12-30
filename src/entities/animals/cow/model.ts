import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 16,
  id: 'cow',
  name: 'Sapi',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#f8fafc',
  defaultScale: 1,
  halfExtents: { x: 0.55, y: 0.85, z: 1.15 },
  mass: 480,
  maxSpeed: 3.5,
  tags: ['hewan', 'sapi', 'ternak'],
  description:
    'Sapi perah sculpted bercorak Holstein dengan moncong merah muda, tanduk kecil, lonceng leher, ambing, kuku belah, serta gerak merumput dan kibas ekor alami.',
  build3D({ rig, bodyGroup, paintMat }) {
    const spotMat = mat('#1e293b', 0.88, 0.02);
    const snoutMat = mat('#fda4af', 0.68, 0.02);
    const hornMat = mat('#e7e5e4', 0.42, 0.12);
    const hoofMat = mat('#1f2937', 0.62, 0.15);
    const bellMat = mat('#fbbf24', 0.22, 0.85);
    const strapMat = mat('#9a3412', 0.72, 0.08);
    const eyeMat = mat('#0f172a', 0.2, 0.12);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.98, 0);

    // Barrel-shaped realistic dairy cow torso
    const barrel = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 8, 14), paintMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.scale.set(1.0, 1.0, 0.94);
    torsoGroup.add(barrel);

    // Organic Holstein black patches wrapped neatly across flanks & rump
    const patches: Array<[number, number, number, number, number, number]> = [
      [-0.36, 0.06, -0.18, 0.14, 0.36, 0.5],
      [0.36, 0.12, 0.16, 0.14, 0.32, 0.44],
      [0.04, 0.34, 0.32, 0.42, 0.14, 0.48],
      [-0.18, 0.33, -0.44, 0.36, 0.12, 0.34],
    ];
    for (const [px, py, pz, sx, sy, sz] of patches) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), spotMat);
      p.scale.set(sx, sy, sz);
      p.position.set(px, py, pz);
      torsoGroup.add(p);
    }

    // Pink dairy udder underneath rear belly
    const udder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), snoutMat);
    udder.scale.set(1.1, 0.75, 1.25);
    udder.position.set(0, -0.35, 0.42);
    torsoGroup.add(udder);

    // Leather neck strap + brass cowbell
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 6, 16), strapMat);
    strap.position.set(0, 0.1, -0.68);
    strap.rotation.x = 0.52;
    torsoGroup.add(strap);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.072, 0.11, 10), bellMat);
    bell.position.set(0, -0.22, -0.82);
    torsoGroup.add(bell);

    // Articulated head pivot (grazes gently when idle!)
    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.18, -0.74);

    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.38, 12), paintMat));
    neck.rotation.x = 0.55;
    neck.position.set(0, -0.02, -0.08);
    headPivot.add(neck);

    const skull = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.5), paintMat));
    skull.position.set(0, 0.08, -0.32);
    skull.rotation.x = 0.18;
    headPivot.add(skull);

    // Soft broad pink cow muzzle + nostrils
    const muzzle = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.22), snoutMat));
    muzzle.position.set(0, -0.06, -0.58);
    muzzle.rotation.x = 0.15;
    headPivot.add(muzzle);
    for (const sx of [-0.09, 0.09]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
      nos.position.set(sx, -0.05, -0.69);
      headPivot.add(nos);

      // Eyes
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
      eye.position.set(sx * 2.25, 0.14, -0.44);
      headPivot.add(eye);

      // Cute curved ivory horns
      const horn = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.22, 8), hornMat));
      horn.position.set(sx * 2.1, 0.34, -0.22);
      horn.rotation.z = sx < 0 ? 0.52 : -0.52;
      horn.rotation.x = -0.25;
      headPivot.add(horn);

      // Articulated wide cow ears
      const earPivot = new THREE.Group();
      earPivot.name = sx < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(sx * 2.35, 0.18, -0.2);
      const ear = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), spotMat));
      ear.position.x = sx < 0 ? -0.1 : 0.1;
      ear.rotation.z = sx < 0 ? -0.2 : 0.2;
      earPivot.add(ear);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    // Swishing tufted tail (+Z)
    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, 0.18, 0.78);
    const tailShaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.58, 8), paintMat));
    tailShaft.position.set(0, -0.26, 0.06);
    tailShaft.rotation.x = -0.18;
    tailPivot.add(tailShaft);
    const tuft = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 8), spotMat));
    tuft.rotation.x = Math.PI;
    tuft.position.set(0, -0.56, 0.12);
    tailPivot.add(tuft);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    // 4 sturdy legs ordered strictly [FL, FR, BL, BR] with dark hooves
    const legCoords: Array<[number, number]> = [
      [-0.28, -0.52], // FL
      [0.28, -0.52], // FR
      [-0.28, 0.52], // BL
      [0.28, 0.52], // BR
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.64, lz);
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.072, 0.54, 10), paintMat));
      leg.position.y = -0.27;
      lp.add(leg);
      const hoof = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.12, 10), hoofMat));
      hoof.position.y = -0.58;
      lp.add(hoof);
      bodyGroup.add(lp);
      rig.limbs.push(lp);
    }
  },
};

export default objectPlugin;
