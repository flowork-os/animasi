import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat } from '../../../objects/shared.ts';
import { getHoneycombTexture } from '../../../engine/realisticCarParts.ts';
import { buildRaptorBodyAndBed } from './bodyAndBed.ts';
import { buildRaptorGrilleAndLights } from './grilleAndLights.ts';

const objectPlugin: ObjectPlugin = {
  order: 3,
  id: 'pickup_raptor',
  name: 'F-150 Raptor R',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#dc2626',
  defaultScale: 1,
  halfExtents: { x: 1.14, y: 1.02, z: 2.76 },
  mass: 2700,
  maxSpeed: 36,
  soundClass: 'sedan',
  tags: ['pickup', 'ford', 'raptor', 'f150', 'baja', 'offroad', 'truk', 'utama', 'realistis'],
  description:
    'Pickup off-road widebody Baja dengan grille sarang lebah + 3 lampu amber ikonik, C-clamp LED, ban knobby 37-inci beadlock, bak terbuka & rak chase.',
  build3D({ rig, root, bodyGroup, paintMat, glassMat }) {
    const raptorBlack = mat('#141920', 0.72, 0.22);
    const honeycombMat = mat('#181d24', 0.65, 0.35, { map: getHoneycombTexture() });
    const skidSteel = mat('#94a3b8', 0.36, 0.84);
    const bedLinerMat = mat('#111418', 0.94, 0.04);
    const chromeMat = mat('#cbd5e1', 0.22, 0.9);
    const shockBlue = mat('#0ea5e9', 0.28, 0.72);
    const cClampLed = mat('#f8fafc', 0.14, 0.08, {
      emissive: new THREE.Color('#fffbe6'),
      emissiveIntensity: 0.75,
    });
    const amberLed = mat('#f97316', 0.18, 0.08, {
      emissive: new THREE.Color('#fb923c'),
      emissiveIntensity: 1.25,
    });
    const tailLed = mat('#dc2626', 0.18, 0.08, {
      emissive: new THREE.Color('#ff1e1e'),
      emissiveIntensity: 0.72,
    });
    const revMat = mat('#f1f5f9', 0.2, 0.06, {
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0,
    });

    buildRaptorBodyAndBed(rig, bodyGroup, {
      paintMat,
      glassMat,
      raptorBlack,
      bedLinerMat,
      shockBlue,
      amberLed,
    });
    buildRaptorGrilleAndLights(rig, root, bodyGroup, {
      raptorBlack,
      honeycombMat,
      skidSteel,
      chromeMat,
      cClampLed,
      amberLed,
      tailLed,
      revMat,
    });
  },
};

export default objectPlugin;
