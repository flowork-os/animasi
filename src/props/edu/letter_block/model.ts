import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, getLetterBlockTex } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 31,
  id: 'letter_block',
  name: 'Balok Huruf ABC',
  category: 'dekorasi',
  interaction: 'destructible',
  defaultColor: '#ef4444',
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 1.05, z: 1.05 },
  mass: 55,
  maxSpeed: 0,
  tags: ['huruf', 'abc', 'abjad', 'edukasi', 'anak'],
  description: 'Balok kayu huruf A–Z berbingkai 3D halus yang menyebut suara huruf bahasa Inggris saat ditabrak.',
  build3D({ obj, bodyGroup }) {
    const ch = (obj.decalText || obj.name || 'A').toUpperCase().match(/[A-Z]/)?.[0] ?? 'A';
    const baseHex = obj.color || '#ef4444';
    const tex = getLetterBlockTex(ch, baseHex);
    const blockMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.05,
    });
    const frameMat = mat('#fef3c7', 0.52, 0.04);

    // Core printed letter cube slightly inset so outer timber edges give crisp 3D depth
    const core = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.96, 1.96), blockMat), true, true);
    core.position.y = 1.05;
    bodyGroup.add(core);

    // Rounded wooden corner bumpers & perimeter trim rails
    for (const sx of [-0.98, 0.98]) {
      for (const sz of [-0.98, 0.98]) {
        const edge = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.96, 0.14), frameMat));
        edge.position.set(sx, 1.05, sz);
        bodyGroup.add(edge);
        for (const sy of [0.07, 2.03]) {
          const corner = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), frameMat);
          corner.position.set(sx, sy, sz);
          bodyGroup.add(corner);
        }
      }
    }
    for (const sy of [0.07, 2.03]) {
      for (const s of [-0.98, 0.98]) {
        const barX = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 0.14), frameMat);
        barX.position.set(0, sy, s);
        bodyGroup.add(barX);
        const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.96), frameMat);
        barZ.position.set(s, sy, 0);
        bodyGroup.add(barZ);
      }
    }
  },
};

export default objectPlugin;
