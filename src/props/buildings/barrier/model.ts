import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildCenteredExtrude, getConcreteTexture, getHazardChevronTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 28,
  id: 'barrier',
  name: 'Barrier Beton',
  category: 'dekorasi',
  interaction: 'static',
  defaultColor: '#cbd5e1',
  defaultScale: 1,
  halfExtents: { x: 1.6, y: 0.58, z: 0.45 },
  mass: 1200,
  maxSpeed: 0,
  tags: ['barrier', 'pembatas', 'solid'],
  description: 'Barrier beton New Jersey K-rail dengan strip bahaya diagonal, lubang forklift, dan lampu peringatan berkedip.',
  build3D({ bodyGroup, paintMat, darkSteel }) {
    paintMat.map = getConcreteTexture('#e2e8f0', 2, 1);
    paintMat.roughness = 0.9;
    paintMat.metalness = 0.03;
    paintMat.needsUpdate = true;

    const hazardMat = mat('#ffffff', 0.48, 0.08, {
      map: getHazardChevronTexture('#f59e0b', '#111827', 3),
    });

    // Authentic New Jersey K-rail stepped profile extruded along X (length 3.16m)
    const profile: Array<[number, number]> = [
      [-0.44, 0.0],
      [0.44, 0.0],
      [0.44, 0.14],
      [0.24, 0.36],
      [0.16, 1.06],
      [-0.16, 1.06],
      [-0.24, 0.36],
      [-0.44, 0.14],
    ];
    const barGeo = buildCenteredExtrude(profile, 3.12, 0.025, 0.02, 1);
    barGeo.rotateY(Math.PI / 2); // Extrusion length runs along X (-1.56..+1.56)
    const bar = shadow(new THREE.Mesh(barGeo, paintMat), true, true);
    bodyGroup.add(bar);

    // Forklift drainage slots recessed into the bottom face
    const slotMat = mat('#334155', 0.95, 0.0);
    for (const sx of [-0.72, 0.72]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.91), slotMat);
      slot.position.set(sx, 0.05, 0);
      bodyGroup.add(slot);
    }

    // Center high-visibility yellow/black diagonal hazard panel on both faces
    for (const sz of [-0.185, 0.185]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.24, 0.045), hazardMat);
      strip.position.set(0, 0.78, sz);
      bodyGroup.add(strip);
    }

    // Steel end-interlock connector loops
    for (const sx of [-1.6, 1.6]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 12), darkSteel);
      loop.rotation.x = Math.PI / 2;
      loop.position.set(sx, 0.56, 0);
      bodyGroup.add(loop);
    }

    // Dual amber solar-top warning beacons (pulsed in SimulatorViewport via environmentMotion)
    const beaconSpecs: Array<[string, number]> = [
      ['barrier_beacon_l', -1.2],
      ['barrier_beacon_r', 1.2],
    ];
    for (const [name, bx] of beaconSpecs) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.1, 8), darkSteel);
      stalk.position.set(bx, 1.12, 0);
      bodyGroup.add(stalk);

      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.14, 12),
        mat('#fde68a', 0.18, 0.08, {
          emissive: new THREE.Color('#f59e0b'),
          emissiveIntensity: 1.4,
        }),
      );
      lens.name = name;
      lens.position.set(bx, 1.22, 0);
      bodyGroup.add(lens);
    }
  },
};

export default objectPlugin;
