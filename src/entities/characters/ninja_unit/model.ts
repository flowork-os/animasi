import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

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
  description:
    'Ninja Shinobi lincah berarmor bahu sode berlapis, obi merah & pouch kunai, ikat kepala berkibar, visor neon, sarung pedang punggung, dan Katana bercahaya.',
  build3D({ rig, bodyGroup, paintMat }) {
    const clothDark = mat('#111827', 0.62, 0.08);
    const armorTrim = mat('#334155', 0.34, 0.6);
    const skinTone = mat('#f5c6a5', 0.54, 0.02);
    const crimsonAccent = mat('#ef4444', 0.3, 0.16, {
      emissive: new THREE.Color('#dc2626'),
      emissiveIntensity: 0.42,
    });
    const bladeGlow = mat('#e0f2fe', 0.12, 0.94, {
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.92,
    });
    const visorGlow = mat('#38bdf8', 0.18, 0.1, {
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 1.5,
    });
    const goldMat = mat('#f59e0b', 0.24, 0.82);

    // Sculpted agile legs with armored greaves, red ankle wraps & tabi boots
    const legOffsets = [-0.24, 0.24];
    const legNames = ['roblox_leg_l', 'roblox_leg_r'];
    legOffsets.forEach((xOff, i) => {
      const legPivot = new THREE.Group();
      legPivot.name = legNames[i];
      legPivot.position.set(xOff, 1.0, 0);

      const thigh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.26, 6, 10), clothDark));
      thigh.position.y = -0.26;
      legPivot.add(thigh);

      const knee = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), armorTrim));
      knee.position.set(0, -0.5, -0.04);
      legPivot.add(knee);

      const shinGuard = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.135, 0.42, 10), armorTrim));
      shinGuard.position.y = -0.74;
      legPivot.add(shinGuard);

      const ankleWrap = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.036, 6, 12), crimsonAccent);
      ankleWrap.rotation.x = Math.PI / 2;
      ankleWrap.position.y = -0.62;
      legPivot.add(ankleWrap);

      const tabi = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.44), clothDark));
      tabi.position.set(0, -0.93, -0.04);
      legPivot.add(tabi);

      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Sleek contoured shinobi tunic torso
    const chestGeo = buildProfileExtrude(
      [
        [-0.22, 1.06],
        [0.22, 1.06],
        [0.28, 1.66],
        [0.22, 2.02],
        [-0.22, 2.02],
      ],
      0.94,
      0.08,
      0.04,
      3,
    );
    const torso = shadow(new THREE.Mesh(chestGeo, paintMat));
    bodyGroup.add(torso);

    // Obi waist sash + kunai belt pouches
    const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.15, 0.56), crimsonAccent));
    belt.position.set(0, 1.12, 0);
    bodyGroup.add(belt);
    for (const sx of [-0.36, 0.36]) {
      const pouch = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), armorTrim));
      pouch.position.set(sx, 1.1, -0.26);
      bodyGroup.add(pouch);
    }

    // Chest diagonal strap + bronze clan medallion
    const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.08, 0.56), armorTrim);
    chestStrap.position.set(0, 1.54, 0);
    chestStrap.rotation.z = 0.48;
    bodyGroup.add(chestStrap);
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), goldMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 1.66, -0.3);
    bodyGroup.add(emblem);

    // Diagonal curved scabbard sheath across back (+Z)
    const sheath = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 1.65, 8), armorTrim));
    sheath.scale.set(0.65, 1, 1.15);
    sheath.position.set(-0.08, 1.55, 0.35);
    sheath.rotation.z = -0.68;
    bodyGroup.add(sheath);
    const sheathRim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.09, 8), goldMat);
    sheathRim.position.set(0.45, 2.02, 0.35);
    sheathRim.rotation.z = -0.68;
    bodyGroup.add(sheathRim);

    // Rounded sculpted ninja hood + masked lower face + glowing visor eyes + fluttering headband tails
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.34, 0);

    const hood = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), clothDark));
    hood.scale.set(1.0, 1.02, 1.02);
    headGroup.add(hood);

    const faceSlit = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.312, 0.14, 16, 1, false, Math.PI - 0.9, 1.8), skinTone);
    faceSlit.position.set(0, 0.03, -0.02);
    headGroup.add(faceSlit);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.065, 0.055), visorGlow);
      eye.position.set(s * 0.12, 0.03, -0.32);
      eye.rotation.z = s * 0.16;
      headGroup.add(eye);
    }

    const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.11, 18), crimsonAccent);
    headband.position.set(0, 0.17, 0);
    headGroup.add(headband);
    const metalPlate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.095, 0.055), mat('#cbd5e1', 0.2, 0.88)));
    metalPlate.position.set(0, 0.17, -0.34);
    headGroup.add(metalPlate);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), crimsonAccent);
    knot.position.set(0, 0.16, 0.35);
    headGroup.add(knot);

    const tailL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.62, 0.045), crimsonAccent));
    tailL.name = 'ninja_tail_l';
    tailL.position.set(-0.1, 0.02, 0.48);
    tailL.rotation.x = 0.65;
    tailL.rotation.z = 0.2;
    headGroup.add(tailL);
    const tailR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.5, 0.045), crimsonAccent));
    tailR.name = 'ninja_tail_r';
    tailR.position.set(0.1, 0.06, 0.46);
    tailR.rotation.x = 0.82;
    tailR.rotation.z = -0.22;
    headGroup.add(tailR);

    bodyGroup.add(headGroup);

    // Agile arms with layered samurai sode shoulder guards
    const armLPivot = new THREE.Group();
    armLPivot.name = 'roblox_arm_l';
    armLPivot.position.set(-0.72, 1.9, 0);
    const armLMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.56, 6, 10), clothDark));
    armLMesh.position.y = -0.44;
    armLPivot.add(armLMesh);
    const padL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), armorTrim));
    padL.rotation.z = 0.3;
    armLPivot.add(padL);
    const bracerL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.26, 10), crimsonAccent);
    bracerL.position.y = -0.7;
    armLPivot.add(bracerL);
    bodyGroup.add(armLPivot);
    rig.limbs.push(armLPivot);

    // Right arm holding gleaming curved Katana sword
    const armRPivot = new THREE.Group();
    armRPivot.name = 'roblox_arm_r';
    armRPivot.position.set(0.72, 1.9, 0);
    const armRMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.56, 6, 10), clothDark));
    armRMesh.position.y = -0.44;
    armRPivot.add(armRMesh);
    const padR = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), armorTrim));
    padR.rotation.z = -0.3;
    armRPivot.add(padR);
    const bracerR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.26, 10), crimsonAccent);
    bracerR.position.y = -0.7;
    armRPivot.add(bracerR);

    const katana = new THREE.Group();
    katana.name = 'ninja_katana';
    katana.position.set(0.02, -0.82, -0.14);
    const hilt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.54, 10), clothDark));
    hilt.rotation.z = Math.PI * 0.05;
    katana.add(hilt);
    const guard = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.055, 14), goldMat));
    guard.position.set(0, -0.26, 0);
    katana.add(guard);
    const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.28, 0.14), bladeGlow));
    blade.position.set(0, -1.42, -0.02);
    katana.add(blade);
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.3, 6), bladeGlow);
    bladeTip.rotation.x = Math.PI;
    bladeTip.scale.set(0.32, 1, 1);
    bladeTip.position.set(0, -2.7, -0.02);
    katana.add(bladeTip);

    armRPivot.add(katana);
    armRPivot.rotation.x = 1.25;
    bodyGroup.add(armRPivot);
    rig.limbs.push(armRPivot);
  },
};

export default objectPlugin;
