import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

/**
 * Penjaga Lampion — Nocturnal lantern-keeper with multi-joint articulated rig
 * (pelvis -> spine -> head, hip -> knee -> ankle, shoulder -> elbow),
 * LatheGeometry woven bamboo hat, layered kimono robe, flowing scarf chain,
 * and a physics-swaying glowing paper lantern hanging from a curved staff.
 */
const objectPlugin: ObjectPlugin = {
  order: 11,
  id: 'penjaga_lampion',
  name: 'Penjaga Lampion',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#1e3a5f',
  defaultScale: 1.04,
  halfExtents: { x: 0.62, y: 1.48, z: 0.62 },
  mass: 76,
  maxSpeed: 13.5,
  tags: [
    'penjaga',
    'lampion',
    'malam',
    'karakter',
    'festival',
    'kimono',
    'bamboo',
    'lantern',
    'hero',
  ],
  description:
    'Penjelajah malam berjubah indigo & topi bambu anyam dengan lentera kertas bercahaya yang berayun alami dan gerak sendi penuh.',
  build3D({ rig, bodyGroup, paintMat }) {
    const darkCloth = mat('#111827', 0.82, 0.04);
    const warmCream = mat('#fef3c7', 0.72, 0.04);
    const skinTone = mat('#f3c8a6', 0.58, 0.02);
    const bambooMat = mat('#b45309', 0.64, 0.08);
    const hatMat = mat('#d4a373', 0.84, 0.02);
    const goldTrim = mat('#f59e0b', 0.28, 0.82, {
      emissive: new THREE.Color('#d97706'),
      emissiveIntensity: 0.22,
    });
    const crimsonSilk = mat('#be123c', 0.68, 0.06);
    const lanternPaper = mat('#fde68a', 0.35, 0.02, {
      emissive: new THREE.Color('#ff9d2e'),
      emissiveIntensity: 2.35,
    });
    const lanternCore = mat('#fffbeb', 0.12, 0.0, {
      emissive: new THREE.Color('#fff7ed'),
      emissiveIntensity: 3.1,
    });
    const eyeGlow = mat('#fde047', 0.2, 0.1, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 1.5,
    });
    const bootLeather = mat('#292524', 0.52, 0.14);

    // Root pelvis positioned so sole bottom rests exactly at y = 0.00
    const pelvis = new THREE.Group();
    pelvis.name = 'nat_pelvis';
    pelvis.position.set(0, 1.02, 0);
    bodyGroup.add(pelvis);

    const hipWrap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.28, 12), paintMat));
    hipWrap.scale.set(1.1, 1, 0.78);
    hipWrap.position.y = 0.02;
    pelvis.add(hipWrap);

    // Flowing front/back hakama skirt flaps
    const skirtL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.42, 10), paintMat));
    skirtL.scale.set(0.95, 1, 0.72);
    skirtL.position.set(0, -0.18, 0.02);
    pelvis.add(skirtL);

    // Articulated Legs: Hip -> Thigh -> Knee (shin) -> Ankle (foot)
    (['l', 'r'] as const).forEach((side, idx) => {
      const sign = side === 'l' ? -1 : 1;
      const thighPivot = new THREE.Group();
      thighPivot.name = `nat_thigh_${side}`;
      thighPivot.position.set(sign * 0.2, 0, 0);

      const thighMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.24, 6, 12), darkCloth));
      thighMesh.position.y = -0.23;
      thighPivot.add(thighMesh);

      const shinPivot = new THREE.Group();
      shinPivot.name = `nat_shin_${side}`;
      shinPivot.position.set(0, -0.46, 0);

      const calfMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.24, 6, 12), darkCloth));
      calfMesh.position.y = -0.23;
      shinPivot.add(calfMesh);

      const shinWrap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.128, 0.26, 10), warmCream));
      shinWrap.position.y = -0.29;
      shinPivot.add(shinWrap);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 6, 12), crimsonSilk);
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.21;
      shinPivot.add(band);

      // Ankle / Foot resting flush at y = -0.10 below ankle -> world y = 0.00
      const footPivot = new THREE.Group();
      footPivot.name = `nat_foot_${side}`;
      footPivot.position.set(0, -0.46, 0);

      const shoe = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.42), bootLeather));
      shoe.position.set(0, -0.05, -0.09);
      footPivot.add(shoe);

      const toeCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 10), warmCream));
      toeCap.rotation.z = Math.PI / 2;
      toeCap.position.set(0, -0.055, -0.26);
      footPivot.add(toeCap);

      shinPivot.add(footPivot);
      thighPivot.add(shinPivot);
      pelvis.add(thighPivot);
      if (idx === 0 || idx === 1) rig.limbs.push(thighPivot);
    });

    // Articulated Spine / Torso
    const spine = new THREE.Group();
    spine.name = 'nat_spine';
    spine.position.set(0, 0.1, 0);
    pelvis.add(spine);

    const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.72, 12), paintMat));
    torso.scale.set(1.16, 1, 0.74);
    torso.position.y = 0.38;
    spine.add(torso);

    // Crossed kimono lapel (cream silk V-collar)
    for (const s of [-1, 1]) {
      const lapel = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.09), warmCream));
      lapel.position.set(s * 0.14, 0.48, -0.23);
      lapel.rotation.z = s * 0.44;
      spine.add(lapel);
    }

    // Crimson obi sash + golden lantern charm buckle
    const obi = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.38, 0.2, 14), crimsonSilk));
    obi.scale.set(1.14, 1, 0.78);
    obi.position.y = 0.08;
    spine.add(obi);

    const charm = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldTrim));
    charm.position.set(0, 0.08, -0.31);
    spine.add(charm);

    // Back scroll pack / spirit gourd
    const gourd = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bambooMat));
    gourd.scale.set(0.95, 1.35, 0.95);
    gourd.position.set(-0.18, 0.46, 0.3);
    gourd.rotation.z = 0.32;
    spine.add(gourd);
    const gourdNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.18, 10), goldTrim);
    gourdNeck.position.set(-0.24, 0.68, 0.3);
    gourdNeck.rotation.z = 0.32;
    spine.add(gourdNeck);

    // Scarf collar + 2-segment flowing tail chain trailing back (+Z)
    const scarfCollar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 8, 16), crimsonSilk));
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.set(0, 0.74, 0);
    spine.add(scarfCollar);

    const tail1 = new THREE.Group();
    tail1.name = 'nat_tail_1';
    tail1.position.set(-0.08, 0.72, 0.26);
    const t1Mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.045), crimsonSilk));
    t1Mesh.position.set(0, -0.22, 0);
    tail1.add(t1Mesh);

    const tail2 = new THREE.Group();
    tail2.name = 'nat_tail_2';
    tail2.position.set(0, -0.44, 0);
    const t2Mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.038), warmCream));
    t2Mesh.position.set(0, -0.22, 0);
    tail2.add(t2Mesh);
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 8), goldTrim);
    tassel.rotation.x = Math.PI;
    tassel.position.set(0, -0.48, 0);
    tail2.add(tassel);

    tail1.add(tail2);
    spine.add(tail1);

    // Articulated Head + Conical Woven Bamboo Hat (LatheGeometry)
    const head = new THREE.Group();
    head.name = 'nat_head';
    head.position.set(0, 0.84, 0);
    spine.add(head);

    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10), skinTone));
    neck.position.y = 0.02;
    head.add(neck);

    const cranium = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinTone));
    cranium.scale.set(0.95, 1.04, 0.96);
    cranium.position.y = 0.28;
    head.add(cranium);

    // Lower cloth mask
    const mask = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.22), darkCloth));
    mask.position.set(0, 0.17, -0.17);
    head.add(mask);

    // Glowing calm amber eyes
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.04), eyeGlow);
      eye.position.set(s * 0.1, 0.3, -0.25);
      eye.rotation.z = s * -0.08;
      head.add(eye);
    }

    // Iconic wide woven conical kasa hat using LatheGeometry
    const hatProfile = [
      new THREE.Vector2(0.01, 0.38),
      new THREE.Vector2(0.22, 0.28),
      new THREE.Vector2(0.54, 0.12),
      new THREE.Vector2(0.84, -0.02),
      new THREE.Vector2(0.86, -0.05),
      new THREE.Vector2(0.52, 0.09),
      new THREE.Vector2(0.01, 0.31),
    ];
    const hatGeo = new THREE.LatheGeometry(hatProfile, 24);
    const hat = shadow(new THREE.Mesh(hatGeo, hatMat));
    hat.position.set(0, 0.44, 0);
    hat.rotation.x = 0.08;
    head.add(hat);

    // Decorative golden hat crown ring & side spirit-mask charm
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.026, 8, 20), crimsonSilk);
    hatBand.rotation.x = Math.PI / 2 + 0.08;
    hatBand.position.set(0, 0.66, 0.02);
    head.add(hatBand);

    const hatPin = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), goldTrim));
    hatPin.position.set(0, 0.84, 0.03);
    head.add(hatPin);

    // Articulated Left Arm (shoulder -> forearm/elbow)
    const armL = new THREE.Group();
    armL.name = 'nat_upper_arm_l';
    armL.position.set(-0.46, 0.66, 0);
    const sleevePadL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), paintMat));
    armL.add(sleevePadL);
    const upperL = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.2, 6, 10), paintMat));
    upperL.position.y = -0.18;
    armL.add(upperL);

    const forearmL = new THREE.Group();
    forearmL.name = 'nat_forearm_l';
    forearmL.position.set(0, -0.34, 0);
    const lowerL = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.2, 6, 10), darkCloth));
    lowerL.position.y = -0.16;
    forearmL.add(lowerL);
    const cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.18, 10), warmCream);
    cuffL.position.y = -0.22;
    forearmL.add(cuffL);
    const handL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), skinTone));
    handL.position.y = -0.36;
    forearmL.add(handL);
    armL.add(forearmL);
    spine.add(armL);
    rig.limbs.push(armL);

    // Articulated Right Arm carrying curved bamboo staff + swinging paper lantern!
    const armR = new THREE.Group();
    armR.name = 'nat_upper_arm_r';
    armR.position.set(0.46, 0.66, 0);
    const sleevePadR = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), paintMat));
    armR.add(sleevePadR);
    const upperR = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.2, 6, 10), paintMat));
    upperR.position.y = -0.18;
    armR.add(upperR);

    const forearmR = new THREE.Group();
    forearmR.name = 'nat_forearm_r';
    forearmR.position.set(0, -0.34, 0);
    const lowerR = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.2, 6, 10), darkCloth));
    lowerR.position.y = -0.16;
    forearmR.add(lowerR);
    const cuffR = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.18, 10), warmCream);
    cuffR.position.y = -0.22;
    forearmR.add(cuffR);
    const handR = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), skinTone));
    handR.position.y = -0.36;
    forearmR.add(handR);

    // Bamboo lantern staff extending forward (-Y in forearm local frame points forward -Z when raised!)
    const staffGroup = new THREE.Group();
    staffGroup.position.set(0, -0.36, -0.02);
    const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.38, 8), bambooMat));
    pole.position.set(0, -0.45, 0);
    staffGroup.add(pole);

    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 12, Math.PI), goldTrim);
    hook.position.set(0, -1.14, -0.08);
    hook.rotation.y = Math.PI / 2;
    staffGroup.add(hook);

    // Pendulum pivot for the hanging glowing paper lantern (sways dynamically from inertia!)
    const lanternPivot = new THREE.Group();
    lanternPivot.name = 'nat_prop_swing';
    lanternPivot.position.set(0, -1.12, -0.2);

    // Keep lantern hanging vertically downward regardless of arm hold angle (~1.1 rad)
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6), goldTrim);
    cord.position.y = -0.14;
    lanternPivot.add(cord);

    const topCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.07, 12), darkCloth));
    topCap.position.y = -0.29;
    lanternPivot.add(topCap);

    const lanternBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), lanternPaper);
    lanternBody.scale.set(0.95, 1.24, 0.95);
    lanternBody.position.y = -0.58;
    lanternPivot.add(lanternBody);
    rig.lampBulbMeshes.push(lanternBody);

    // Inner bright flame core
    const innerFlame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternCore);
    innerFlame.position.y = -0.58;
    lanternPivot.add(innerFlame);

    // Rib rings across the paper lantern
    for (const ry of [-0.44, -0.58, -0.72]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.012, 6, 16), darkCloth);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = ry;
      lanternPivot.add(rib);
    }

    const botCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.07, 12), darkCloth));
    botCap.position.y = -0.87;
    lanternPivot.add(botCap);

    const lanternTassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 8), crimsonSilk);
    lanternTassel.rotation.x = Math.PI;
    lanternTassel.position.y = -1.01;
    lanternPivot.add(lanternTassel);

    staffGroup.add(lanternPivot);
    forearmR.add(staffGroup);

    armR.add(forearmR);
    spine.add(armR);
    rig.limbs.push(armR);
  },
};

export default objectPlugin;
