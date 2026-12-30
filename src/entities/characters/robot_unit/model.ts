import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 13,
  id: 'robot_unit',
  name: 'RoboCop Cyber',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#38bdf8',
  defaultScale: 1.04,
  halfExtents: { x: 0.48, y: 1.02, z: 0.48 },
  mass: 165,
  maxSpeed: 12,
  tags: ['robocop', 'robot', 'polisi', 'cyber', 'karakter', 'laser', 'senjata'],
  description:
    'RoboCop Cyber lapis baja sculpted dengan helm visor bundar, sirine punggung, sendi hidraulik lutut-siku, sepatu armor, dan Meriam Laser Plasma penghancur (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const chromeMat = mat('#cbd5e1', 0.2, 0.88);
    const armorMat = mat('#1e293b', 0.34, 0.72);
    const gunMat = mat('#0f172a', 0.3, 0.8);
    const laserGlowMat = mat('#f43f5e', 0.1, 0.08, {
      emissive: new THREE.Color('#f43f5e'),
      emissiveIntensity: 2.2,
    });
    const cyanGlowMat = mat('#38bdf8', 0.12, 0.1, {
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 1.7,
    });
    const badgeGoldMat = mat('#fbbf24', 0.22, 0.84, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.5,
    });

    // Articulated abdomen & beveled armored chest
    const pelvis = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.4), armorMat));
    pelvis.position.set(0, 0.82, 0);
    bodyGroup.add(pelvis);

    const waist = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.24, 12), gunMat));
    waist.scale.set(1.18, 1, 0.76);
    waist.position.set(0, 1.0, 0);
    bodyGroup.add(waist);

    const chestGeo = buildProfileExtrude(
      [
        [-0.22, 1.08],
        [0.24, 1.08],
        [0.3, 1.38],
        [0.2, 1.56],
        [-0.2, 1.56],
      ],
      0.84,
      0.07,
      0.04,
      3,
    );
    const chest = shadow(new THREE.Mesh(chestGeo, chromeMat));
    bodyGroup.add(chest);

    const paintTrim = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.42), paintMat));
    paintTrim.position.set(0, 1.4, -0.02);
    bodyGroup.add(paintTrim);

    // Cyber police arc core + gold shield badge
    const coreHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.08, 14), gunMat);
    coreHousing.rotation.x = Math.PI / 2;
    coreHousing.position.set(0, 1.3, -0.29);
    bodyGroup.add(coreHousing);
    const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.09, 14), laserGlowMat);
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 1.3, -0.3);
    bodyGroup.add(chestCore);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), badgeGoldMat);
    badge.position.set(-0.26, 1.39, -0.29);
    bodyGroup.add(badge);

    // Tactical back power pack + twin pulsing red/blue siren domes
    const pack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.24), armorMat));
    pack.position.set(0, 1.28, 0.34);
    bodyGroup.add(pack);
    for (const [sx, bm] of [
      [-0.16, laserGlowMat],
      [0.16, cyanGlowMat],
    ] as const) {
      const sirenBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 10), gunMat);
      sirenBase.position.set(sx, 1.58, 0.34);
      bodyGroup.add(sirenBase);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.12, 12), bm);
      dome.position.set(sx, 1.66, 0.34);
      bodyGroup.add(dome);
    }

    // Rounded RoboCop helmet + recessed wraparound visor + chin guard + ear hubs
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 10), gunMat);
    neck.position.set(0, 1.6, 0);
    bodyGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.84, 0);
    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), chromeMat));
    skull.scale.set(0.96, 1.02, 1.04);
    headGroup.add(skull);

    const crest = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.44), armorMat));
    crest.position.set(0, 0.25, 0.0);
    headGroup.add(crest);

    const visorBand = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 0.105, 16, 1, false, Math.PI - 1.0, 2.0), gunMat);
    visorBand.position.set(0, 0.03, -0.02);
    headGroup.add(visorBand);
    const visorGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.274, 0.274, 0.055, 16, 1, false, Math.PI - 0.85, 1.7), laserGlowMat);
    visorGlow.position.set(0, 0.03, -0.02);
    headGroup.add(visorGlow);

    const jawGuard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.18), armorMat));
    jawGuard.position.set(0, -0.16, -0.18);
    headGroup.add(jawGuard);

    for (const sx of [-1, 1]) {
      const earHub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 12), armorMat);
      earHub.rotation.z = Math.PI / 2;
      earHub.position.set(sx * 0.27, 0.02, 0);
      headGroup.add(earHub);
      const earLed = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 10), cyanGlowMat);
      earLed.rotation.z = Math.PI / 2;
      earLed.position.set(sx * 0.27, 0.02, 0);
      headGroup.add(earLed);
    }
    bodyGroup.add(headGroup);

    // Sculpted hydraulic legs with spherical knees & armored sabaton boots
    for (const s of [-0.19, 0.19]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(s, 0.78, 0);

      const thigh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 12), armorMat));
      thigh.position.y = -0.18;
      legPivot.add(thigh);

      const knee = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), chromeMat));
      knee.position.set(0, -0.36, -0.02);
      legPivot.add(knee);

      const shin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.34, 12), chromeMat));
      shin.position.set(0, -0.54, 0.0);
      legPivot.add(shin);

      const boot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.38), armorMat));
      boot.position.set(0, -0.7, -0.05);
      legPivot.add(boot);

      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    }

    // Left arm with rounded pauldron, piston elbow, and cyber shield gauntlet
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.54, 1.46, 0);
    const leftPad = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), chromeMat));
    leftPad.rotation.z = 0.32;
    leftArmPivot.add(leftPad);
    const leftArm = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 6, 10), paintMat));
    leftArm.position.y = -0.34;
    leftArmPivot.add(leftArm);
    const elbowL = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), gunMat);
    elbowL.position.y = -0.34;
    leftArmPivot.add(elbowL);
    const shieldCuff = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 0.24, 10), cyanGlowMat));
    shieldCuff.position.set(-0.02, -0.56, -0.02);
    leftArmPivot.add(shieldCuff);
    bodyGroup.add(leftArmPivot);
    rig.limbs.push(leftArmPivot);

    // Right arm with sculpted heavy forearm-mounted Meriam Laser Plasma
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.55, 1.46, 0);
    const rightPad = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), chromeMat));
    rightPad.rotation.z = -0.32;
    rightArmPivot.add(rightPad);
    const rightArm = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.38, 6, 10), paintMat));
    rightArm.position.y = -0.3;
    rightArmPivot.add(rightArm);

    const cannonGroup = new THREE.Group();
    cannonGroup.name = 'robocop_plasma_cannon';
    cannonGroup.position.set(0.08, -0.46, -0.18);
    const housing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.86), gunMat));
    cannonGroup.add(housing);
    const shroud = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.64), chromeMat));
    shroud.position.set(0, 0.1, -0.14);
    cannonGroup.add(shroud);
    const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.105, 0.94, 12), chromeMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.68);
    cannonGroup.add(barrel);
    for (const cz of [-0.46, -0.7, -0.92]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.026, 6, 12), laserGlowMat);
      coil.position.set(0, 0.02, cz);
      cannonGroup.add(coil);
    }
    const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.098, 10, 10), cyanGlowMat);
    emitter.position.set(0, 0.02, -1.14);
    cannonGroup.add(emitter);
    rightArmPivot.add(cannonGroup);
    rightArmPivot.rotation.x = 0.22;

    bodyGroup.add(rightArmPivot);
    rig.limbs.push(rightArmPivot);
  },
};

export default objectPlugin;
