import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

/**
 * Kitsune Cahaya — Agile bioluminescent night fox guardian with articulated multi-joint rig,
 * expressive twitching ears, dual multi-segment S-wave flowing fox tails, ceremonial tunic,
 * glowing jade runes, and a hovering spirit orb.
 */
const objectPlugin: ObjectPlugin = {
  order: 13,
  id: 'siluman_rubah',
  name: 'Kitsune Cahaya',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#312e81',
  defaultScale: 1.03,
  halfExtents: { x: 0.62, y: 1.45, z: 0.78 },
  mass: 68,
  maxSpeed: 16,
  tags: [
    'kitsune',
    'rubah',
    'fox',
    'malam',
    'kunang',
    'mistis',
    'karakter',
    'hero',
  ],
  description:
    'Roh penjaga rubah cahaya dengan telinga bergerak alami, dua ekor panjang bergelombang S-curve, dan orb giok bercahaya.',
  build3D({ rig, bodyGroup, paintMat }) {
    const ivoryFur = mat('#f8fafc', 0.72, 0.03);
    const midnightFur = mat('#1e1b4b', 0.68, 0.08);
    const innerEar = mat('#fb7185', 0.64, 0.02);
    const noseMat = mat('#0f172a', 0.25, 0.35);
    const goldMat = mat('#facc15', 0.26, 0.85);
    const jadeGlow = mat('#5eead4', 0.12, 0.15, {
      emissive: new THREE.Color('#14b8a6'),
      emissiveIntensity: 2.35,
    });
    const mintTip = mat('#99f6e4', 0.22, 0.08, {
      emissive: new THREE.Color('#2dd4bf'),
      emissiveIntensity: 1.25,
    });
    const eyeGlow = mat('#6ee7b7', 0.12, 0.15, {
      emissive: new THREE.Color('#10b981'),
      emissiveIntensity: 2.1,
    });

    const pelvis = new THREE.Group();
    pelvis.name = 'nat_pelvis';
    pelvis.position.set(0, 1.02, 0);
    bodyGroup.add(pelvis);

    const waist = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.24, 12), ivoryFur));
    waist.scale.set(1.06, 1, 0.82);
    waist.position.y = 0.02;
    pelvis.add(waist);

    // Ceremonial twin waist sashes
    for (const s of [-1, 1]) {
      const flap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.06), paintMat));
      flap.position.set(s * 0.24, -0.14, 0);
      flap.rotation.z = s * -0.16;
      pelvis.add(flap);
    }

    // Twin multi-segment articulated Kitsune Fox Tails (base -> mid -> glowing tip!)
    const tailPairGroup = new THREE.Group();
    tailPairGroup.position.set(0, 0.08, 0.24);
    pelvis.add(tailPairGroup);

    const foxTail1 = new THREE.Group();
    foxTail1.name = 'nat_fox_tail_1';
    for (const s of [-1, 1]) {
      const baseSeg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 6, 12), ivoryFur));
      baseSeg.position.set(s * 0.22, -0.22, 0.08);
      baseSeg.rotation.z = s * 0.28;
      baseSeg.rotation.x = -0.35;
      foxTail1.add(baseSeg);
    }
    const foxTail2 = new THREE.Group();
    foxTail2.name = 'nat_fox_tail_2';
    foxTail2.position.set(0, -0.44, 0.14);
    for (const s of [-1, 1]) {
      const midSeg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.46, 6, 12), ivoryFur));
      midSeg.position.set(s * 0.36, -0.24, 0.06);
      midSeg.rotation.z = s * 0.16;
      foxTail2.add(midSeg);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 10), mintTip);
      tip.rotation.x = Math.PI;
      tip.position.set(s * 0.4, -0.62, 0.06);
      foxTail2.add(tip);
    }
    foxTail1.add(foxTail2);
    tailPairGroup.add(foxTail1);

    // Articulated agile legs grounded flush at y = 0
    (['l', 'r'] as const).forEach((side) => {
      const sign = side === 'l' ? -1 : 1;
      const thighPivot = new THREE.Group();
      thighPivot.name = `nat_thigh_${side}`;
      thighPivot.position.set(sign * 0.19, 0, 0);

      const thighMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.24, 6, 12), ivoryFur));
      thighMesh.position.y = -0.23;
      thighPivot.add(thighMesh);

      const shinPivot = new THREE.Group();
      shinPivot.name = `nat_shin_${side}`;
      shinPivot.position.set(0, -0.46, 0);

      const calfMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 6, 12), midnightFur));
      calfMesh.position.y = -0.23;
      shinPivot.add(calfMesh);

      const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 6, 12), goldMat);
      ankleRing.rotation.x = Math.PI / 2;
      ankleRing.position.y = -0.34;
      shinPivot.add(ankleRing);

      const footPivot = new THREE.Group();
      footPivot.name = `nat_foot_${side}`;
      footPivot.position.set(0, -0.46, 0);

      const paw = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.38), ivoryFur));
      paw.position.set(0, -0.05, -0.08);
      footPivot.add(paw);
      const pawTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), jadeGlow);
      pawTip.scale.set(1, 0.45, 0.7);
      pawTip.position.set(0, -0.06, -0.25);
      footPivot.add(pawTip);

      shinPivot.add(footPivot);
      thighPivot.add(shinPivot);
      pelvis.add(thighPivot);
      rig.limbs.push(thighPivot);
    });

    // Articulated Spine / Sleek Ceremonial Tunic
    const spine = new THREE.Group();
    spine.name = 'nat_spine';
    spine.position.set(0, 0.1, 0);
    pelvis.add(spine);

    const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.7, 12), paintMat));
    torso.scale.set(1.12, 1, 0.74);
    torso.position.y = 0.37;
    spine.add(torso);

    const chestFur = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), ivoryFur));
    chestFur.scale.set(1.1, 0.85, 0.65);
    chestFur.position.set(0, 0.56, -0.16);
    spine.add(chestFur);

    const runeBelt = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 16), goldMat));
    runeBelt.rotation.x = Math.PI / 2;
    runeBelt.scale.set(1.08, 0.78, 1);
    runeBelt.position.y = 0.08;
    spine.add(runeBelt);

    const neckGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), jadeGlow);
    neckGem.position.set(0, 0.64, -0.3);
    spine.add(neckGem);

    // Flowing teal spirit ribbon chain
    const tail1 = new THREE.Group();
    tail1.name = 'nat_tail_1';
    tail1.position.set(0, 0.72, 0.25);
    const rib1 = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.032), jadeGlow));
    rib1.position.y = -0.21;
    tail1.add(rib1);
    const tail2 = new THREE.Group();
    tail2.name = 'nat_tail_2';
    tail2.position.set(0, -0.42, 0);
    const rib2 = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.026), paintMat));
    rib2.position.y = -0.19;
    tail2.add(rib2);
    tail1.add(tail2);
    spine.add(tail1);

    // Expressive Sculpted Fox Head + Articulated Twitching Ears!
    const head = new THREE.Group();
    head.name = 'nat_head';
    head.position.set(0, 0.84, 0);
    spine.add(head);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), ivoryFur));
    skull.scale.set(1.08, 0.94, 0.98);
    skull.position.y = 0.27;
    head.add(skull);

    // Fox cheeks fluff
    for (const s of [-1, 1]) {
      const cheek = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 6), ivoryFur));
      cheek.position.set(s * 0.28, 0.21, -0.02);
      cheek.rotation.z = s * -1.1;
      head.add(cheek);
    }

    // Tapered fox snout/muzzle + dark shiny nose
    const muzzle = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 10), ivoryFur));
    muzzle.rotation.x = -Math.PI / 2;
    muzzle.position.set(0, 0.21, -0.34);
    head.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), noseMat);
    nose.position.set(0, 0.22, -0.5);
    head.add(nose);

    // Glowing emerald fox eyes + crimson mystic forehead marking
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.04), eyeGlow);
      eye.position.set(s * 0.12, 0.3, -0.25);
      eye.rotation.z = s * 0.18;
      head.add(eye);
    }
    const foreheadMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), jadeGlow);
    foreheadMark.scale.set(0.65, 1.35, 0.4);
    foreheadMark.position.set(0, 0.42, -0.24);
    head.add(foreheadMark);

    // Articulated Left & Right Tall Fox Ears (`nat_ear_l`, `nat_ear_r`)
    (['l', 'r'] as const).forEach((side) => {
      const s = side === 'l' ? -1 : 1;
      const earPivot = new THREE.Group();
      earPivot.name = `nat_ear_${side}`;
      earPivot.position.set(s * 0.19, 0.47, 0.02);

      const earOuter = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 8), ivoryFur));
      earOuter.position.set(0, 0.2, 0);
      earPivot.add(earOuter);

      const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.3, 6), innerEar);
      earIn.position.set(0, 0.18, -0.055);
      earPivot.add(earIn);

      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.15, 6), midnightFur);
      earTip.position.set(0, 0.38, 0);
      earPivot.add(earTip);

      head.add(earPivot);
    });

    // Articulated Arms + hovering spirit jade orb near left hand
    const armL = new THREE.Group();
    armL.name = 'nat_upper_arm_l';
    armL.position.set(-0.44, 0.64, 0);
    armL.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), paintMat)));
    const uL = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, 10), paintMat));
    uL.position.y = -0.18;
    armL.add(uL);

    const fL = new THREE.Group();
    fL.name = 'nat_forearm_l';
    fL.position.set(0, -0.34, 0);
    const lL = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.2, 6, 10), midnightFur));
    lL.position.y = -0.15;
    fL.add(lL);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), jadeGlow);
    orb.position.set(-0.04, -0.38, -0.18);
    fL.add(orb);
    rig.lampBulbMeshes.push(orb);
    armL.add(fL);
    spine.add(armL);
    rig.limbs.push(armL);

    const armR = new THREE.Group();
    armR.name = 'nat_upper_arm_r';
    armR.position.set(0.44, 0.64, 0);
    armR.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), paintMat)));
    const uR = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, 10), paintMat));
    uR.position.y = -0.18;
    armR.add(uR);

    const fR = new THREE.Group();
    fR.name = 'nat_forearm_r';
    fR.position.set(0, -0.34, 0);
    const lR = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.2, 6, 10), midnightFur));
    lR.position.y = -0.15;
    fR.add(lR);
    const gauntletR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), goldMat));
    gauntletR.position.y = -0.32;
    fR.add(gauntletR);
    armR.add(fR);
    spine.add(armR);
    rig.limbs.push(armR);
  },
};

export default objectPlugin;
