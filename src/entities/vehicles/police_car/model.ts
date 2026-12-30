import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addFlareArch,
  addGrilleBars,
  addProEmergencyLightbar,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  addWipers,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 7,
  id: 'police_car',
  name: 'Mobil Polisi',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#1e3a8a',
  defaultScale: 1,
  halfExtents: { x: 1.02, y: 0.9, z: 2.32 },
  mass: 1850,
  maxSpeed: 38,
  soundClass: 'sedan',
  tags: ['polisi', 'patroli', 'sirine', 'mobil'],
  description: 'Mobil patroli interceptor dengan push bar taktis, lampu sorot A-pillar, sirine LED tipis, dan knalpot ganda.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel }) {
    const whiteMat = mat('#f8fafc', 0.32, 0.08);
    const rubberMat = mat('#111419', 0.85, 0.08);
    const chromeMat = mat('#cbd5e1', 0.16, 0.9);
    const darkGlass = mat('#0a1220', 0.06, 0.4, { transparent: true, opacity: 0.9 });
    const meshMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.45,
    });

    // Sleek Charger-inspired interceptor lower sedan hull (+shapeX -> -worldZ front)
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.2, 0.42],
      [-2.14, 0.96],
      [-1.78, 1.04],
      [-0.88, 1.02],
      [0.86, 0.98],
      [1.82, 0.84],
      [2.2, 0.62],
      [2.22, 0.36],
      [-1.92, 0.36],
    ];
    const hull = shadow(new THREE.Mesh(buildProfileExtrude(hullProfile, 1.94, 0.1, 0.06, 3), paintMat));
    bodyGroup.add(hull);

    // Contrasting white patrol doors + roof
    const doorBand = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.54, 1.88), whiteMat);
    doorBand.position.set(0, 0.72, -0.02);
    bodyGroup.add(doorBand);

    const cabinProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.4, 0.98],
      [-0.82, 1.46],
      [0.44, 1.48],
      [1.04, 0.98],
    ];
    const cabin = shadow(new THREE.Mesh(buildProfileExtrude(cabinProfile, 1.68, 0.08, 0.05, 3), whiteMat));
    bodyGroup.add(cabin);

    // Windshield, rear glass & side windows with B-pillar
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 0.06), darkGlass);
    wind.position.set(0, 1.25, -0.9);
    wind.rotation.x = 0.68;
    bodyGroup.add(wind);
    addWipers(bodyGroup, 1.06, -1.1, 1.32, 0.68, rubberMat);

    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.58, 0.06), darkGlass);
    rearWin.position.set(0, 1.25, 1.15);
    rearWin.rotation.x = -0.78;
    bodyGroup.add(rearWin);

    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 1.66), darkGlass);
      sw.position.set(s * 0.85, 1.24, 0.14);
      bodyGroup.add(sw);
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.09), rubberMat);
      bPillar.position.set(s * 0.855, 1.24, 0.04);
      bodyGroup.add(bPillar);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), rubberMat);
      handle.position.set(s * 1.0, 0.86, 0.08);
      bodyGroup.add(handle);
      addFlareArch(bodyGroup, s * 0.94, 0.4, -1.42, 0.42, 0.065, 0.18, paintMat);
      addFlareArch(bodyGroup, s * 0.94, 0.4, 1.4, 0.42, 0.065, 0.18, paintMat);
    }

    // Interceptor grille & front lower splitter
    addGrilleBars(bodyGroup, 1.14, 0.24, 0.72, -2.29, 3, rubberMat, darkSteel, meshMat);
    const chin = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.08, 0.24), rubberMat));
    chin.position.set(0, 0.34, -2.18);
    bodyGroup.add(chin);

    // Wrap-around tactical steel push bar
    const pushBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 0.26), rubberMat));
    pushBase.position.set(0, 0.48, -2.38);
    bodyGroup.add(pushBase);
    for (const sx of [-0.46, 0.46]) {
      const upright = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.16), rubberMat));
      upright.position.set(sx, 0.74, -2.42);
      bodyGroup.add(upright);
    }
    for (const py of [0.68, 0.96]) {
      const cross = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.08), darkSteel));
      cross.position.set(0, py, -2.45);
      bodyGroup.add(cross);
    }

    // A-pillar patrol spotlights
    for (const s of [-0.88, 0.88]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), darkSteel);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(s * 0.98, 1.14, -0.82);
      bodyGroup.add(arm);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.12, 12), rubberMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(s * 1.12, 1.14, -0.82);
      bodyGroup.add(lamp);
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.065, 12),
        mat('#fef9c3', 0.1, 0.1, { emissive: new THREE.Color('#fef08a'), emissiveIntensity: 1.0 }),
      );
      lens.position.set(s * 1.12, 1.14, -0.885);
      lens.rotation.y = Math.PI;
      bodyGroup.add(lens);
      rig.headlightMeshes.push(lens);
    }

    // Low-profile LED emergency lightbar + rear radio antenna
    addProEmergencyLightbar(rig, bodyGroup, 1.56, -0.02, 1.48);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.72, 6), darkSteel);
    antenna.position.set(-0.36, 1.38, 1.82);
    bodyGroup.add(antenna);

    // Rear lip spoiler & quad exhaust tips
    const lip = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.07, 0.22), rubberMat));
    lip.position.set(0, 1.08, 2.1);
    bodyGroup.add(lip);
    for (const ex of [-0.62, 0.62]) {
      addExhaustTip(bodyGroup, ex, 0.42, 2.2, 0.058, 0.2, chromeMat);
    }

    addWingMirror(bodyGroup, 0.96, 1.02, -0.78, rubberMat, darkSteel, 0.95);

    // Black tactical steelie interceptor rims with chrome center caps
    addProWheelPair(rig, root, {
      xOffset: 0.94,
      yCenter: 0.4,
      zPos: -1.42,
      radius: 0.4,
      width: 0.28,
      steerable: true,
      spokeCount: 6,
      spokeStyle: 'twin_spoke',
      rimColor: '#1e293b',
      caliperColor: '#ef4444',
      centerLockColor: '#e2e8f0',
    });
    addProWheelPair(rig, root, {
      xOffset: 0.94,
      yCenter: 0.4,
      zPos: 1.4,
      radius: 0.4,
      width: 0.28,
      steerable: false,
      spokeCount: 6,
      spokeStyle: 'twin_spoke',
      rimColor: '#1e293b',
      caliperColor: '#ef4444',
      centerLockColor: '#e2e8f0',
    });

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.72,
      frontY: 0.74,
      frontZ: -2.27,
      frontW: 0.34,
      frontH: 0.11,
      rearX: 0.68,
      rearY: 0.86,
      rearZ: 2.24,
      rearW: 0.36,
      rearH: 0.12,
      fullRearBar: true,
    });
    addBadgePlate(bodyGroup, 'POLICE', 0.48, 0.13, new THREE.Vector3(0, 0.48, -2.51), Math.PI, '#f8fafc', '#0f172a', '#1e3a8a');
    addBadgePlate(bodyGroup, 'POLICE', 0.48, 0.13, new THREE.Vector3(0, 0.62, 2.26), 0, '#f8fafc', '#0f172a', '#1e3a8a');
    addDecalPlate(rig, bodyGroup, 1.5, 0.4, new THREE.Vector3(1.01, 0.72, -0.02), Math.PI / 2);
  },
};

export default objectPlugin;
