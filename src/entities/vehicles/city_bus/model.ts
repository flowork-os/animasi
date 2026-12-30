import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addFlareArch,
  addGrilleBars,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  addWipers,
  buildProfileExtrude,
} from '../../../engine/realisticCarParts.ts';

function getBusSignTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '800 46px "Inter", monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 50);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const objectPlugin: ObjectPlugin = {
  order: 3,
  id: 'city_bus',
  name: 'Bus Kota',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#dc2626',
  defaultScale: 1,
  halfExtents: { x: 1.35, y: 1.65, z: 4.9 },
  mass: 8800,
  maxSpeed: 23,
  soundClass: 'truck',
  tags: ['bus', 'penumpang', 'kota'],
  description: 'Bus kota low-floor modern berjendela panoramik, papan LED tujuan, pintu lipat, dan unit AC atap.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, trimMat }) {
    const skirtMat = mat('#e2e8f0', 0.4, 0.16);
    const rubberMat = mat('#111419', 0.88, 0.08);
    const darkGlass = mat('#0b1322', 0.06, 0.42, { transparent: true, opacity: 0.9 });
    const chromeMat = mat('#cbd5e1', 0.2, 0.88);

    // Aerodynamic beveled low-floor transit bus body (+shapeX -> -worldZ front)
    const busProfile: ReadonlyArray<readonly [number, number]> = [
      [-4.68, 0.42],
      [-4.62, 2.78],
      [-4.42, 2.94],
      [4.28, 2.94],
      [4.66, 2.62],
      [4.76, 1.35],
      [4.68, 0.42],
    ];
    const body = shadow(new THREE.Mesh(buildProfileExtrude(busProfile, 2.52, 0.11, 0.08, 3), paintMat));
    bodyGroup.add(body);

    // Contrasting silver-white lower skirt band
    const skirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.56, 9.4), skirtMat));
    skirt.position.set(0, 0.72, 0.02);
    bodyGroup.add(skirt);

    // Black rubber front & rear bumpers
    const fBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.34, 0.24), rubberMat));
    fBumper.position.set(0, 0.56, -4.76);
    bodyGroup.add(fBumper);
    const rBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.3, 0.22), rubberMat));
    rBumper.position.set(0, 0.54, 4.74);
    bodyGroup.add(rBumper);

    // Large panoramic front windshield + wipers
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 0.07), darkGlass);
    wind.position.set(0, 1.88, -4.78);
    wind.rotation.x = 0.06;
    bodyGroup.add(wind);
    addWipers(bodyGroup, 1.28, -4.83, 1.9, 0.06, rubberMat);

    // LED amber matrix destination sign
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.78, 0.28),
      new THREE.MeshStandardMaterial({
        map: getBusSignTexture('01  CITY CENTER'),
        emissive: new THREE.Color('#f59e0b'),
        emissiveMap: getBusSignTexture('01  CITY CENTER'),
        emissiveIntensity: 0.9,
        roughness: 0.25,
      }),
    );
    signMesh.position.set(0, 2.66, -4.75);
    signMesh.rotation.y = Math.PI;
    bodyGroup.add(signMesh);

    // Panoramic side window ribbons + crisp black mullions + passenger doors on right side
    for (const s of [-1, 1]) {
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 8.75), darkGlass);
      winBand.position.set(s * 1.265, 2.08, 0.05);
      bodyGroup.add(winBand);
      // Black window belt trim
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.07, 8.8), rubberMat);
      belt.position.set(s * 1.265, 1.56, 0.05);
      bodyGroup.add(belt);
      for (let z = -3.2; z <= 3.6; z += 1.7) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.09), rubberMat);
        mullion.position.set(s * 1.268, 2.08, z);
        bodyGroup.add(mullion);
      }
      // Wheel arch cutouts / flares
      addFlareArch(bodyGroup, s * 1.23, 0.54, -2.95, 0.56, 0.09, 0.16, rubberMat);
      addFlareArch(bodyGroup, s * 1.23, 0.54, 2.2, 0.56, 0.09, 0.16, rubberMat);
    }

    // Folding double doors on starboard (+X) side
    for (const dz of [-3.65, -0.35]) {
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.92, 0.92), rubberMat);
      doorFrame.position.set(1.262, 1.46, dz);
      bodyGroup.add(doorFrame);
      const doorGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.48, 0.34), darkGlass);
      doorGlassL.position.set(1.265, 1.52, dz - 0.2);
      bodyGroup.add(doorGlassL);
      const doorGlassR = doorGlassL.clone();
      doorGlassR.position.z = dz + 0.2;
      bodyGroup.add(doorGlassR);
    }

    // Rear engine bay louvered grille
    addGrilleBars(bodyGroup, 1.72, 0.62, 1.15, 4.78, 5, rubberMat, darkSteel);
    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 0.07), darkGlass);
    rearWin.position.set(0, 2.15, 4.74);
    bodyGroup.add(rearWin);

    // Dual aerodynamic roof HVAC pods + front clearance lights
    for (const az of [-1.2, 1.7]) {
      const pod = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 2.15), trimMat));
      pod.position.set(0, 3.08, az);
      bodyGroup.add(pod);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 1.65), darkSteel);
      vent.position.set(0, 3.22, az);
      bodyGroup.add(vent);
    }

    // Wide coach-style transit wing mirrors (arm extends forward)
    addWingMirror(bodyGroup, 1.24, 2.08, -4.45, rubberMat, darkSteel, 1.35);

    addExhaustTip(bodyGroup, -0.82, 0.42, 4.72, 0.065, 0.24, chromeMat);

    // Heavy transit bus wheels
    addProWheelPair(rig, root, {
      xOffset: 1.2,
      yCenter: 0.52,
      zPos: -2.95,
      radius: 0.52,
      width: 0.34,
      steerable: true,
      spokeCount: 8,
      spokeStyle: 'twin_spoke',
      rimColor: '#94a3b8',
      caliperColor: '#334155',
      centerLockColor: '#1e293b',
    });
    addProWheelPair(rig, root, {
      xOffset: 1.18,
      yCenter: 0.52,
      zPos: 2.2,
      radius: 0.52,
      width: 0.42,
      steerable: false,
      spokeCount: 8,
      spokeStyle: 'twin_spoke',
      rimColor: '#94a3b8',
      caliperColor: '#334155',
      centerLockColor: '#1e293b',
    });

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.94,
      frontY: 0.94,
      frontZ: -4.82,
      frontW: 0.36,
      frontH: 0.14,
      rearX: 0.96,
      rearY: 1.02,
      rearZ: 4.77,
      rearW: 0.38,
      rearH: 0.18,
    });
    addBadgePlate(bodyGroup, 'BUS 01', 0.52, 0.14, new THREE.Vector3(0, 0.62, -4.89), Math.PI, '#facc15', '#0f172a', '#dc2626');
    addBadgePlate(bodyGroup, 'BUS 01', 0.52, 0.14, new THREE.Vector3(0, 0.64, 4.86), 0, '#facc15', '#0f172a', '#dc2626');
    addDecalPlate(rig, bodyGroup, 4.2, 0.72, new THREE.Vector3(1.29, 1.12, 1.6), Math.PI / 2);
  },
};

export default objectPlugin;
