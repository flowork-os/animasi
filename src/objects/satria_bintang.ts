import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

/**
 * Satria Bintang — flagship main protagonist hero designed to stand out sharply
 * against every map biome (green meadows, twilight sakura valley, desert, lava,
 * or neon cyberpunk). Uses R6-compatible limb pivot names plus `hero_cape` so
 * smooth walk-phase and dynamic cape flutter animations work automatically.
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
    'Pemeran utama Satria Bintang berarmor putih-indigo & emas, jubah berkibar, Perisai Bintang holo, jetpack kembar, dan Blaster Bintang Nova (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const pearlArmor = mat('#f8fafc', 0.24, 0.22);
    const navyJoint = mat('#1e1b4b', 0.46, 0.48);
    const skinTone = mat('#f6c9a8', 0.56, 0.02);
    const hairDark = mat('#0f172a', 0.65, 0.08);
    const goldTrim = mat('#fbbf24', 0.2, 0.85, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.45,
    });
    const starGlow = mat('#67e8f9', 0.1, 0.15, {
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 2.2,
    });
    const shieldGlass = mat('#38bdf8', 0.12, 0.2, {
      emissive: new THREE.Color('#06b6d4'),
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: 0.58,
    });
    const capeMat = mat('#e11d48', 0.52, 0.08, {
      emissive: new THREE.Color('#9f1239'),
      emissiveIntensity: 0.18,
    });

    // Legs pivoted at hip y = 1.0 (feet grounded cleanly at y = 0)
    const legOffsets = [-0.25, 0.25];
    const legNames = ['roblox_leg_l', 'roblox_leg_r'];
    legOffsets.forEach((xOff, i) => {
      const legPivot = new THREE.Group();
      legPivot.name = legNames[i];
      legPivot.position.set(xOff, 1.0, 0);

      const thigh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.44), navyJoint));
      thigh.position.y = -0.27;
      legPivot.add(thigh);

      const boot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.46, 0.5), pearlArmor));
      boot.position.set(0, -0.77, -0.02);
      legPivot.add(boot);

      const kneeGuard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.12), goldTrim));
      kneeGuard.position.set(0, -0.52, -0.24);
      legPivot.add(kneeGuard);

      const soleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.07, 0.52), starGlow);
      soleGlow.position.set(0, -0.96, -0.02);
      legPivot.add(soleGlow);

      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Heroic Torso (paintMat allows live color customization in Inspector)
    const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.98, 0.52), paintMat));
    torso.position.set(0, 1.49, 0);
    bodyGroup.add(torso);

    // Layered pearl-white chestplate + golden collar guard
    const breastplate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.16), pearlArmor));
    breastplate.position.set(0, 1.63, -0.26);
    bodyGroup.add(breastplate);

    const collar = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.56), goldTrim));
    collar.position.set(0, 1.98, 0);
    bodyGroup.add(collar);

    // Golden belt with glowing cyan buckle
    const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.15, 0.58), goldTrim));
    belt.position.set(0, 1.07, 0);
    bodyGroup.add(belt);
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starGlow);
    buckle.scale.set(1.1, 0.85, 0.5);
    buckle.position.set(0, 1.07, -0.32);
    bodyGroup.add(buckle);

    // Signature radiant Star Energy Core on chest (-Z forward)
    const coreRing = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.036, 8, 16), goldTrim));
    coreRing.position.set(0, 1.63, -0.36);
    bodyGroup.add(coreRing);

    const starCoreA = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starGlow);
    starCoreA.scale.set(1, 1, 0.45);
    starCoreA.position.set(0, 1.63, -0.37);
    bodyGroup.add(starCoreA);

    const starCoreB = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starGlow);
    starCoreB.scale.set(1, 1, 0.45);
    starCoreB.rotation.z = Math.PI / 4;
    starCoreB.position.set(0, 1.63, -0.37);
    bodyGroup.add(starCoreB);

    // Twin Star Jetpack Thrusters on back (+Z)
    const packBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.28), pearlArmor));
    packBody.position.set(0, 1.62, 0.36);
    bodyGroup.add(packBody);

    for (const s of [-1, 1]) {
      const pod = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.52, 12), navyJoint));
      pod.position.set(s * 0.27, 1.56, 0.48);
      bodyGroup.add(pod);

      const wingFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.08), goldTrim));
      wingFin.position.set(s * 0.52, 1.78, 0.45);
      wingFin.rotation.z = s * 0.34;
      wingFin.rotation.y = s * -0.18;
      bodyGroup.add(wingFin);

      const nozzleGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.1, 10), starGlow);
      nozzleGlow.position.set(s * 0.27, 1.28, 0.48);
      bodyGroup.add(nozzleGlow);
    }

    // Flowing crimson-rose cape mounted cleanly behind jetpack pods so SimulatorViewport animates dynamic flutter without clipping
    const capeGroup = new THREE.Group();
    capeGroup.name = 'hero_cape';
    capeGroup.position.set(0, 1.88, 0.58);

    const capeBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.56, 0.065), capeMat));
    capeBody.position.set(0, -0.78, 0.06);
    capeGroup.add(capeBody);

    const capeTrim = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.08), goldTrim);
    capeTrim.position.set(0, -1.5, 0.06);
    capeGroup.add(capeTrim);

    capeGroup.rotation.x = 0.24;
    bodyGroup.add(capeGroup);

    // Expressive Hero Head + Pearl Helmet + Iconic Golden V-Crest Wings
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.38, 0);

    const faceCore = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.54, 0.56), skinTone));
    headGroup.add(faceCore);

    const helmetDome = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.36, 0.66), pearlArmor));
    helmetDome.position.set(0, 0.2, 0.02);
    headGroup.add(helmetDome);

    const helmetBack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.42, 0.22), hairDark));
    helmetBack.position.set(0, -0.04, 0.24);
    headGroup.add(helmetBack);

    const visorBand = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.15, 0.09), navyJoint);
    visorBand.position.set(0, 0.06, -0.29);
    headGroup.add(visorBand);

    for (const s of [-1, 1]) {
      // Glowing cyan hero eyes on visor
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.085, 0.06), starGlow);
      eye.position.set(s * 0.14, 0.06, -0.33);
      eye.rotation.z = s * 0.12;
      headGroup.add(eye);

      // Sleek sculpted golden helmet cheek fins
      const earFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.24), goldTrim));
      earFin.position.set(s * 0.36, 0.12, 0.04);
      earFin.rotation.z = s * -0.25;
      headGroup.add(earFin);

      // Iconic Golden Star V-Crest antlers/wings above forehead (instant main-hero silhouette!)
      const crestWing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.095, 0.07), goldTrim));
      crestWing.position.set(s * 0.22, 0.43, -0.32);
      crestWing.rotation.z = s * 0.46;
      headGroup.add(crestWing);
    }

    const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), starGlow);
    crestGem.scale.set(0.95, 1.15, 0.55);
    crestGem.position.set(0, 0.36, -0.36);
    headGroup.add(crestGem);

    bodyGroup.add(headGroup);

    // Left arm with armored shoulder pauldron + glowing Perisai Bintang holo-shield
    const armLPivot = new THREE.Group();
    armLPivot.name = 'roblox_arm_l';
    armLPivot.position.set(-0.76, 1.92, 0);

    const padL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.56), pearlArmor));
    padL.position.set(-0.02, -0.02, 0);
    padL.rotation.z = 0.18;
    armLPivot.add(padL);
    const padTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.6), goldTrim);
    padTrimL.position.set(-0.02, 0.08, 0);
    padTrimL.rotation.z = 0.18;
    armLPivot.add(padTrimL);

    const armLMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.92, 0.4), navyJoint));
    armLMesh.position.y = -0.45;
    armLPivot.add(armLMesh);

    const cuffL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.45), pearlArmor));
    cuffL.position.y = -0.78;
    armLPivot.add(cuffL);

    // Holo Star Shield mounted on outer forearm
    const shieldGroup = new THREE.Group();
    shieldGroup.name = 'satria_holo_shield';
    shieldGroup.position.set(-0.32, -0.62, -0.1);
    shieldGroup.rotation.y = Math.PI / 2;

    const shieldDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 6), shieldGlass);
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

    // Right arm wielding signature BLASTER BINTANG NOVA pointed boldly forward (-Y -> -Z when raised!)
    const armRPivot = new THREE.Group();
    armRPivot.name = 'roblox_arm_r';
    armRPivot.position.set(0.76, 1.92, 0);

    const padR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.56), pearlArmor));
    padR.position.set(0.02, -0.02, 0);
    padR.rotation.z = -0.18;
    armRPivot.add(padR);
    const padTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.6), goldTrim);
    padTrimR.position.set(0.02, 0.08, 0);
    padTrimR.rotation.z = -0.18;
    armRPivot.add(padTrimR);

    const armRMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.4), navyJoint));
    armRMesh.position.y = -0.44;
    armRPivot.add(armRMesh);

    const cuffR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.45), pearlArmor));
    cuffR.position.y = -0.76;
    armRPivot.add(cuffR);

    // Signature Star Nova Cannon aligned along armRPivot local -Y (becomes forward -Z!)
    const blaster = new THREE.Group();
    blaster.name = 'satria_nova_blaster';
    blaster.position.set(0.04, -0.82, -0.18);

    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.96, 0.34), pearlArmor));
    chassis.position.set(0, -0.24, 0);
    blaster.add(chassis);

    const grip = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.22), navyJoint));
    grip.position.set(0, 0.08, 0.22);
    blaster.add(grip);

    const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.92, 12), navyJoint));
    barrel.position.set(0, -0.92, -0.02);
    blaster.add(barrel);

    for (const cy of [-0.62, -0.88, -1.14]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.03, 6, 14), starGlow);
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
