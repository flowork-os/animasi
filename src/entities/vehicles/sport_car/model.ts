import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addFlareArch,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  buildProfileExtrude,
  getCarbonTexture,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 5,
  id: 'sport_car',
  name: 'Mobil Sport',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#ef4444',
  defaultScale: 1,
  halfExtents: { x: 1.02, y: 0.68, z: 2.25 },
  mass: 1400,
  maxSpeed: 40,
  soundClass: 'sedan',
  tags: ['sport', 'balap', 'cepat', 'mobil'],
  description: 'Coupe sport aerodinamis dengan bodi melengkung, splitter karbon, sayap belakang, dan velg Y-spoke.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel }) {
    const carbonMat = new THREE.MeshStandardMaterial({
      map: getCarbonTexture(),
      roughness: 0.28,
      metalness: 0.45,
    });
    const grilleMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.45,
    });
    const chromeMat = mat('#cbd5e1', 0.14, 0.94);
    const darkGlass = mat('#0a1220', 0.06, 0.42, { transparent: true, opacity: 0.88 });
    const seatMat = mat('#1c1917', 0.78, 0.08);

    // Lower sculpted GT beltline (+shapeX -> -worldZ front) so glass greenhouse sits cleanly on top
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.14, 0.34],
      [-2.08, 0.84],
      [-1.72, 0.92],
      [-0.8, 0.9],
      [0.65, 0.84],
      [1.75, 0.66],
      [2.16, 0.48],
      [2.18, 0.28],
      [1.82, 0.24],
      [-1.8, 0.26],
    ];
    const hull = shadow(new THREE.Mesh(buildProfileExtrude(hullProfile, 1.94, 0.11, 0.06, 4), paintMat));
    bodyGroup.add(hull);

    // Fastback tinted glass canopy rising above beltline
    const canopyProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.32, 0.84],
      [-0.78, 1.18],
      [0.02, 1.24],
      [0.48, 1.16],
      [1.06, 0.83],
    ];
    const canopy = shadow(new THREE.Mesh(buildProfileExtrude(canopyProfile, 1.54, 0.1, 0.04, 3), darkGlass));
    bodyGroup.add(canopy);

    // Painted roof crown & A/C-pillar frames
    const roofCap = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.94), carbonMat));
    roofCap.position.set(0, 1.255, 0.18);
    bodyGroup.add(roofCap);

    // Subtle interior bucket seats visible through glass
    for (const s of [-0.34, 0.34]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.38), seatMat);
      seat.position.set(s, 0.86, 0.26);
      seat.rotation.x = -0.22;
      bodyGroup.add(seat);
    }

    // Carbon front splitter & wide honeycomb intake
    const splitter = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.06, 0.36), carbonMat));
    splitter.position.set(0, 0.24, -2.14);
    bodyGroup.add(splitter);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.2, 0.08), grilleMat);
    intake.position.set(0, 0.42, -2.23);
    bodyGroup.add(intake);

    // Sculpted side skirts & subtle fender vents
    for (const s of [-1, 1]) {
      const skirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 2.28), carbonMat));
      skirt.position.set(s * 0.96, 0.26, -0.02);
      bodyGroup.add(skirt);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.42), darkSteel);
      vent.position.set(s * 0.98, 0.62, -0.78);
      bodyGroup.add(vent);
      addFlareArch(bodyGroup, s * 0.94, 0.37, -1.36, 0.39, 0.06, 0.18, paintMat);
      addFlareArch(bodyGroup, s * 0.95, 0.38, 1.34, 0.4, 0.065, 0.2, paintMat);
    }

    // Rear diffuser with vertical aero fins
    const diffuser = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.22, 0.18), carbonMat));
    diffuser.position.set(0, 0.35, 2.16);
    bodyGroup.add(diffuser);
    for (const fx of [-0.52, -0.18, 0.18, 0.52]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.24), darkSteel);
      fin.position.set(fx, 0.34, 2.21);
      bodyGroup.add(fin);
    }

    // Swan-neck carbon GT wing + endplates
    const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.32), carbonMat));
    wing.position.set(0, 1.12, 1.98);
    wing.rotation.x = 0.08;
    bodyGroup.add(wing);
    for (const s of [-1, 1]) {
      const ep = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.38), paintMat));
      ep.position.set(s * 0.95, 1.1, 1.98);
      bodyGroup.add(ep);
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.14), darkSteel);
      pylon.position.set(s * 0.46, 0.97, 1.94);
      pylon.rotation.x = 0.22;
      bodyGroup.add(pylon);
    }

    // Wing mirrors
    addWingMirror(bodyGroup, 0.93, 0.88, -0.7, paintMat, carbonMat, 0.88);

    // Quad titanium exhaust tips
    for (const ex of [-0.66, -0.5, 0.5, 0.66]) {
      addExhaustTip(bodyGroup, ex, 0.35, 2.18, 0.058, 0.18, chromeMat);
    }

    // Y-spoke alloy wheels with red calipers
    addProWheelPair(rig, root, {
      xOffset: 0.94,
      yCenter: 0.36,
      zPos: -1.36,
      radius: 0.36,
      width: 0.27,
      steerable: true,
      spokeCount: 10,
      spokeStyle: 'y_spoke',
      rimColor: '#cbd5e1',
      caliperColor: '#ef4444',
      centerLockColor: '#dc2626',
    });
    addProWheelPair(rig, root, {
      xOffset: 0.95,
      yCenter: 0.37,
      zPos: 1.34,
      radius: 0.37,
      width: 0.31,
      steerable: false,
      spokeCount: 10,
      spokeStyle: 'y_spoke',
      rimColor: '#cbd5e1',
      caliperColor: '#ef4444',
      centerLockColor: '#dc2626',
    });

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.68,
      frontY: 0.59,
      frontZ: -2.18,
      frontW: 0.38,
      frontH: 0.09,
      rearX: 0.68,
      rearY: 0.72,
      rearZ: 2.19,
      rearW: 0.4,
      rearH: 0.09,
      fullRearBar: true,
    });
    addBadgePlate(bodyGroup, 'GT-RS', 0.44, 0.12, new THREE.Vector3(0, 0.38, -2.26), Math.PI, '#f8fafc', '#0f172a', '#ef4444');
    addBadgePlate(bodyGroup, 'GT-RS', 0.44, 0.12, new THREE.Vector3(0, 0.56, 2.21), 0, '#f8fafc', '#0f172a', '#ef4444');
    addDecalPlate(rig, bodyGroup, 1.5, 0.34, new THREE.Vector3(1.0, 0.58, 0.04), Math.PI / 2);
  },
};

export default objectPlugin;
