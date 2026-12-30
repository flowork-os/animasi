import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { shadow } from '../../../objects/shared.ts';
import {
  addExhaustTip,
  addFlareArch,
  buildProfileExtrude,
} from '../../../engine/realisticCarParts.ts';

export interface G63BodyMaterials {
  paintMat: THREE.Material;
  glassMat: THREE.Material;
  obsidianTrim: THREE.Material;
  chromeMat: THREE.Material;
  brushSteel: THREE.Material;
  amberMat: THREE.Material;
}

export function buildG63BodyAndCabin(
  rig: ModelRig,
  bodyGroup: THREE.Group,
  mats: G63BodyMaterials,
): void {
  const { paintMat, glassMat, obsidianTrim, chromeMat, brushSteel, amberMat } = mats;

  // 1. Iconic Upright Boxy G-Wagen Body Silhouette
  const bodyProfile: ReadonlyArray<readonly [number, number]> = [
    [2.22, 0.44],
    [2.2, 1.18],
    [2.12, 1.24],
    [0.86, 1.26],
    [0.54, 1.94],
    [-2.14, 1.94],
    [-2.2, 1.88],
    [-2.24, 0.44],
    [2.22, 0.44],
  ];
  const bodyGeo = buildProfileExtrude(bodyProfile, 1.94, 0.055, 0.04, 2);
  bodyGroup.add(shadow(new THREE.Mesh(bodyGeo, paintMat)));

  const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.28, 4.2), obsidianTrim));
  chassis.position.set(0, 0.42, 0);
  bodyGroup.add(chassis);

  for (const s of [-1, 1]) {
    const rub = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 4.28), obsidianTrim);
    rub.position.set(s * 0.985, 1.04, 0.0);
    bodyGroup.add(rub);

    addFlareArch(bodyGroup, s * 0.99, 0.42, -1.44, 0.47, 0.09, 0.2, paintMat, true);
    addFlareArch(bodyGroup, s * 0.99, 0.42, 1.44, 0.47, 0.09, 0.2, paintMat, true);

    for (const wz of [-1.44, 1.44]) {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 16), obsidianTrim);
      well.rotation.z = Math.PI / 2;
      well.position.set(s * 0.84, 0.42, wz);
      bodyGroup.add(well);
    }

    const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 1.92), brushSteel));
    step.position.set(s * 1.01, 0.38, 0);
    bodyGroup.add(step);

    // Signature AMG side-exit twin chrome exhaust tips
    addExhaustTip(bodyGroup, s * 1.06, 0.34, 0.72, 0.048, 0.16, chromeMat, s * Math.PI * 0.42);
    addExhaustTip(bodyGroup, s * 1.06, 0.34, 0.85, 0.048, 0.16, chromeMat, s * Math.PI * 0.42);

    // Exterior door hinges & classic pull handles
    for (const hz of [-0.7, 0.32]) {
      for (const hy of [0.88, 1.2]) {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.09), obsidianTrim);
        hinge.position.set(s * 0.985, hy, hz);
        bodyGroup.add(hinge);
      }
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.18), chromeMat);
      handle.position.set(s * 0.99, 1.16, hz + 0.62);
      bodyGroup.add(handle);
    }

    // Hood-top protruding front turn signal pods
    const podBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), obsidianTrim));
    podBase.position.set(s * 0.78, 1.3, -1.86);
    bodyGroup.add(podBase);
    const podLens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.08), amberMat.clone());
    podLens.position.set(s * 0.78, 1.32, -1.96);
    bodyGroup.add(podLens);
    (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(podLens);
  }

  // 2. Crisp Windows
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.6), glassMat);
  wind.position.set(0, 1.59, -0.78);
  wind.rotation.x = Math.PI + 0.42;
  bodyGroup.add(wind);

  for (const wx of [-0.42, 0.32]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.035), obsidianTrim);
    wiper.position.set(wx, 1.35, -0.89);
    wiper.rotation.z = 0.06;
    bodyGroup.add(wiper);
  }

  const winSpecs = [
    { z: -0.22, len: 0.86 },
    { z: 0.76, len: 0.82 },
    { z: 1.66, len: 0.74 },
  ];
  for (const s of [-1, 1]) {
    for (const w of winSpecs) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w.len, 0.56), glassMat);
      pane.position.set(s * 0.99, 1.58, w.z);
      pane.rotation.y = s * (Math.PI / 2);
      bodyGroup.add(pane);
    }
  }
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.56), glassMat);
  rearGlass.position.set(0, 1.58, 2.31);
  bodyGroup.add(rearGlass);
}
