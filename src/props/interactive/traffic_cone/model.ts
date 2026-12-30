import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 27,
  id: 'traffic_cone',
  name: 'Cone Lalu Lintas',
  category: 'dekorasi',
  interaction: 'destructible',
  defaultColor: '#f97316',
  defaultScale: 1,
  halfExtents: { x: 0.35, y: 0.45, z: 0.35 },
  mass: 5,
  maxSpeed: 0,
  tags: ['cone', 'hancur', 'rintangan'],
  description: 'Kerucut lalu lintas PVC dengan alas karet oktagonal berat dan dua pita reflektif.',
  build3D({ bodyGroup, paintMat }) {
    const rubberMat = mat('#181c22', 0.92, 0.04);
    const refMat = mat('#f8fafc', 0.18, 0.25, {
      emissive: new THREE.Color('#e2e8f0'),
      emissiveIntensity: 0.22,
    });
    paintMat.roughness = 0.28;
    paintMat.metalness = 0.04;
    paintMat.needsUpdate = true;

    // Heavy beveled octagonal rubber base
    const baseMain = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.065, 0.64), rubberMat), true, true);
    baseMain.position.y = 0.0325;
    bodyGroup.add(baseMain);
    const baseStep = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.055, 8), rubberMat), true, true);
    baseStep.position.y = 0.088;
    baseStep.rotation.y = Math.PI / 8;
    bodyGroup.add(baseStep);

    // Molded square corner cleat pads
    for (const sx of [-0.26, 0.26]) {
      for (const sz of [-0.26, 0.26]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.11), mat('#0f172a', 0.95, 0.0));
        foot.position.set(sx, 0.072, sz);
        bodyGroup.add(foot);
      }
    }

    // Tapered high-visibility safety-orange PVC cone body
    const cone = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.245, 0.78, 20), paintMat), true, true);
    cone.position.y = 0.505;
    bodyGroup.add(cone);

    // Rounded molded top lip rim & dark hollow interior dot
    const topLip = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 18), paintMat);
    topLip.rotation.x = Math.PI / 2;
    topLip.position.y = 0.892;
    bodyGroup.add(topLip);
    const innerHole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14), rubberMat);
    innerHole.position.y = 0.888;
    bodyGroup.add(innerHole);

    // Dual retro-reflective white collar bands (upper & lower)
    const bandLow = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.18, 0.11, 20), refMat);
    bandLow.position.y = 0.43;
    bodyGroup.add(bandLow);
    const bandHigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.128, 0.1, 20), refMat);
    bandHigh.position.y = 0.65;
    bodyGroup.add(bandHigh);
  },
};

export default objectPlugin;
