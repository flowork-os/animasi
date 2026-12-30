import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

/**
 * Satria Bintang — flagship hero protagonist with beveled sculpted chest armor,
 * rounded helmet dome + golden V-crest, articulated legs/arms, twin-thruster jetpack,
 * flowing layered cape (`hero_cape`), Perisai Bintang holo-shield, and Blaster Bintang Nova.
 */
const objectPlugin: ObjectPlugin = {
  order: 10,
  id: 'satria_bintang',
  name: 'Satria Bintang',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#4f46e5',
  defaultScale: 1.08,
  halfExtents: { x: 0.56, y: 1.38, z: 0.56 },
  mass: 95,
  maxSpeed: 16,
  tags: [
    'satria',
    'bintang',
    'utama',
    'hero',
    'pemeran utama',
    'karakter',
    'kapten',
    'nova',
    'perisai',
    'blaster',
    'sayap',
  ],
  description:
    'Pemeran utama Satria Bintang berarmor sculpted putih-indigo & emas, helm berbevel V-crest, jubah berkibar berlapis, Perisai Bintang holo, jetpack kembar, dan Blaster Bintang Nova (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const pearlArmor = mat('#f8fafc', 0.22, 0.26);
    const navyJoint = mat('#1e1b4b', 0.44, 0.52);
    const skinTone = mat('#f6c9a8', 0.54, 0.02);
    const hairDark = mat('#0f172a', 0.62, 0.1);
    const goldTrim = mat('#fbbf24', 0.18, 0.88, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.42,
    });
    const starGlow = mat('#67e8f9', 0.08, 0.15, {
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 2.1,
    });
    const shieldGlass = mat('#38bdf8', 0.1, 0.22, {
      emissive: new THREE.Color('#06b6d4'),
      emissiveIntensity: 1.25,
      transparent: true,
      opacity: 0.58,
    });
    const capeMat = mat('#e11d48', 0.48, 0.08, {
      emissive: new THREE.Color('#9f1239'),
      emissiveIntensity: 0.16,
    });

    // Sculpted articulated legs pivoted at hip y = 1.0 (boots cleanly grounded at y = 0)
    const legOffsets = [-0.24, 0.24];
    const legNames = ['roblox_leg_l', 'roblox_leg_r'];
    legOffsets.forEach((xOff, i) => {
      const legPivot = new THREE.Group();
      legPivot.name = legNames[i];
      legPivot.position.set(xOff, 1.0, 0);

      // Rounded athletic thigh
      const thigh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.24, 6, 12), navyJoint));
      thigh.scale.set(1, 1, 1.06);
      thigh.position.y = -0.26;
      legPivot.add(thigh);

      // Sculpted thigh armor plate
      const thighPlate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.12), pearlArmor));
      thighPlate.position.set(0, -0.24, -0.15);
      legPivot.add(thighPlate);

      // Armored knee joint disc
      const kneeDisc = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), navyJoint));
      kneeDisc.position.set(0, -0.5, -0.02);
      legPivot.add(kneeDisc);
      const kneeCap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.12), goldTrim));
      kneeCap.position.set(0, -0.5, -0.19);
      kneeCap.rotation.x = -0.12;
      legPivot.add(kneeCap);

      // Tapered armored shin greave & sculpted rocket boot
      const greave = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.42, 12), pearlArmor));
      greave.position.set(0, -0.72, 0.01);
      legPivot.add(greave);
      const shinStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), goldTrim);
      shinStripe.position.set(0, -0.72, -0.17);
      legPivot.add(shinStripe);

      const bootGeo = buildProfileExtrude(
        [
          [-0.2, 0.02],
          [0.29, 0.02],
          [0.32, 0.12],
          [0.2, 0.22],
          [-0.18, 0.22],
        ],
        0.34,
        0.035,
        0.025,
        2,
      );
      const boot = shadow(new THREE.Mesh(bootGeo, pearlArmor));
      boot.position.set(0, -1.0, 0);
      legPivot.add(boot);

      const soleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.5), starGlow);
      soleGlow.position.set(0, -0.97, -0.05);
      legPivot.add(soleGlow);

      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Tapered heroic V-frame torso (beveled chest profile!)
    const pelvis = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.24, 12), navyJoint));
    pelvis.scale.set(1.28, 1, 0.72);
    pelvis.position.set(0, 1.04, 0);
    bodyGroup.add(pelvis);

    const abCore = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.33, 0.42, 12), navyJoint));
    abCore.scale.set(1.18, 1, 0.68);
    abCore.position.set(0, 1.32, 0);
    bodyGroup.add(abCore);

    const chestGeo = buildProfileExtrude(
      [
        [-0.26, 1.42],
        [0.28, 1.42],
        [0.35, 1.72],
        [0.24, 1.98],
        [-0.24, 1.98],
      ],
      0.98,
      0.09,
      0.05,
      3,
    );
    const chest = shadow(new THREE.Mesh(chestGeo, paintMat));
    bodyGroup.add(chest);

    // Sculpted layered pearl chestplate + golden collar & wing lapels
    const breastplate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.14), pearlArmor));
    breastplate.position.set(0, 1.66, -0.28);
    breastplate.rotation.x = -0.08;
    bodyGroup.add(breastplate);

    const collar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 16), goldTrim));
    collar.rotation.x = Math.PI / 2 - 0.1;
    collar.scale.set(1.38, 0.88, 1);
    collar.position.set(0, 1.98, 0.0);
    bodyGroup.add(collar);

    // Golden belt with beveled pouches & glowing cyan star buckle
    const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.5), goldTrim));
    belt.position.set(0, 1.12, 0);
    bodyGroup.add(belt);
    for (const sx of [-0.3, 0.3]) {
      const pouch = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.14), pearlArmor));
      pouch.position.set(sx, 1.12, -0.24);
      bodyGroup.add(pouch);
    }
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starGlow);
    buckle.scale.set(1.1, 0.85, 0.5);
    buckle.position.set(0, 1.12, -0.3);
    bodyGroup.add(buckle);

    // Radiant Star Energy Core on chest (-Z forward)
    const coreRing = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.036, 8, 18), goldTrim));
    coreRing.position.set(0, 1.66, -0.37);
    bodyGroup.add(coreRing);
    const starCoreA = new THREE.Mesh(new THREE.OctahedronGeometry(0.155, 0), starGlow);
    starCoreA.scale.set(1, 1, 0.42);
    starCoreA.position.set(0, 1.66, -0.38);
    bodyGroup.add(starCoreA);
    const starCoreB = new THREE.Mesh(new THREE.OctahedronGeometry(0.155, 0), starGlow);
    starCoreB.scale.set(1, 1, 0.42);
    starCoreB.rotation.z = Math.PI / 4;
    starCoreB.position.set(0, 1.66, -0.38);
    bodyGroup.add(starCoreB);

    // Twin sculpted Star Jetpack Thrusters on back (+Z)
    const packBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.64, 0.24), pearlArmor));
    packBody.position.set(0, 1.64, 0.38);
    bodyGroup.add(packBody);
    for (const s of [-1, 1]) {
      const pod = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.54, 14), navyJoint));
      pod.position.set(s * 0.26, 1.56, 0.5);
      bodyGroup.add(pod);
      const podCap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), goldTrim);
      podCap.position.set(s * 0.26, 1.83, 0.5);
      bodyGroup.add(podCap);

      const wingFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.065), goldTrim));
      wingFin.position.set(s * 0.56, 1.8, 0.47);
      wingFin.rotation.z = s * 0.38;
      wingFin.rotation.y = s * -0.22;
      bodyGroup.add(wingFin);

      const nozzleGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.1, 12), starGlow);
      nozzleGlow.position.set(s * 0.26, 1.27, 0.5);
      bodyGroup.add(nozzleGlow);
    }

    // Flowing layered crimson-rose cape (`hero_cape`)
    const capeGroup = new THREE.Group();
    capeGroup.name = 'hero_cape';
    capeGroup.position.set(0, 1.9, 0.58);
    const capeBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.54, 0.055), capeMat));
    capeBody.position.set(0, -0.77, 0.06);
    capeGroup.add(capeBody);
    const capeTrim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.075), goldTrim);
    capeTrim.position.set(0, -1.5, 0.06);
    capeGroup.add(capeTrim);
    for (const sx of [-0.54, 0.54]) {
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), goldTrim);
      clasp.position.set(sx * 0.72, -0.02, 0.05);
      capeGroup.add(clasp);
    }
    capeGroup.rotation.x = 0.24;
    bodyGroup.add(capeGroup);

    // Sculpted Hero Head + Rounded Pearl Helmet + Golden V-Crest
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.38, 0);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10), navyJoint);
    neck.position.set(0, -0.32, 0);
    headGroup.add(neck);

    const faceCore = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), skinTone));
    faceCore.scale.set(1.0, 1.04, 0.96);
    headGroup.add(faceCore);

    const helmetDome = shadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.325, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), pearlArmor),
    );
    helmetDome.position.set(0, 0.05, 0.02);
    headGroup.add(helmetDome);

    const helmetBack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.26), hairDark));
    helmetBack.position.set(0, -0.08, 0.18);
    headGroup.add(helmetBack);

    // Wraparound visor band + glowing angled hero eyes
    const visorBand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16, 1, false, Math.PI - 0.95, 1.9), navyJoint);
    visorBand.position.set(0, 0.04, -0.02);
    headGroup.add(visorBand);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.055), starGlow);
      eye.position.set(s * 0.125, 0.04, -0.29);
      eye.rotation.z = s * 0.14;
      headGroup.add(eye);

      const earFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.24), goldTrim));
      earFin.position.set(s * 0.33, 0.1, 0.03);
      earFin.rotation.z = s * -0.24;
      headGroup.add(earFin);

      const crestWing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.065), goldTrim));
      crestWing.position.set(s * 0.21, 0.39, -0.26);
      crestWing.rotation.z = s * 0.48;
      headGroup.add(crestWing);
    }

    const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), starGlow);
    crestGem.scale.set(0.95, 1.15, 0.55);
    crestGem.position.set(0, 0.31, -0.32);
    headGroup.add(crestGem);

    bodyGroup.add(headGroup);

    // Left arm with rounded shoulder pauldron + glowing Perisai Bintang holo-shield
    const armLPivot = new THREE.Group();
    armLPivot.name = 'roblox_arm_l';
    armLPivot.position.set(-0.72, 1.9, 0);

    const padL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), pearlArmor));
    padL.position.set(-0.04, -0.02, 0);
    padL.rotation.z = 0.28;
    armLPivot.add(padL);
    const padTrimL = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 6, 14), goldTrim);
    padTrimL.rotation.x = Math.PI / 2;
    padTrimL.rotation.y = 0.28;
    padTrimL.position.set(-0.04, -0.02, 0);
    armLPivot.add(padTrimL);

    const armLMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.56, 6, 10), navyJoint));
    armLMesh.position.y = -0.42;
    armLPivot.add(armLMesh);

    const cuffL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.28, 10), pearlArmor));
    cuffL.position.y = -0.74;
    armLPivot.add(cuffL);
    const handL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), pearlArmor));
    handL.position.y = -0.92;
    armLPivot.add(handL);

    // Holo Star Shield mounted on outer forearm
    const shieldGroup = new THREE.Group();
    shieldGroup.name = 'satria_holo_shield';
    shieldGroup.position.set(-0.3, -0.62, -0.1);
    shieldGroup.rotation.y = Math.PI / 2;
    const shieldDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.055, 6), shieldGlass);
    shieldDisk.rotation.x = Math.PI / 2;
    shieldGroup.add(shieldDisk);
    const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 6, 6), goldTrim);
    shieldGroup.add(shieldRim);
    const shieldStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starGlow);
    shieldStar.scale.set(1, 1, 0.45);
    shieldStar.position.z = 0.04;
    shieldGroup.add(shieldStar);
    armLPivot.add(shieldGroup);

    bodyGroup.add(armLPivot);
    rig.limbs.push(armLPivot);

    // Right arm wielding signature BLASTER BINTANG NOVA
    const armRPivot = new THREE.Group();
    armRPivot.name = 'roblox_arm_r';
    armRPivot.position.set(0.72, 1.9, 0);

    const padR = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), pearlArmor));
    padR.position.set(0.04, -0.02, 0);
    padR.rotation.z = -0.28;
    armRPivot.add(padR);
    const padTrimR = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 6, 14), goldTrim);
    padTrimR.rotation.x = Math.PI / 2;
    padTrimR.rotation.y = -0.28;
    padTrimR.position.set(0.04, -0.02, 0);
    armRPivot.add(padTrimR);

    const armRMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.54, 6, 10), navyJoint));
    armRMesh.position.y = -0.41;
    armRPivot.add(armRMesh);
    const cuffR = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.26, 10), pearlArmor));
    cuffR.position.y = -0.73;
    armRPivot.add(cuffR);

    const blaster = new THREE.Group();
    blaster.name = 'satria_nova_blaster';
    blaster.position.set(0.04, -0.82, -0.18);
    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.96, 0.34), pearlArmor));
    chassis.position.set(0, -0.24, 0);
    blaster.add(chassis);
    const grip = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.22), navyJoint));
    grip.position.set(0, 0.08, 0.22);
    blaster.add(grip);
    const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.14, 0.94, 14), navyJoint));
    barrel.position.set(0, -0.92, -0.02);
    blaster.add(barrel);
    for (const cy of [-0.62, -0.88, -1.14]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 6, 14), starGlow);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(0, cy, -0.02);
      blaster.add(coil);
    }
    const railFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.18), goldTrim));
    railFin.position.set(0, -0.34, -0.22);
    blaster.add(railFin);
    const muzzleStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), starGlow);
    muzzleStar.position.set(0, -1.42, -0.02);
    blaster.add(muzzleStar);

    armRPivot.add(blaster);
    armRPivot.rotation.x = 1.38;
    bodyGroup.add(armRPivot);
    rig.limbs.push(armRPivot);
  },
};

export default objectPlugin;
