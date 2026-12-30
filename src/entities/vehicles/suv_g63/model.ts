import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat } from '../../../objects/shared.ts';
import { buildG63BodyAndCabin } from './bodyAndCabin.ts';
import { buildG63GrilleAndRear } from './grilleAndRear.ts';

const objectPlugin: ObjectPlugin = {
  order: 2,
  id: 'suv_g63',
  name: 'G-Class 63 AMG',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#1e293b',
  defaultScale: 1,
  halfExtents: { x: 1.09, y: 0.99, z: 2.45 },
  mass: 2560,
  maxSpeed: 34,
  soundClass: 'sedan',
  tags: ['suv', 'mercedes', 'gwagon', 'g63', 'amg', '4x4', 'utama', 'realistis'],
  description:
    'SUV ikonik kotak mewah dengan lampu depan bulat halo, grille Panamericana krom, sein sudut kap mesin, knalpot samping, dan ban serep pintu belakang.',
  build3D({ rig, root, bodyGroup, paintMat, glassMat }) {
    const obsidianTrim = mat('#11161d', 0.55, 0.28);
    const chromeMat = mat('#e2e8f0', 0.16, 0.96);
    const brushSteel = mat('#94a3b8', 0.34, 0.85);
    const haloMat = mat('#f8fafc', 0.12, 0.08, {
      emissive: new THREE.Color('#fffbe6'),
      emissiveIntensity: 0.72,
    });
    const tailMat = mat('#dc2626', 0.2, 0.08, {
      emissive: new THREE.Color('#ff1f1f'),
      emissiveIntensity: 0.65,
    });
    const amberMat = mat('#f59e0b', 0.22, 0.05, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.15,
    });
    const revMat = mat('#f1f5f9', 0.2, 0.06, {
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0,
    });

    buildG63BodyAndCabin(rig, bodyGroup, {
      paintMat,
      glassMat,
      obsidianTrim,
      chromeMat,
      brushSteel,
      amberMat,
    });
    buildG63GrilleAndRear(rig, root, bodyGroup, {
      paintMat,
      obsidianTrim,
      chromeMat,
      brushSteel,
      haloMat,
      tailMat,
      amberMat,
      revMat,
    });
  },
};

export default objectPlugin;
