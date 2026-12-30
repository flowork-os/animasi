import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

/**
 * Penjelajah Aurora — Arctic night mountaineer with full multi-joint articulated rig,
 * fur-trimmed parka hood, glowing panoramic aurora goggles, titanium beacon pack,
 * flowing ribbon scarf chain, and luminous ice-crystal staff.
 */
const objectPlugin: ObjectPlugin = {
  order: 12,
  id: 'penjelajah_aurora',
  name: 'Penjelajah Aurora',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#0e7490',
  defaultScale: 1.05,
  halfExtents: { x: 0.58, y: 1.44, z: 0.58 },
  mass: 82,
  maxSpeed: 15,
  tags: [
    'aurora',
    'penjelajah',
    'arctic',
    'salju',
    'malam',
    'karakter',
    'explorer',
    'hero',
  ],
  description:
    'Penjelajah kutub malam berjaket parka berbulu, kacamata visor aurora bercahaya, ransel radar titanium, dan gerak lari atletis.',
  build3D({ rig, bodyGroup, paintMat }) {
    const parkaTrim = mat('#e2e8f0', 0.88, 0.02);
    const slatePants = mat('#1e293b', 0.76, 0.08);
    const titanium = mat('#94a3b8', 0.28, 0.84);
    const darkMetal = mat('#0f172a', 0.42, 0.65);
    const skinTone = mat('#f5c9ac', 0.58, 0.02);
    const auroraGlow = mat('#34d399', 0.14, 0.12, {
      emissive: new THREE.Color('#10b981'),
      emissiveIntensity: 2.3,
    });
    const cyanCrystal = mat('#67e8f9', 0.1, 0.2, {
      emissive: new THREE.Color('#06b6d4'),
      emissiveIntensity: 2.6,
    });
    const orangeRescue = mat('#f97316', 0.42, 0.08);

    const pelvis = new THREE.Group();
    pelvis.name = 'nat_pelvis';
    pelvis.position.set(0, 1.02, 0);
    bodyGroup.add(pelvis);

    const belt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.2, 12), darkMetal));
    belt.scale.set(1.12, 1, 0.78);
    belt.position.y = 0.02;
    pelvis.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), auroraGlow);
    buckle.position.set(0, 0.02, -0.3);
    pelvis.add(buckle);

    // Parka hem skirt
    const hem = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.28, 12), paintMat));
    hem.scale.set(1.14, 1, 0.78);
    hem.position.y = -0.1;
    pelvis.add(hem);

    const hemFur = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 18), parkaTrim));
    hemFur.rotation.x = Math.PI / 2;
    hemFur.scale.set(1.12, 0.78, 1);
    hemFur.position.y = -0.23;
    pelvis.add(hemFur);

    // Articulated insulated legs with knee pads & heavy snow boots (grounded at y = 0)
    (['l', 'r'] as const).forEach((side) => {
      const sign = side === 'l' ? -1 : 1;
      const thighPivot = new THREE.Group();
      thighPivot.name = `nat_thigh_${side}`;
      thighPivot.position.set(sign * 0.2, 0, 0);

      const thighMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.22, 6, 12), slatePants));
      thighMesh.position.y = -0.23;
      thighPivot.add(thighMesh);

      const shinPivot = new THREE.Group();
      shinPivot.name = `nat_shin_${side}`;
      shinPivot.position.set(0, -0.46, 0);

      const kneePad = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.11), titanium));
      kneePad.position.set(0, 0.01, -0.14);
      shinPivot.add(kneePad);

      const shinMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.22, 6, 12), darkMetal));
      shinMesh.position.y = -0.23;
      shinPivot.add(shinMesh);

      const bootTrim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.038, 6, 12), parkaTrim));
      bootTrim.rotation.x = Math.PI / 2;
      bootTrim.position.y = -0.2;
      shinPivot.add(bootTrim);

      const footPivot = new THREE.Group();
      footPivot.name = `nat_foot_${side}`;
      footPivot.position.set(0, -0.46, 0);

      const boot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.1, 0.45), darkMetal));
      boot.position.set(0, -0.05, -0.1);
      footPivot.add(boot);

      const cramponStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.46), orangeRescue);
      cramponStripe.position.set(0, -0.075, -0.1);
      footPivot.add(cramponStripe);

      shinPivot.add(footPivot);
      thighPivot.add(shinPivot);
      pelvis.add(thighPivot);
      rig.limbs.push(thighPivot);
    });

    // Articulated Spine / Insulated Parka Torso
    const spine = new THREE.Group();
    spine.name = 'nat_spine';
    spine.position.set(0, 0.1, 0);
    pelvis.add(spine);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.36, 8, 14), paintMat));
    torso.scale.set(1.25, 1, 0.85);
    torso.position.y = 0.38;
    spine.add(torso);

    // Rescue harness straps across chest
    for (const s of [-1, 1]) {
      const strap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), orangeRescue));
      strap.position.set(s * 0.2, 0.42, -0.26);
      strap.rotation.z = s * -0.1;
      spine.add(strap);
    }

    // Glowing chest beacon core
    const chestRing = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 14), titanium));
    chestRing.position.set(0, 0.48, -0.29);
    spine.add(chestRing);
    const chestGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), auroraGlow);
    chestGlow.scale.set(1, 1, 0.45);
    chestGlow.position.set(0, 0.48, -0.3);
    spine.add(chestGlow);

    // Titanium expedition backpack + twin aurora antennae
    const pack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.26), titanium));
    pack.position.set(0, 0.44, 0.34);
    spine.add(pack);
    const packLamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.06), cyanCrystal);
    packLamp.position.set(0, 0.56, 0.48);
    spine.add(packLamp);
    rig.lampBulbMeshes.push(packLamp);

    for (const s of [-1, 1]) {
      const ant = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.026, 0.62, 8), darkMetal));
      ant.position.set(s * 0.21, 0.96, 0.38);
      ant.rotation.x = -0.14;
      spine.add(ant);
      const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), s < 0 ? auroraGlow : cyanCrystal);
      antTip.position.set(s * 0.21, 1.27, 0.34);
      spine.add(antTip);
    }

    // Fluffy fur collar + 2-segment flowing aurora ribbon scarf
    const furCollar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.095, 8, 16), parkaTrim));
    furCollar.rotation.x = Math.PI / 2;
    furCollar.position.set(0, 0.76, 0);
    spine.add(furCollar);

    const tail1 = new THREE.Group();
    tail1.name = 'nat_tail_1';
    tail1.position.set(0.06, 0.74, 0.32);
    const r1 = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.04), auroraGlow));
    r1.position.y = -0.23;
    tail1.add(r1);
    const tail2 = new THREE.Group();
    tail2.name = 'nat_tail_2';
    tail2.position.set(0, -0.46, 0);
    const r2 = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.032), cyanCrystal));
    r2.position.y = -0.22;
    tail2.add(r2);
    tail1.add(tail2);
    spine.add(tail1);

    // Articulated Head + Fur-trimmed Parka Hood + Panoramic Glowing Goggles
    const head = new THREE.Group();
    head.name = 'nat_head';
    head.position.set(0, 0.85, 0);
    spine.add(head);

    const face = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinTone));
    face.position.y = 0.26;
    head.add(face);

    const hood = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), paintMat));
    hood.position.set(0, 0.29, 0.06);
    head.add(hood);

    const hoodFur = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 8, 16), parkaTrim));
    hoodFur.position.set(0, 0.27, -0.18);
    head.add(hoodFur);

    const gogglesFrame = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.14), darkMetal));
    gogglesFrame.position.set(0, 0.31, -0.24);
    head.add(gogglesFrame);

    const gogglesLens = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.05), cyanCrystal);
    gogglesLens.position.set(0, 0.31, -0.3);
    head.add(gogglesLens);

    // Articulated Arms (shoulder -> elbow/forearm)
    const armL = new THREE.Group();
    armL.name = 'nat_upper_arm_l';
    armL.position.set(-0.48, 0.66, 0);
    armL.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), paintMat)));
    const uL = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.2, 6, 10), paintMat));
    uL.position.y = -0.18;
    armL.add(uL);

    const fL = new THREE.Group();
    fL.name = 'nat_forearm_l';
    fL.position.set(0, -0.35, 0);
    const lL = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 6, 10), slatePants));
    lL.position.y = -0.15;
    fL.add(lL);
    const gloveL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), orangeRescue));
    gloveL.position.y = -0.34;
    fL.add(gloveL);
    armL.add(fL);
    spine.add(armL);
    rig.limbs.push(armL);

    const armR = new THREE.Group();
    armR.name = 'nat_upper_arm_r';
    armR.position.set(0.48, 0.66, 0);
    armR.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), paintMat)));
    const uR = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.2, 6, 10), paintMat));
    uR.position.y = -0.18;
    armR.add(uR);

    const fR = new THREE.Group();
    fR.name = 'nat_forearm_r';
    fR.position.set(0, -0.35, 0);
    const lR = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 6, 10), slatePants));
    lR.position.y = -0.15;
    fR.add(lR);
    const gloveR = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), orangeRescue));
    gloveR.position.y = -0.34;
    fR.add(gloveR);

    // Compact glowing aurora ice-beacon wand held by right hand
    const beacon = new THREE.Group();
    beacon.position.set(0, -0.34, -0.06);
    const shaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.95, 8), titanium));
    shaft.position.y = -0.32;
    beacon.add(shaft);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), cyanCrystal);
    crystal.scale.set(0.75, 1.45, 0.75);
    crystal.position.y = -0.88;
    beacon.add(crystal);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 14), auroraGlow);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = -0.86;
    beacon.add(haloRing);
    fR.add(beacon);

    armR.add(fR);
    spine.add(armR);
    rig.limbs.push(armR);
  },
};

export default objectPlugin;
