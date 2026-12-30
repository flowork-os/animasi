import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { addDecalPlate, mat } from '../../../objects/shared.ts';
import { addProWheelPair, getCarbonTexture } from '../../../engine/realisticCarParts.ts';
import { buildSvjBodyAndCanopy } from './bodyAndCanopy.ts';
import { buildSvjAeroAndLights } from './aeroAndLights.ts';

const objectPlugin: ObjectPlugin = {
  order: 1,
  id: 'supercar_svj',
  name: 'Aventador SVJ',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#facc15',
  defaultScale: 1,
  halfExtents: { x: 1.06, y: 0.62, z: 2.48 },
  mass: 1525,
  maxSpeed: 48,
  soundClass: 'sedan',
  tags: ['supercar', 'hypercar', 'lamborghini', 'aventador', 'svj', 'balap', 'utama', 'realistis'],
  description:
    'Hypercar V12 bersiluet baji tajam dengan intake samping bumerang, sayap GT carbon, Y-DRL LED, dan knalpot titanium ganda.',
  build3D({ rig, root, bodyGroup, paintMat, glassMat }) {
    const carbonMat = mat('#1c222b', 0.36, 0.45, { map: getCarbonTexture() });
    const matteBlack = mat('#0e1218', 0.78, 0.15);
    const titanium = mat('#a8a29e', 0.24, 0.92);
    const goldV12 = mat('#d97706', 0.32, 0.85);
    const yDrlMat = mat('#f8fafc', 0.15, 0.08, { emissive: new THREE.Color('#fffbe6'), emissiveIntensity: 0.7 });
    const tailLedMat = mat('#ef4444', 0.18, 0.08, { emissive: new THREE.Color('#ff1e1e'), emissiveIntensity: 0.8 });
    const amberMat = mat('#f59e0b', 0.22, 0.05, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0 });
    const revMat = mat('#e2e8f0', 0.18, 0.08, { emissive: new THREE.Color('#f8fafc'), emissiveIntensity: 0 });

    buildSvjBodyAndCanopy(bodyGroup, paintMat, glassMat, carbonMat, matteBlack, goldV12);
    buildSvjAeroAndLights(rig, bodyGroup, paintMat, carbonMat, matteBlack, titanium, yDrlMat, tailLedMat, amberMat, revMat);

    addProWheelPair(rig, root, {
      xOffset: 0.94, yCenter: 0.34, zPos: -1.36, radius: 0.34, width: 0.28, steerable: true,
      spokeCount: 10, spokeStyle: 'y_spoke', rimColor: '#92794b', caliperColor: '#ef4444', centerLockColor: '#dc2626',
    });
    addProWheelPair(rig, root, {
      xOffset: 0.96, yCenter: 0.37, zPos: 1.36, radius: 0.37, width: 0.36, steerable: false,
      spokeCount: 10, spokeStyle: 'y_spoke', rimColor: '#92794b', caliperColor: '#ef4444', centerLockColor: '#dc2626',
    });

    addDecalPlate(rig, bodyGroup, 1.5, 0.32, new THREE.Vector3(1.07, 0.56, 0.05), Math.PI / 2);
  },
};

export default objectPlugin;
