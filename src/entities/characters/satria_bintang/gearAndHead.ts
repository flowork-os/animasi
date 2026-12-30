import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { shadow } from '../../../objects/shared.ts';
import type { SatriaMats } from './armorAndBody.ts';

export function buildSatriaJetpackHeadAndArms(rig: ModelRig, bodyGroup: THREE.Group, m: SatriaMats): void {
  const packBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.64, 0.24), m.pearlArmor));
  packBody.position.set(0, 1.64, 0.38);
  bodyGroup.add(packBody);
  for (const s of [-1, 1]) {
    const pod = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.54, 14), m.navyJoint));
    pod.position.set(s * 0.26, 1.56, 0.5);
    bodyGroup.add(pod);
    const podCap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), m.goldTrim);
    podCap.position.set(s * 0.26, 1.83, 0.5);
    bodyGroup.add(podCap);
    const wingFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.065), m.goldTrim));
    wingFin.position.set(s * 0.56, 1.8, 0.47);
    wingFin.rotation.z = s * 0.38;
    wingFin.rotation.y = s * -0.22;
    bodyGroup.add(wingFin);
    const nozzleGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.1, 12), m.starGlow);
    nozzleGlow.position.set(s * 0.26, 1.27, 0.5);
    bodyGroup.add(nozzleGlow);
  }

  const capeGroup = new THREE.Group();
  capeGroup.name = 'hero_cape';
  capeGroup.position.set(0, 1.9, 0.58);
  const capeBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.54, 0.055), m.capeMat));
  capeBody.position.set(0, -0.77, 0.06);
  capeGroup.add(capeBody);
  const capeTrim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.075), m.goldTrim);
  capeTrim.position.set(0, -1.5, 0.06);
  capeGroup.add(capeTrim);
  for (const sx of [-0.54, 0.54]) {
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), m.goldTrim);
    clasp.position.set(sx * 0.72, -0.02, 0.05);
    capeGroup.add(clasp);
  }
  capeGroup.rotation.x = 0.24;
  bodyGroup.add(capeGroup);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.38, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10), m.navyJoint);
  neck.position.set(0, -0.32, 0);
  headGroup.add(neck);
  const faceCore = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), m.skinTone));
  faceCore.scale.set(1.0, 1.04, 0.96);
  headGroup.add(faceCore);
  const helmetDome = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.325, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), m.pearlArmor));
  helmetDome.position.set(0, 0.05, 0.02);
  headGroup.add(helmetDome);
  const helmetBack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.26), m.hairDark));
  helmetBack.position.set(0, -0.08, 0.18);
  headGroup.add(helmetBack);
  const visorBand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16, 1, false, Math.PI - 0.95, 1.9), m.navyJoint);
  visorBand.position.set(0, 0.04, -0.02);
  headGroup.add(visorBand);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.055), m.starGlow);
    eye.position.set(s * 0.125, 0.04, -0.29);
    eye.rotation.z = s * 0.14;
    headGroup.add(eye);
    const earFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.24), m.goldTrim));
    earFin.position.set(s * 0.33, 0.1, 0.03);
    earFin.rotation.z = s * -0.24;
    headGroup.add(earFin);
    const crestWing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.065), m.goldTrim));
    crestWing.position.set(s * 0.21, 0.39, -0.26);
    crestWing.rotation.z = s * 0.48;
    headGroup.add(crestWing);
  }
  const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), m.starGlow);
  crestGem.scale.set(0.95, 1.15, 0.55);
  crestGem.position.set(0, 0.31, -0.32);
  headGroup.add(crestGem);
  bodyGroup.add(headGroup);

  const armLPivot = new THREE.Group();
  armLPivot.name = 'roblox_arm_l';
  armLPivot.position.set(-0.72, 1.9, 0);
  const padL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), m.pearlArmor));
  padL.position.set(-0.04, -0.02, 0);
  padL.rotation.z = 0.28;
  armLPivot.add(padL);
  const padTrimL = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 6, 14), m.goldTrim);
  padTrimL.rotation.set(Math.PI / 2, 0.28, 0);
  padTrimL.position.set(-0.04, -0.02, 0);
  armLPivot.add(padTrimL);
  const armLMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.56, 6, 10), m.navyJoint));
  armLMesh.position.y = -0.42;
  armLPivot.add(armLMesh);
  const cuffL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.28, 10), m.pearlArmor));
  cuffL.position.y = -0.74;
  armLPivot.add(cuffL);
  const handL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), m.pearlArmor));
  handL.position.y = -0.92;
  armLPivot.add(handL);

  const shieldGroup = new THREE.Group();
  shieldGroup.name = 'satria_holo_shield';
  shieldGroup.position.set(-0.3, -0.62, -0.1);
  shieldGroup.rotation.y = Math.PI / 2;
  const shieldDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.055, 6), m.shieldGlass);
  shieldDisk.rotation.x = Math.PI / 2;
  shieldGroup.add(shieldDisk);
  shieldGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 6, 6), m.goldTrim));
  const shieldStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), m.starGlow);
  shieldStar.scale.set(1, 1, 0.45);
  shieldStar.position.z = 0.04;
  shieldGroup.add(shieldStar);
  armLPivot.add(shieldGroup);
  bodyGroup.add(armLPivot);
  rig.limbs.push(armLPivot);

  const armRPivot = new THREE.Group();
  armRPivot.name = 'roblox_arm_r';
  armRPivot.position.set(0.72, 1.9, 0);
  const padR = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), m.pearlArmor));
  padR.position.set(0.04, -0.02, 0);
  padR.rotation.z = -0.28;
  armRPivot.add(padR);
  const padTrimR = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 6, 14), m.goldTrim);
  padTrimR.rotation.set(Math.PI / 2, -0.28, 0);
  padTrimR.position.set(0.04, -0.02, 0);
  armRPivot.add(padTrimR);
  const armRMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.54, 6, 10), m.navyJoint));
  armRMesh.position.y = -0.41;
  armRPivot.add(armRMesh);
  const cuffR = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.26, 10), m.pearlArmor));
  cuffR.position.y = -0.73;
  armRPivot.add(cuffR);

  const blaster = new THREE.Group();
  blaster.name = 'satria_nova_blaster';
  blaster.position.set(0.04, -0.82, -0.18);
  const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.96, 0.34), m.pearlArmor));
  chassis.position.set(0, -0.24, 0);
  blaster.add(chassis);
  const grip = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.22), m.navyJoint));
  grip.position.set(0, 0.08, 0.22);
  blaster.add(grip);
  const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.14, 0.94, 14), m.navyJoint));
  barrel.position.set(0, -0.92, -0.02);
  blaster.add(barrel);
  for (const cy of [-0.62, -0.88, -1.14]) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 6, 14), m.starGlow);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, cy, -0.02);
    blaster.add(coil);
  }
  const railFin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.18), m.goldTrim));
  railFin.position.set(0, -0.34, -0.22);
  blaster.add(railFin);
  const muzzleStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), m.starGlow);
  muzzleStar.position.set(0, -1.42, -0.02);
  blaster.add(muzzleStar);
  armRPivot.add(blaster);
  armRPivot.rotation.x = 1.38;
  bodyGroup.add(armRPivot);
  rig.limbs.push(armRPivot);
}
