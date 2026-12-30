import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { shadow } from '../../../objects/shared.ts';
import { addBadgePlate, addExhaustTip, addWingMirror } from '../../../engine/realisticCarParts.ts';

export function buildSvjAeroAndLights(
  rig: ModelRig,
  bodyGroup: THREE.Group,
  paintMat: THREE.MeshStandardMaterial,
  carbonMat: THREE.MeshStandardMaterial,
  matteBlack: THREE.MeshStandardMaterial,
  titanium: THREE.MeshStandardMaterial,
  yDrlMat: THREE.MeshStandardMaterial,
  tailLedMat: THREE.MeshStandardMaterial,
  amberMat: THREE.MeshStandardMaterial,
  revMat: THREE.MeshStandardMaterial,
): void {
  const splitter = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.075, 0.56), carbonMat));
  splitter.position.set(0, 0.19, -2.26);
  bodyGroup.add(splitter);

  for (const s of [-1, 1]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.22), matteBlack);
    intake.position.set(s * 0.62, 0.34, -2.4);
    bodyGroup.add(intake);
    const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.34), carbonMat);
    canard.position.set(s * 1.02, 0.28, -2.18);
    canard.rotation.z = s * 0.24;
    bodyGroup.add(canard);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.34), matteBlack);
    pod.position.set(s * 0.66, 0.56, -2.1);
    pod.rotation.set(0.28, s * -0.18, 0);
    bodyGroup.add(pod);
    const drlStem = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.06), yDrlMat.clone());
    drlStem.position.set(s * 0.66, 0.57, -2.26);
    drlStem.rotation.y = s * -0.18;
    bodyGroup.add(drlStem);
    const drlArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.06), yDrlMat.clone());
    drlArm.position.set(s * 0.78, 0.6, -2.23);
    drlArm.rotation.set(0, s * -0.18, s * 0.62);
    bodyGroup.add(drlArm);
    rig.headlightMeshes.push(drlStem, drlArm);
    const sigF = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.05), amberMat.clone());
    sigF.position.set(s * 0.86, 0.44, -2.42);
    bodyGroup.add(sigF);
    (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigF);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.24), matteBlack);
    vent.position.set(s * 0.36, 0.66, -1.68);
    vent.rotation.x = 0.24;
    bodyGroup.add(vent);
  }

  const wingBlade = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.065, 0.42), carbonMat));
  wingBlade.position.set(0, 1.15, 2.26);
  wingBlade.rotation.x = 0.08;
  bodyGroup.add(wingBlade);

  for (const s of [-1, 1]) {
    const endplate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.48), paintMat));
    endplate.position.set(s * 1.03, 1.14, 2.28);
    bodyGroup.add(endplate);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.24), carbonMat);
    pylon.position.set(s * 0.36, 0.96, 2.18);
    pylon.rotation.x = 0.24;
    bodyGroup.add(pylon);
    const rearVent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.08), matteBlack);
    rearVent.position.set(s * 0.62, 0.64, 2.34);
    bodyGroup.add(rearVent);
    const tlMain = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.06), tailLedMat.clone());
    tlMain.position.set(s * 0.66, 0.72, 2.38);
    bodyGroup.add(tlMain);
    const tlDiag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), tailLedMat.clone());
    tlDiag.position.set(s * 0.82, 0.68, 2.38);
    tlDiag.rotation.z = s * -0.58;
    bodyGroup.add(tlDiag);
    rig.taillightMeshes.push(tlMain, tlDiag);
    const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.06), amberMat.clone());
    sigR.position.set(s * 0.86, 0.6, 2.38);
    bodyGroup.add(sigR);
    (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigR);
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.06), revMat.clone());
    rev.position.set(s * 0.46, 0.6, 2.38);
    bodyGroup.add(rev);
    if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
    rig.reverseLightMeshes.push(rev);
  }

  addExhaustTip(bodyGroup, -0.14, 0.56, 2.38, 0.095, 0.16, titanium);
  addExhaustTip(bodyGroup, 0.14, 0.56, 2.38, 0.095, 0.16, titanium);

  const diffuser = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.18, 0.28), carbonMat));
  diffuser.position.set(0, 0.26, 2.28);
  bodyGroup.add(diffuser);
  for (const fx of [-0.72, -0.44, -0.18, 0.18, 0.44, 0.72]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.34), carbonMat);
    fin.position.set(fx, 0.25, 2.3);
    bodyGroup.add(fin);
  }

  addWingMirror(bodyGroup, 0.88, 0.81, -0.68, paintMat, carbonMat, 0.92);
  addBadgePlate(bodyGroup, 'SVJ V12', 0.46, 0.11, new THREE.Vector3(0, 0.37, 2.39), 0, '#0f172a', '#facc15', '#dc2626');
  addBadgePlate(bodyGroup, 'SVJ V12', 0.42, 0.1, new THREE.Vector3(0, 0.28, -2.53), Math.PI, '#0f172a', '#facc15', '#dc2626');
}
