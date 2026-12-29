import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 54,
  id: 'ninja_unit',
  name: 'Ninja Katana',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#0f172a',
  defaultScale: 1.0,
  halfExtents: { x: 0.56, y: 1.32, z: 0.56 },
  mass: 75,
  maxSpeed: 15,
  tags: ['ninja', 'samurai', 'katana', 'pedang', 'karakter', 'neon', 'tempur', 'cyberpunk'],
  description: 'Karakter Ninja lincah lengkap dengan ikat kepala berkibar, visor neon, dan Pedang Katana bercahaya.',
  build3D({ rig, bodyGroup, paintMat }) {
    const clothDark = mat('#111827', 0.62, 0.08);
    const armorTrim = mat('#334155', 0.36, 0.55);
    const skinTone = mat('#f5c6a5', 0.55, 0.02);
    const crimsonAccent = mat('#ef4444', 0.32, 0.15, {
      emissive: new THREE.Color('#dc2626'),
      emissiveIntensity: 0.45,
    });
    const bladeGlow = mat('#e0f2fe', 0.14, 0.92, {
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.9,
    });
    const visorGlow = mat('#38bdf8', 0.2, 0.1, {
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 1.5,
    });

    // Legs pivoted at hip y = 1.0 (R6-compatible pivot names so smooth walk-phase animation works automatically!)
    const legOffsets = [-0.25, 0.25];
    const legNames = ['roblox_leg_l', 'roblox_leg_r'];
    legOffsets.forEach((xOff, i) => {
      const legPivot = new THREE.Group();
      legPivot.name = legNames[i];
      legPivot.position.set(xOff, 1.0, 0);

      const thigh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.92, 0.46), clothDark));
      thigh.position.y = -0.46;
      legPivot.add(thigh);

      const shinGuard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.5), armorTrim));
      shinGuard.position.y = -0.78;
      legPivot.add(shinGuard);

      const ankleWrap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.52), crimsonAccent);
      ankleWrap.position.y = -0.6;
      legPivot.add(ankleWrap);

      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Torso (uses paintMat so color picker switches ninja tunic / neon clan colors!)
    const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 0.52), paintMat));
    torso.position.set(0, 1.51, 0);
    bodyGroup.add(torso);

    // Chest cross-strap & obi waist sash
    const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.16, 0.58), crimsonAccent));
    belt.position.set(0, 1.09, 0);
    bodyGroup.add(belt);

    const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.08, 0.58), armorTrim);
    chestStrap.position.set(0, 1.52, 0);
    chestStrap.rotation.z = 0.48;
    bodyGroup.add(chestStrap);

    // Back scabbard sheath diagonal across back (+Z)
    const sheath = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.12), armorTrim));
    sheath.position.set(-0.08, 1.55, 0.33);
    sheath.rotation.z = -0.68;
    bodyGroup.add(sheath);

    // Head with ninja hood, mask, glowing visor eyes & flowing headband tails
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.34, 0);

    const hood = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.64), clothDark));
    headGroup.add(hood);

    // Subtle skin slit across face front (-Z)
    const faceSlit = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.08), skinTone);
    faceSlit.position.set(0, 0.02, -0.31);
    headGroup.add(faceSlit);

    // Glowing ninja visor eyes
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.05), visorGlow);
    eyeL.position.set(-0.14, 0.03, -0.34);
    eyeL.rotation.z = -0.14;
    headGroup.add(eyeL);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.05), visorGlow);
    eyeR.position.set(0.14, 0.03, -0.34);
    eyeR.rotation.z = 0.14;
    headGroup.add(eyeR);

    // Crimson headband + twin scarf tails trailing backward (+Z)
    const headband = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.13, 0.7), crimsonAccent);
    headband.position.set(0, 0.17, 0);
    headGroup.add(headband);

    const metalPlate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.06), mat('#cbd5e1', 0.22, 0.85)));
    metalPlate.position.set(0, 0.17, -0.36);
    headGroup.add(metalPlate);

    const tailL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.06), crimsonAccent));
    tailL.name = 'ninja_tail_l';
    tailL.position.set(-0.12, 0.02, 0.45);
    tailL.rotation.x = 0.65;
    tailL.rotation.z = 0.2;
    headGroup.add(tailL);

    const tailR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.06), crimsonAccent));
    tailR.name = 'ninja_tail_r';
    tailR.position.set(0.12, 0.06, 0.43);
    tailR.rotation.x = 0.82;
    tailR.rotation.z = -0.22;
    headGroup.add(tailR);

    bodyGroup.add(headGroup);

    // Left arm with shoulder pauldron
    const armLPivot = new THREE.Group();
    armLPivot.name = 'roblox_arm_l';
    armLPivot.position.set(-0.75, 1.92, 0);
    const armLMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.42), clothDark));
    armLMesh.position.y = -0.44;
    armLPivot.add(armLMesh);
    const padL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.5), armorTrim));
    padL.position.y = -0.05;
    armLPivot.add(padL);
    bodyGroup.add(armLPivot);
    rig.limbs.push(armLPivot);

    // Right arm holding gleaming Katana sword pointed boldly forward (-Y becomes forward -Z when rotated)
    const armRPivot = new THREE.Group();
    armRPivot.name = 'roblox_arm_r';
    armRPivot.position.set(0.75, 1.92, 0);
    const armRMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.42), clothDark));
    armRMesh.position.y = -0.44;
    armRPivot.add(armRMesh);
    const padR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.5), armorTrim));
    padR.position.y = -0.05;
    armRPivot.add(padR);

    const katana = new THREE.Group();
    katana.name = 'ninja_katana';
    katana.position.set(0.02, -0.82, -0.14);

    // Wrapped handle (tsuka)
    const hilt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.52, 10), clothDark));
    hilt.rotation.z = Math.PI * 0.06;
    katana.add(hilt);

    // Golden-bronze handguard (tsuba)
    const guard = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), mat('#f59e0b', 0.28, 0.78)));
    guard.position.set(0, -0.26, 0);
    katana.add(guard);

    // Long glowing Katana blade extending forward (-Y -> -Z when arm is raised!)
    const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.25, 0.15), bladeGlow));
    blade.position.set(0, -1.42, -0.02);
    katana.add(blade);

    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), bladeGlow);
    bladeTip.rotation.x = Math.PI;
    bladeTip.scale.set(0.35, 1, 1);
    bladeTip.position.set(0, -2.66, -0.02);
    katana.add(bladeTip);

    armRPivot.add(katana);
    armRPivot.rotation.x = 1.25;
    bodyGroup.add(armRPivot);
    rig.limbs.push(armRPivot);
  },
};

export default objectPlugin;
