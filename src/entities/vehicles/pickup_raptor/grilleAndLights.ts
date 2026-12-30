import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { addDecalPlate, shadow } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addProWheelPair,
  addWingMirror,
} from '../../../engine/realisticCarParts.ts';

export interface RaptorTrimMaterials {
  raptorBlack: THREE.Material;
  honeycombMat: THREE.Material;
  skidSteel: THREE.Material;
  chromeMat: THREE.Material;
  cClampLed: THREE.Material;
  amberLed: THREE.Material;
  tailLed: THREE.Material;
  revMat: THREE.Material;
}

export function buildRaptorGrilleAndLights(
  rig: ModelRig,
  root: THREE.Group,
  bodyGroup: THREE.Group,
  mats: RaptorTrimMaterials,
): void {
  const { raptorBlack, honeycombMat, skidSteel, chromeMat, cClampLed, amberLed, tailLed, revMat } = mats;

  // 4. Iconic Black Honeycomb Raptor Grille + 3 Amber Marker LEDs + C-Clamp Headlights + Baja Skid Bumper
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 0.12), honeycombMat);
  grille.position.set(0, 1.06, -2.72);
  bodyGroup.add(grille);

  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.11, 0.08), raptorBlack);
  grilleBar.position.set(0, 1.06, -2.77);
  bodyGroup.add(grilleBar);

  for (const ax of [-0.34, 0, 0.34]) {
    const mk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.07), amberLed.clone());
    mk.position.set(ax, 1.24, -2.78);
    bodyGroup.add(mk);
    rig.lampBulbMeshes.push(mk);
  }

  for (const s of [-1, 1]) {
    const hlTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.058, 0.07), cClampLed.clone());
    hlTop.position.set(s * 0.9, 1.22, -2.75);
    bodyGroup.add(hlTop);
    const hlBot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.058, 0.07), cClampLed.clone());
    hlBot.position.set(s * 0.9, 0.9, -2.75);
    bodyGroup.add(hlBot);
    const hlOut = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.07), cClampLed.clone());
    hlOut.position.set(s * 1.02, 1.06, -2.75);
    bodyGroup.add(hlOut);
    rig.headlightMeshes.push(hlTop, hlBot, hlOut);

    const sigF = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.14), amberLed.clone());
    sigF.position.set(s * 1.15, 0.98, -2.14);
    bodyGroup.add(sigF);
    (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigF);
  }

  const fBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.28, 0.3), raptorBlack));
  fBumper.position.set(0, 0.68, -2.68);
  bodyGroup.add(fBumper);
  const fSkid = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.42), skidSteel));
  fSkid.position.set(0, 0.49, -2.66);
  fSkid.rotation.x = 0.38;
  bodyGroup.add(fSkid);
  for (const s of [-1, 1]) {
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), cClampLed.clone());
    fog.position.set(s * 0.8, 0.68, -2.84);
    bodyGroup.add(fog);
    rig.headlightMeshes.push(fog);
  }

  // 5. Rear Bumper, Dual Wide Exhaust Tips & Red C-Clamp Taillights
  const rBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.26, 0.26), raptorBlack));
  rBumper.position.set(0, 0.64, 2.74);
  bodyGroup.add(rBumper);
  addExhaustTip(bodyGroup, -0.56, 0.56, 2.86, 0.075, 0.16, chromeMat);
  addExhaustTip(bodyGroup, 0.56, 0.56, 2.86, 0.075, 0.16, chromeMat);

  for (const s of [-1, 1]) {
    const tlOut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.06), tailLed.clone());
    tlOut.position.set(s * 1.0, 1.08, 2.79);
    bodyGroup.add(tlOut);
    const tlTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), tailLed.clone());
    tlTop.position.set(s * 0.92, 1.22, 2.79);
    bodyGroup.add(tlTop);
    const tlBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), tailLed.clone());
    tlBot.position.set(s * 0.92, 0.94, 2.79);
    bodyGroup.add(tlBot);
    rig.taillightMeshes.push(tlOut, tlTop, tlBot);

    const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), amberLed.clone());
    sigR.position.set(s * 0.92, 0.84, 2.79);
    bodyGroup.add(sigR);
    (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigR);

    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), revMat.clone());
    rev.position.set(s * 0.84, 1.08, 2.79);
    bodyGroup.add(rev);
    if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
    rig.reverseLightMeshes.push(rev);
  }

  addWingMirror(bodyGroup, 1.06, 1.48, -0.64, raptorBlack, raptorBlack, 1.25);
  addBadgePlate(bodyGroup, 'RAPTOR R', 0.5, 0.11, new THREE.Vector3(0, 0.68, -2.84), Math.PI, '#0f172a', '#f97316', '#dc2626');
  addBadgePlate(bodyGroup, 'RAPTOR R', 0.5, 0.11, new THREE.Vector3(0, 0.64, 2.88), 0, '#0f172a', '#f97316', '#dc2626');

  // 6. Massive 37-inch knobby all-terrain tires on 6-spoke beadlock wheels
  addProWheelPair(rig, root, {
    xOffset: 1.02,
    yCenter: 0.47,
    zPos: -1.72,
    radius: 0.47,
    width: 0.36,
    steerable: true,
    spokeCount: 6,
    spokeStyle: 'beadlock',
    rimColor: '#1f2630',
    caliperColor: '#f97316',
    knobby: true,
    centerLockColor: '#dc2626',
  });
  addProWheelPair(rig, root, {
    xOffset: 1.02,
    yCenter: 0.47,
    zPos: 1.72,
    radius: 0.47,
    width: 0.36,
    steerable: false,
    spokeCount: 6,
    spokeStyle: 'beadlock',
    rimColor: '#1f2630',
    caliperColor: '#f97316',
    knobby: true,
    centerLockColor: '#dc2626',
  });

  addDecalPlate(rig, bodyGroup, 1.9, 0.42, new THREE.Vector3(1.11, 1.02, -0.05), Math.PI / 2);
}
