import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 13,
  id: "robot_unit",
  name: "RoboCop Cyber",
  category: "karakter",
  interaction: "character",
  defaultColor: "#38bdf8",
  defaultScale: 1.04,
  halfExtents: { x: 0.48, y: 1.02, z: 0.48 },
  mass: 165,
  maxSpeed: 12,
  tags: ["robocop", "robot", "polisi", "cyber", "karakter", "laser", "senjata"],
  description: "RoboCop Cyber lapis baja dengan visor polisi, sirine punggung, dan Meriam Laser Plasma penghancur (E).",
  build3D({ rig, bodyGroup, paintMat }) {
    const chromeMat = mat('#cbd5e1', 0.22, 0.85);
    const armorMat = mat('#1e293b', 0.34, 0.72);
    const gunMat = mat('#0f172a', 0.32, 0.78);
    const laserGlowMat = mat('#f43f5e', 0.1, 0.08, {
      emissive: new THREE.Color('#f43f5e'),
      emissiveIntensity: 2.3,
    });
    const cyanGlowMat = mat('#38bdf8', 0.12, 0.1, {
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 1.7,
    });
    const badgeGoldMat = mat('#fbbf24', 0.24, 0.82, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.55,
    });

    // Armored torso chestplate
    const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.46), paintMat));
    torso.position.set(0, 1.15, 0);
    bodyGroup.add(torso);

    const chestPlate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.46, 0.5), chromeMat));
    chestPlate.position.set(0, 1.32, -0.02);
    bodyGroup.add(chestPlate);

    // Cyber police arc core + gold shield badge
    const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), laserGlowMat);
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 1.28, -0.26);
    bodyGroup.add(chestCore);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), badgeGoldMat);
    badge.position.set(-0.24, 1.38, -0.27);
    bodyGroup.add(badge);

    // Tactical back jetpack + pulsing red/blue cyber police beacons
    const pack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.24), armorMat));
    pack.position.set(0, 1.24, 0.3);
    bodyGroup.add(pack);
    const beaconRed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.14), laserGlowMat);
    beaconRed.position.set(-0.15, 1.59, 0.3);
    bodyGroup.add(beaconRed);
    const beaconBlue = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.14), cyanGlowMat);
    beaconBlue.position.set(0.15, 1.59, 0.3);
    bodyGroup.add(beaconBlue);

    // Sculpted RoboCop helmet + tactical red-cyan visor
    const head = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.46), chromeMat));
    head.position.set(0, 1.82, 0);
    bodyGroup.add(head);

    const helmetCrest = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.5), armorMat));
    helmetCrest.position.set(0, 2.06, 0);
    bodyGroup.add(helmetCrest);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.08), laserGlowMat);
    visor.position.set(0, 1.84, -0.24);
    bodyGroup.add(visor);

    const jawGuard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.14), armorMat));
    jawGuard.position.set(0, 1.66, -0.2);
    bodyGroup.add(jawGuard);

    // Heavy cyber greaves / legs
    for (const s of [-0.19, 0.19]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(s, 0.78, 0);
      const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.3), armorMat));
      leg.position.y = -0.39;
      legPivot.add(leg);
      const knee = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.16, 0.33), chromeMat));
      knee.position.set(0, -0.34, -0.04);
      legPivot.add(knee);
      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    }

    // Left arm with armored pauldron & cyber shield cuff
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.54, 1.46, 0);
    const leftPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.36), chromeMat));
    leftPad.position.y = -0.04;
    leftArmPivot.add(leftPad);
    const leftArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.24), paintMat));
    leftArm.position.y = -0.36;
    leftArmPivot.add(leftArm);
    const shieldCuff = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.32), cyanGlowMat));
    shieldCuff.position.set(-0.04, -0.58, -0.04);
    leftArmPivot.add(shieldCuff);
    bodyGroup.add(leftArmPivot);
    rig.limbs.push(leftArmPivot);

    // Right arm with heavy forearm-mounted Meriam Laser Plasma Cyber!
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.55, 1.46, 0);
    const rightPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.36), chromeMat));
    rightPad.position.y = -0.04;
    rightArmPivot.add(rightPad);
    const rightArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), paintMat));
    rightArm.position.y = -0.28;
    rightArmPivot.add(rightArm);

    const cannonGroup = new THREE.Group();
    cannonGroup.name = 'robocop_plasma_cannon';
    cannonGroup.position.set(0.08, -0.46, -0.18);
    const housing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.86), gunMat));
    cannonGroup.add(housing);
    const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.92, 10), chromeMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.68);
    cannonGroup.add(barrel);
    for (const cz of [-0.46, -0.7, -0.92]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 6, 12), laserGlowMat);
      coil.position.set(0, 0.02, cz);
      cannonGroup.add(coil);
    }
    const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), cyanGlowMat);
    emitter.position.set(0, 0.02, -1.14);
    cannonGroup.add(emitter);
    rightArmPivot.add(cannonGroup);
    rightArmPivot.rotation.x = 0.22;

    bodyGroup.add(rightArmPivot);
    rig.limbs.push(rightArmPivot);
  },
};

export default objectPlugin;
