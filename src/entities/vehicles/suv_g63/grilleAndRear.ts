import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { addDecalPlate, shadow } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addProWheelPair,
  addWingMirror,
} from '../../../engine/realisticCarParts.ts';

export interface G63TrimMaterials {
  paintMat: THREE.Material;
  obsidianTrim: THREE.Material;
  chromeMat: THREE.Material;
  brushSteel: THREE.Material;
  haloMat: THREE.Material;
  tailMat: THREE.Material;
  amberMat: THREE.Material;
  revMat: THREE.Material;
}

export function buildG63GrilleAndRear(
  rig: ModelRig,
  root: THREE.Group,
  bodyGroup: THREE.Group,
  mats: G63TrimMaterials,
): void {
  const { paintMat, obsidianTrim, chromeMat, brushSteel, haloMat, tailMat, amberMat, revMat } = mats;

  // 3. Signature Panamericana Front Grille + Round Halo LED Headlights + Bullbar Bumper
  const grilleHousing = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.42, 0.1), obsidianTrim);
  grilleHousing.position.set(0, 0.96, -2.28);
  bodyGroup.add(grilleHousing);
  for (let i = -5; i <= 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.38, 0.045), chromeMat);
    slat.position.set(i * 0.082, 0.96, -2.33);
    bodyGroup.add(slat);
  }
  const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 18), chromeMat);
  starRing.position.set(0, 0.96, -2.355);
  bodyGroup.add(starRing);
  for (let k = 0; k < 3; k++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.1, 0.02), chromeMat);
    const a = (k * Math.PI * 2) / 3;
    spoke.position.set(Math.sin(a) * 0.048, 0.96 + Math.cos(a) * 0.048, -2.355);
    spoke.rotation.z = -a;
    bodyGroup.add(spoke);
  }

  for (const s of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.1), obsidianTrim);
    bezel.position.set(s * 0.72, 0.96, -2.28);
    bodyGroup.add(bezel);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.024, 10, 20), haloMat.clone());
    halo.position.set(s * 0.72, 0.96, -2.335);
    bodyGroup.add(halo);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), haloMat.clone());
    core.position.set(s * 0.72, 0.96, -2.33);
    core.rotation.y = Math.PI;
    bodyGroup.add(core);
    rig.headlightMeshes.push(halo, core);
  }

  const fBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.34, 0.28), obsidianTrim));
  fBumper.position.set(0, 0.56, -2.24);
  bodyGroup.add(fBumper);
  const skid = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 0.26), brushSteel);
  skid.position.set(0, 0.42, -2.28);
  skid.rotation.x = 0.22;
  bodyGroup.add(skid);

  const barGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.08, 10);
  barGeo.rotateZ(Math.PI / 2);
  const topBar = new THREE.Mesh(barGeo, chromeMat);
  topBar.position.set(0, 1.08, -2.38);
  bodyGroup.add(topBar);
  const midBar = new THREE.Mesh(barGeo, chromeMat);
  midBar.position.set(0, 0.76, -2.4);
  bodyGroup.add(midBar);
  for (const s of [-1, 1]) {
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 10), chromeMat);
    upright.position.set(s * 0.48, 0.84, -2.38);
    bodyGroup.add(upright);
  }

  // 4. Roof Expedition Rack + Slim LED Lightbar
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.5), obsidianTrim);
    rail.position.set(s * 0.74, 2.01, 0.42);
    bodyGroup.add(rail);
  }
  for (const rz of [-0.62, 0.32, 1.32]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.045, 0.07), obsidianTrim);
    cross.position.set(0, 2.03, rz);
    bodyGroup.add(cross);
  }
  const roofLed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.065, 0.08), haloMat.clone());
  roofLed.position.set(0, 2.01, -0.78);
  bodyGroup.add(roofLed);
  rig.headlightMeshes.push(roofLed);

  // 5. Rear Tailgate: Spare Wheel Cover + Taillights
  const rBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.24), obsidianTrim));
  rBumper.position.set(0, 0.52, 2.25);
  bodyGroup.add(rBumper);

  const spareWrap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 22), paintMat));
  spareWrap.rotation.x = Math.PI / 2;
  spareWrap.position.set(0, 1.18, 2.38);
  bodyGroup.add(spareWrap);
  const spareRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 10, 24), chromeMat);
  spareRing.position.set(0, 1.18, 2.5);
  bodyGroup.add(spareRing);
  const rearEmblem = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 16), chromeMat);
  rearEmblem.position.set(0, 1.18, 2.53);
  bodyGroup.add(rearEmblem);

  for (const s of [-1, 1]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), tailMat.clone());
    tl.position.set(s * 0.78, 0.8, 2.27);
    bodyGroup.add(tl);
    rig.taillightMeshes.push(tl);
    const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), amberMat.clone());
    sigR.position.set(s * 0.86, 0.68, 2.27);
    bodyGroup.add(sigR);
    (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigR);
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), revMat.clone());
    rev.position.set(s * 0.62, 0.68, 2.27);
    bodyGroup.add(rev);
    if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
    rig.reverseLightMeshes.push(rev);
  }

  addWingMirror(bodyGroup, 0.96, 1.38, -0.58, paintMat, obsidianTrim, 1.18);
  addBadgePlate(bodyGroup, 'G63 AMG', 0.48, 0.11, new THREE.Vector3(0, 0.56, -2.39), Math.PI, '#f8fafc', '#0f172a', '#111827');
  addBadgePlate(bodyGroup, 'G63 AMG', 0.48, 0.11, new THREE.Vector3(0, 0.54, 2.38), 0, '#f8fafc', '#0f172a', '#111827');

  // 6. 20-inch twin-spoke AMG wheels
  addProWheelPair(rig, root, {
    xOffset: 0.96,
    yCenter: 0.42,
    zPos: -1.44,
    radius: 0.42,
    width: 0.3,
    steerable: true,
    spokeCount: 10,
    spokeStyle: 'twin_spoke',
    rimColor: '#272f3b',
    caliperColor: '#dc2626',
    centerLockColor: '#94a3b8',
  });
  addProWheelPair(rig, root, {
    xOffset: 0.96,
    yCenter: 0.42,
    zPos: 1.44,
    radius: 0.42,
    width: 0.3,
    steerable: false,
    spokeCount: 10,
    spokeStyle: 'twin_spoke',
    rimColor: '#272f3b',
    caliperColor: '#dc2626',
    centerLockColor: '#94a3b8',
  });

  addDecalPlate(rig, bodyGroup, 1.85, 0.4, new THREE.Vector3(1.01, 0.94, 0.2), Math.PI / 2);
}
