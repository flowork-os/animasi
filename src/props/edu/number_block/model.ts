import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, getNumberBlockTex } from '../../../objects/shared.ts';
import { normalizeNumberValue } from '../../../sim/edu.ts';

const objectPlugin: ObjectPlugin = {
  order: 36,
  id: 'number_block',
  name: 'Balok Angka 1–20',
  category: 'dekorasi',
  interaction: 'destructible',
  defaultColor: '#3b82f6',
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 1.05, z: 1.05 },
  mass: 52,
  maxSpeed: 0,
  tags: ['angka', 'number', '123', 'edukasi', 'anak', 'hitung'],
  description: 'Balok angka 1–20 berbingkai glossy & sudut membulat yang menyebut angka Bahasa Inggris saat ditabrak.',
  build3D({ obj, bodyGroup }) {
    const n = normalizeNumberValue(obj.decalText ?? obj.name);
    const tex = getNumberBlockTex(n, obj.color || '#3b82f6');
    const numMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.08,
    });
    const trimMat = mat('#f8fafc', 0.28, 0.12);

    const core = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.96, 1.96), numMat), true, true);
    core.position.y = 1.05;
    bodyGroup.add(core);

    // Glossy beveled frame bars & smooth rounded corner caps
    for (const sx of [-0.98, 0.98]) {
      for (const sz of [-0.98, 0.98]) {
        const post = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.96, 0.14), trimMat));
        post.position.set(sx, 1.05, sz);
        bodyGroup.add(post);
        for (const sy of [0.07, 2.03]) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), trimMat);
          cap.position.set(sx, sy, sz);
          bodyGroup.add(cap);
        }
      }
    }
    for (const sy of [0.07, 2.03]) {
      for (const s of [-0.98, 0.98]) {
        const barX = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 0.14), trimMat);
        barX.position.set(0, sy, s);
        bodyGroup.add(barX);
        const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.96), trimMat);
        barZ.position.set(s, sy, 0);
        bodyGroup.add(barZ);
      }
    }
  },
};

export default objectPlugin;
