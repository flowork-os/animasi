import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { shadow } from '../../../objects/shared.ts';
import { addFlareArch, buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

export interface RaptorBodyMaterials {
  paintMat: THREE.Material;
  glassMat: THREE.Material;
  raptorBlack: THREE.Material;
  bedLinerMat: THREE.Material;
  shockBlue: THREE.Material;
  amberLed: THREE.Material;
}

export function buildRaptorBodyAndBed(
  rig: ModelRig,
  bodyGroup: THREE.Group,
  mats: RaptorBodyMaterials,
): void {
  const { paintMat, glassMat, raptorBlack, bedLinerMat, shockBlue, amberLed } = mats;

  // 1. Widebody Crew-Cab Pickup Silhouette (long hood + tall spacious cab + separate open rear bed)
  const cabProfile: ReadonlyArray<readonly [number, number]> = [
    [2.64, 0.52],
    [2.62, 1.28],
    [2.5, 1.38],
    [1.15, 1.44],
    [0.64, 2.02],
    [-0.78, 2.02],
    [-0.86, 1.38],
    [-0.86, 0.54],
    [2.64, 0.52],
  ];
  const cabGeo = buildProfileExtrude(cabProfile, 2.08, 0.055, 0.045, 2);
  bodyGroup.add(shadow(new THREE.Mesh(cabGeo, paintMat)));

  const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.26, 5.15), raptorBlack));
  frame.position.set(0, 0.5, 0.0);
  bodyGroup.add(frame);

  // Open Pickup Cargo Bed with outer painted walls, ribbed black bedliner & tailgate
  const bedFloor = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.16, 1.88), bedLinerMat));
  bedFloor.position.set(0, 0.76, 1.8);
  bodyGroup.add(bedFloor);
  for (let r = -3; r <= 3; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 1.76), raptorBlack);
    rib.position.set(r * 0.24, 0.85, 1.8);
    bodyGroup.add(rib);
  }
  for (const s of [-1, 1]) {
    const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 1.92), paintMat));
    wall.position.set(s * 0.99, 1.06, 1.8);
    bodyGroup.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 1.94), raptorBlack);
    cap.position.set(s * 0.99, 1.42, 1.8);
    bodyGroup.add(cap);
  }
  const tailgate = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.68, 0.16), paintMat));
  tailgate.position.set(0, 1.06, 2.7);
  bodyGroup.add(tailgate);
  const tailPanel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 0.06), raptorBlack);
  tailPanel.position.set(0, 1.14, 2.79);
  bodyGroup.add(tailPanel);

  // Wide Baja Chase Roll Bar + Spare Off-Road Tire strapped in the cargo bed
  for (const s of [-1, 1]) {
    const mainHoop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.68, 10), raptorBlack);
    mainHoop.position.set(s * 0.88, 1.72, 1.06);
    bodyGroup.add(mainHoop);

    const kicker = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.98, 10), raptorBlack);
    kicker.position.set(s * 0.88, 1.68, 1.48);
    kicker.rotation.x = 0.72;
    bodyGroup.add(kicker);
  }
  const chaseTop = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.09, 0.12), raptorBlack);
  chaseTop.position.set(0, 2.02, 1.06);
  bodyGroup.add(chaseTop);
  for (const lx of [-0.52, 0, 0.52]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), amberLed.clone());
    pod.position.set(lx, 2.09, 1.03);
    bodyGroup.add(pod);
    rig.lampBulbMeshes.push(pod);
  }

  const spareTire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 18), bedLinerMat));
  spareTire.position.set(0, 1.12, 1.98);
  spareTire.rotation.x = -0.82;
  bodyGroup.add(spareTire);
  const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.37, 12), raptorBlack);
  spareRim.position.copy(spareTire.position);
  spareRim.rotation.copy(spareTire.rotation);
  bodyGroup.add(spareRim);

  // 2. Muscular Widebody Flares, Knobby Wheel Wells, FOX Shock Accents & Tubular Side Steps
  for (const s of [-1, 1]) {
    addFlareArch(bodyGroup, s * 1.06, 0.47, -1.72, 0.53, 0.1, 0.22, raptorBlack, false);
    addFlareArch(bodyGroup, s * 1.06, 0.47, 1.72, 0.53, 0.1, 0.22, raptorBlack, false);

    for (const wz of [-1.72, 1.72]) {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 16), bedLinerMat);
      well.rotation.z = Math.PI / 2;
      well.position.set(s * 0.9, 0.47, wz);
      bodyGroup.add(well);
    }
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 8), shockBlue);
    shock.position.set(s * 0.86, 0.72, -1.72);
    shock.rotation.z = s * -0.14;
    bodyGroup.add(shock);

    const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 2.08), raptorBlack));
    step.position.set(s * 1.12, 0.44, -0.02);
    bodyGroup.add(step);

    const fVent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.22), raptorBlack);
    fVent.position.set(s * 1.09, 1.24, -1.04);
    bodyGroup.add(fVent);
  }

  // Power-dome vented hood bulge
  const hoodScoop = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.05), paintMat));
  hoodScoop.position.set(0, 1.44, -1.84);
  bodyGroup.add(hoodScoop);
  const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.36), raptorBlack);
  hoodVent.position.set(0, 1.48, -1.72);
  bodyGroup.add(hoodVent);

  // 3. Crew-Cab Windows
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.62), glassMat);
  wind.position.set(0, 1.73, -0.99);
  wind.rotation.x = Math.PI + 0.68;
  bodyGroup.add(wind);

  for (const s of [-1, 1]) {
    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.5), glassMat);
    fWin.position.set(s * 1.09, 1.7, -0.25);
    fWin.rotation.y = s * (Math.PI / 2);
    bodyGroup.add(fWin);
    const rWin = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.5), glassMat);
    rWin.position.set(s * 1.09, 1.7, 0.5);
    rWin.rotation.y = s * (Math.PI / 2);
    bodyGroup.add(rWin);
  }
  const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.48), glassMat);
  rearWin.position.set(0, 1.7, 0.94);
  bodyGroup.add(rearWin);
}
