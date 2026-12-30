import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 14,
  id: 'citizen',
  name: 'Superhero Petir',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#2563eb',
  defaultScale: 1.04,
  halfExtents: { x: 0.44, y: 1.0, z: 0.44 },
  mass: 110,
  maxSpeed: 14,
  tags: ['superhero', 'hero', 'petir', 'thor', 'palu', 'jubah', 'senjata'],
  description:
    'Superhero Petir berarmor sculpted dan jubah merah berkibar dengan helm bersayap emas, visor petir, dan Palu Petir Super bercahaya emas (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const skinMat = mat('#f5c6a5', 0.56, 0.02);
    const capeMat = mat('#dc2626', 0.5, 0.08);
    const goldMat = mat('#fbbf24', 0.18, 0.82, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.42,
    });
    const electricGlowMat = mat('#fef08a', 0.08, 0.08, {
      emissive: new THREE.Color('#facc15'),
      emissiveIntensity: 2.2,
    });
    const darkArmorMat = mat('#0f172a', 0.36, 0.65);
    const bootMat = mat('#b91c1c', 0.36, 0.28);

    // Sculpted superhero tapered torso & waist
    const waist = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.26, 12), darkArmorMat));
    waist.scale.set(1.18, 1, 0.74);
    waist.position.set(0, 0.9, 0);
    bodyGroup.add(waist);

    const chestGeo = buildProfileExtrude(
      [
        [-0.2, 0.98],
        [0.21, 0.98],
        [0.28, 1.3],
        [0.19, 1.54],
        [-0.19, 1.54],
      ],
      0.74,
      0.06,
      0.04,
      3,
    );
    const torso = shadow(new THREE.Mesh(chestGeo, paintMat));
    bodyGroup.add(torso);

    // Flowing heroic cape trailing behind (+Z)
    const cape = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.24, 0.055), capeMat));
    cape.name = 'hero_cape';
    cape.position.set(0, 0.94, 0.28);
    cape.rotation.x = 0.22;
    bodyGroup.add(cape);

    // Golden belt & cape shoulder clasps
    const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.44), goldMat));
    belt.position.set(0, 0.82, 0);
    bodyGroup.add(belt);
    for (const sx of [-0.28, 0.28]) {
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), goldMat);
      clasp.position.set(sx, 1.48, -0.2);
      bodyGroup.add(clasp);
    }

    // Glowing lightning bolt emblem on chest
    const boltA = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.06), electricGlowMat);
    boltA.position.set(-0.03, 1.32, -0.26);
    boltA.rotation.z = -0.35;
    bodyGroup.add(boltA);
    const boltB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.06), electricGlowMat);
    boltB.position.set(0.03, 1.18, -0.26);
    boltB.rotation.z = -0.35;
    bodyGroup.add(boltB);

    // Rounded hero head with golden winged crown & glowing visor eyes
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.76, 0);
    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), skinMat));
    skull.scale.set(0.95, 1.05, 0.96);
    headGroup.add(skull);

    const helm = shadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), goldMat),
    );
    helm.position.set(0, 0.04, 0.01);
    headGroup.add(helm);

    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.3, 0.2), goldMat));
      wing.position.set(s * 0.25, 0.16, 0.04);
      wing.rotation.z = s * -0.4;
      wing.rotation.x = -0.22;
      headGroup.add(wing);

      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.05), electricGlowMat);
      eye.position.set(s * 0.09, 0.02, -0.21);
      eye.rotation.z = s * 0.12;
      headGroup.add(eye);
    }
    bodyGroup.add(headGroup);

    // Athletic articulated legs & sculpted hero boots
    for (const s of [-0.18, 0.18]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(s, 0.76, 0);
      const thigh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.22, 6, 10), darkArmorMat));
      thigh.position.y = -0.22;
      legPivot.add(thigh);
      const boot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.11, 0.34, 12), bootMat));
      boot.position.y = -0.54;
      legPivot.add(boot);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.022, 6, 12), goldMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.4;
      legPivot.add(cuff);
      const foot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.32), bootMat));
      foot.position.set(0, -0.7, -0.05);
      legPivot.add(foot);
      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    }

    // Left arm with sculpted shoulder cap & golden gauntlet
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.46, 1.44, 0);
    const lCap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), goldMat));
    leftArmPivot.add(lCap);
    const leftArm = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.38, 6, 10), paintMat));
    leftArm.position.y = -0.3;
    leftArmPivot.add(leftArm);
    const leftCuff = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.22, 10), goldMat));
    leftCuff.position.y = -0.54;
    leftArmPivot.add(leftCuff);
    bodyGroup.add(leftArmPivot);
    rig.limbs.push(leftArmPivot);

    // Right arm wielding ornate PALU PETIR SUPER
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.46, 1.44, 0);
    const rCap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), goldMat));
    rightArmPivot.add(rCap);
    const rightArm = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.36, 6, 10), paintMat));
    rightArm.position.y = -0.29;
    rightArmPivot.add(rightArm);
    const rightCuff = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.22, 10), goldMat));
    rightCuff.position.y = -0.52;
    rightArmPivot.add(rightCuff);

    const thunderHammer = new THREE.Group();
    thunderHammer.name = 'superhero_thunder_hammer';
    thunderHammer.position.set(0.06, -0.6, -0.22);
    thunderHammer.rotation.x = Math.PI * 0.44;
    const handle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.88, 10), darkArmorMat));
    handle.position.set(0, -0.24, 0);
    thunderHammer.add(handle);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldMat);
    pommel.position.set(0, 0.2, 0);
    thunderHammer.add(pommel);
    const headBlock = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.38), goldMat));
    headBlock.position.set(0, -0.7, 0);
    thunderHammer.add(headBlock);
    for (const sx of [-0.28, 0.28]) {
      const bevelFace = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.06, 6), electricGlowMat);
      bevelFace.rotation.z = Math.PI / 2;
      bevelFace.position.set(sx, -0.7, 0);
      thunderHammer.add(bevelFace);
    }
    const lightningRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 6, 16), electricGlowMat);
    lightningRing.rotation.y = Math.PI / 2;
    lightningRing.position.set(0, -0.7, 0);
    thunderHammer.add(lightningRing);
    rightArmPivot.add(thunderHammer);
    rightArmPivot.rotation.x = 0.26;

    bodyGroup.add(rightArmPivot);
    rig.limbs.push(rightArmPivot);
  },
};

export default objectPlugin;
