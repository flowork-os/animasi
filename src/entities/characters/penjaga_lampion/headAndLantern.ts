import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { shadow } from '../../../objects/shared.ts';
import type { LampionMats } from './bodyAndRobe.ts';

export function buildLampionHeadAndArms(rig: ModelRig, spine: THREE.Group, m: LampionMats): void {
  const head = new THREE.Group();
  head.name = 'nat_head';
  head.position.set(0, 0.84, 0);
  spine.add(head);

  const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10), m.skinTone));
  neck.position.y = 0.02;
  head.add(neck);
  const cranium = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), m.skinTone));
  cranium.scale.set(0.95, 1.04, 0.96);
  cranium.position.y = 0.28;
  head.add(cranium);
  const mask = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.22), m.darkCloth));
  mask.position.set(0, 0.17, -0.17);
  head.add(mask);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.04), m.eyeGlow);
    eye.position.set(s * 0.1, 0.3, -0.25);
    eye.rotation.z = s * -0.08;
    head.add(eye);
  }

  const hatProfile = [
    new THREE.Vector2(0.01, 0.38),
    new THREE.Vector2(0.22, 0.28),
    new THREE.Vector2(0.54, 0.12),
    new THREE.Vector2(0.84, -0.02),
    new THREE.Vector2(0.86, -0.05),
    new THREE.Vector2(0.52, 0.09),
    new THREE.Vector2(0.01, 0.31),
  ];
  const hat = shadow(new THREE.Mesh(new THREE.LatheGeometry(hatProfile, 24), m.hatMat));
  hat.position.set(0, 0.44, 0);
  hat.rotation.x = 0.08;
  head.add(hat);
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.026, 8, 20), m.crimsonSilk);
  hatBand.rotation.x = Math.PI / 2 + 0.08;
  hatBand.position.set(0, 0.66, 0.02);
  head.add(hatBand);
  const hatPin = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), m.goldTrim));
  hatPin.position.set(0, 0.84, 0.03);
  head.add(hatPin);

  const buildArm = (side: 'l' | 'r') => {
    const sign = side === 'l' ? -1 : 1;
    const arm = new THREE.Group();
    arm.name = `nat_upper_arm_${side}`;
    arm.position.set(sign * 0.46, 0.66, 0);
    arm.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), m.paintMat)));
    const upper = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.2, 6, 10), m.paintMat));
    upper.position.y = -0.18;
    arm.add(upper);
    const forearm = new THREE.Group();
    forearm.name = `nat_forearm_${side}`;
    forearm.position.set(0, -0.34, 0);
    const lower = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.2, 6, 10), m.darkCloth));
    lower.position.y = -0.16;
    forearm.add(lower);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.18, 10), m.warmCream);
    cuff.position.y = -0.22;
    forearm.add(cuff);
    const hand = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), m.skinTone));
    hand.position.y = -0.36;
    forearm.add(hand);
    arm.add(forearm);
    spine.add(arm);
    rig.limbs.push(arm);
    return forearm;
  };

  buildArm('l');
  const forearmR = buildArm('r');

  const staffGroup = new THREE.Group();
  staffGroup.position.set(0, -0.36, -0.02);
  const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.38, 8), m.bambooMat));
  pole.position.set(0, -0.45, 0);
  staffGroup.add(pole);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 12, Math.PI), m.goldTrim);
  hook.position.set(0, -1.14, -0.08);
  hook.rotation.y = Math.PI / 2;
  staffGroup.add(hook);

  const lanternPivot = new THREE.Group();
  lanternPivot.name = 'nat_prop_swing';
  lanternPivot.position.set(0, -1.12, -0.2);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6), m.goldTrim);
  cord.position.y = -0.14;
  lanternPivot.add(cord);
  const topCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.07, 12), m.darkCloth));
  topCap.position.y = -0.29;
  lanternPivot.add(topCap);
  const lanternBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), m.lanternPaper);
  lanternBody.scale.set(0.95, 1.24, 0.95);
  lanternBody.position.y = -0.58;
  lanternPivot.add(lanternBody);
  rig.lampBulbMeshes.push(lanternBody);
  const innerFlame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), m.lanternCore);
  innerFlame.position.y = -0.58;
  lanternPivot.add(innerFlame);
  for (const ry of [-0.44, -0.58, -0.72]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.012, 6, 16), m.darkCloth);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    lanternPivot.add(rib);
  }
  const botCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.07, 12), m.darkCloth));
  botCap.position.y = -0.87;
  lanternPivot.add(botCap);
  const lanternTassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 8), m.crimsonSilk);
  lanternTassel.rotation.x = Math.PI;
  lanternTassel.position.y = -1.01;
  lanternPivot.add(lanternTassel);

  staffGroup.add(lanternPivot);
  forearmR.add(staffGroup);
}
