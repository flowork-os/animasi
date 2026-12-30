import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

export interface SatriaMats {
  paintMat: THREE.MeshStandardMaterial;
  pearlArmor: THREE.MeshStandardMaterial;
  navyJoint: THREE.MeshStandardMaterial;
  skinTone: THREE.MeshStandardMaterial;
  hairDark: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  starGlow: THREE.MeshStandardMaterial;
  shieldGlass: THREE.MeshStandardMaterial;
  capeMat: THREE.MeshStandardMaterial;
}

export function buildSatriaLegsAndTorso(rig: ModelRig, bodyGroup: THREE.Group, m: SatriaMats): void {
  const legOffsets = [-0.24, 0.24];
  const legNames = ['roblox_leg_l', 'roblox_leg_r'];
  legOffsets.forEach((xOff, i) => {
    const legPivot = new THREE.Group();
    legPivot.name = legNames[i];
    legPivot.position.set(xOff, 1.0, 0);

    const thigh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.24, 6, 12), m.navyJoint));
    thigh.scale.set(1, 1, 1.06);
    thigh.position.y = -0.26;
    legPivot.add(thigh);

    const thighPlate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.12), m.pearlArmor));
    thighPlate.position.set(0, -0.24, -0.15);
    legPivot.add(thighPlate);

    const kneeDisc = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), m.navyJoint));
    kneeDisc.position.set(0, -0.5, -0.02);
    legPivot.add(kneeDisc);
    const kneeCap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.12), m.goldTrim));
    kneeCap.position.set(0, -0.5, -0.19);
    kneeCap.rotation.x = -0.12;
    legPivot.add(kneeCap);

    const greave = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.42, 12), m.pearlArmor));
    greave.position.set(0, -0.72, 0.01);
    legPivot.add(greave);
    const shinStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), m.goldTrim);
    shinStripe.position.set(0, -0.72, -0.17);
    legPivot.add(shinStripe);

    const bootGeo = buildProfileExtrude(
      [[-0.2, 0.02], [0.29, 0.02], [0.32, 0.12], [0.2, 0.22], [-0.18, 0.22]],
      0.34, 0.035, 0.025, 2,
    );
    const boot = shadow(new THREE.Mesh(bootGeo, m.pearlArmor));
    boot.position.set(0, -1.0, 0);
    legPivot.add(boot);

    const soleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.5), m.starGlow);
    soleGlow.position.set(0, -0.97, -0.05);
    legPivot.add(soleGlow);

    bodyGroup.add(legPivot);
    rig.limbs.push(legPivot);
  });

  const pelvis = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.24, 12), m.navyJoint));
  pelvis.scale.set(1.28, 1, 0.72);
  pelvis.position.set(0, 1.04, 0);
  bodyGroup.add(pelvis);

  const abCore = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.33, 0.42, 12), m.navyJoint));
  abCore.scale.set(1.18, 1, 0.68);
  abCore.position.set(0, 1.32, 0);
  bodyGroup.add(abCore);

  const chestGeo = buildProfileExtrude(
    [[-0.26, 1.42], [0.28, 1.42], [0.35, 1.72], [0.24, 1.98], [-0.24, 1.98]],
    0.98, 0.09, 0.05, 3,
  );
  bodyGroup.add(shadow(new THREE.Mesh(chestGeo, m.paintMat)));

  const breastplate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.14), m.pearlArmor));
  breastplate.position.set(0, 1.66, -0.28);
  breastplate.rotation.x = -0.08;
  bodyGroup.add(breastplate);

  const collar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 16), m.goldTrim));
  collar.rotation.x = Math.PI / 2 - 0.1;
  collar.scale.set(1.38, 0.88, 1);
  collar.position.set(0, 1.98, 0.0);
  bodyGroup.add(collar);

  const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.5), m.goldTrim));
  belt.position.set(0, 1.12, 0);
  bodyGroup.add(belt);
  for (const sx of [-0.3, 0.3]) {
    const pouch = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.14), m.pearlArmor));
    pouch.position.set(sx, 1.12, -0.24);
    bodyGroup.add(pouch);
  }
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), m.starGlow);
  buckle.scale.set(1.1, 0.85, 0.5);
  buckle.position.set(0, 1.12, -0.3);
  bodyGroup.add(buckle);

  const coreRing = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.036, 8, 18), m.goldTrim));
  coreRing.position.set(0, 1.66, -0.37);
  bodyGroup.add(coreRing);
  const starCoreA = new THREE.Mesh(new THREE.OctahedronGeometry(0.155, 0), m.starGlow);
  starCoreA.scale.set(1, 1, 0.42);
  starCoreA.position.set(0, 1.66, -0.38);
  bodyGroup.add(starCoreA);
  const starCoreB = new THREE.Mesh(new THREE.OctahedronGeometry(0.155, 0), m.starGlow);
  starCoreB.scale.set(1, 1, 0.42);
  starCoreB.rotation.z = Math.PI / 4;
  starCoreB.position.set(0, 1.66, -0.38);
  bodyGroup.add(starCoreB);
}
