import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 14,
  id: "citizen",
  name: "Superhero Petir",
  category: "karakter",
  interaction: "character",
  defaultColor: "#2563eb",
  defaultScale: 1.04,
  halfExtents: { x: 0.44, y: 1.0, z: 0.44 },
  mass: 110,
  maxSpeed: 14,
  tags: ["superhero", "hero", "petir", "thor", "palu", "jubah", "senjata"],
  description: "Superhero Petir berjubah merah dengan Palu Petir Super bercahaya emas dan sambaran listrik dahsyat (E).",
  build3D({ rig, bodyGroup, paintMat }) {
    const skinMat = mat('#f5c6a5', 0.62, 0.02);
    const capeMat = mat('#dc2626', 0.55, 0.08);
    const goldMat = mat('#fbbf24', 0.2, 0.72, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.45,
    });
    const electricGlowMat = mat('#fef08a', 0.08, 0.08, {
      emissive: new THREE.Color('#facc15'),
      emissiveIntensity: 2.3,
    });
    const darkArmorMat = mat('#0f172a', 0.35, 0.68);
    const bootMat = mat('#b91c1c', 0.4, 0.3);

    // Armored hero torso
    const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.8, 0.42), paintMat));
    torso.position.set(0, 1.14, 0);
    bodyGroup.add(torso);

    // Flowing heroic cape trailing behind (+Z)
    const cape = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.24, 0.07), capeMat));
    cape.name = 'hero_cape';
    cape.position.set(0, 0.94, 0.28);
    cape.rotation.x = 0.22;
    bodyGroup.add(cape);

    // Golden belt & glowing lightning chest emblem
    const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.13, 0.46), goldMat));
    belt.position.set(0, 0.78, 0);
    bodyGroup.add(belt);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), electricGlowMat);
    crest.scale.set(0.85, 1.25, 0.4);
    crest.position.set(0, 1.22, -0.24);
    bodyGroup.add(crest);

    // Head with golden hero crown/wings & glowing eyes
    const head = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat));
    head.position.set(0, 1.76, 0);
    bodyGroup.add(head);

    const crown = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), goldMat));
    crown.position.set(0, 1.94, 0);
    bodyGroup.add(crown);

    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.22), goldMat));
      wing.position.set(s * 0.26, 1.96, 0.04);
      wing.rotation.z = s * -0.35;
      bodyGroup.add(wing);
    }

    const maskVisor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.07), electricGlowMat);
    maskVisor.position.set(0, 1.77, -0.22);
    bodyGroup.add(maskVisor);

    // Armored hero boots / legs
    for (const s of [-0.18, 0.18]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(s, 0.76, 0);
      const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.26), darkArmorMat));
      leg.position.y = -0.25;
      legPivot.add(leg);
      const boot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.3), bootMat));
      boot.position.set(0, -0.62, -0.02);
      legPivot.add(boot);
      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    }

    // Left arm with golden gauntlet
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.48, 1.44, 0);
    const leftArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.64, 0.22), paintMat));
    leftArm.position.y = -0.32;
    leftArmPivot.add(leftArm);
    const leftCuff = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.26), goldMat));
    leftCuff.position.y = -0.52;
    leftArmPivot.add(leftCuff);
    bodyGroup.add(leftArmPivot);
    rig.limbs.push(leftArmPivot);

    // Right arm wielding glowing PALU PETIR SUPER!
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.48, 1.44, 0);
    const rightArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), paintMat));
    rightArm.position.y = -0.31;
    rightArmPivot.add(rightArm);
    const rightCuff = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.26), goldMat));
    rightCuff.position.y = -0.52;
    rightArmPivot.add(rightCuff);

    const thunderHammer = new THREE.Group();
    thunderHammer.name = 'superhero_thunder_hammer';
    thunderHammer.position.set(0.06, -0.6, -0.22);
    thunderHammer.rotation.x = Math.PI * 0.44;
    const handle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 8), darkArmorMat));
    handle.position.set(0, -0.24, 0);
    thunderHammer.add(handle);
    const headBlock = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.38), goldMat));
    headBlock.position.set(0, -0.7, 0);
    thunderHammer.add(headBlock);
    const lightningRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 14), electricGlowMat);
    lightningRing.rotation.y = Math.PI / 2;
    lightningRing.position.set(0, -0.7, 0);
    thunderHammer.add(lightningRing);
    const lightningOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), electricGlowMat);
    lightningOrb.position.set(0, -0.7, -0.22);
    thunderHammer.add(lightningOrb);
    rightArmPivot.add(thunderHammer);
    rightArmPivot.rotation.x = 0.26;

    bodyGroup.add(rightArmPivot);
    rig.limbs.push(rightArmPivot);
  },
};

export default objectPlugin;
