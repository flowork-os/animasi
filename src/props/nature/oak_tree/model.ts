import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getBarkTexture } from '../../../engine/environmentParts.ts';

function jitterSphere(radius: number, detail: number, seed: number, flattenY = 0.85): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * 2.1 + seed) * 0.08 +
      Math.cos(y * 2.7 + seed * 1.3) * 0.07 +
      Math.sin(z * 1.9 - seed * 0.8) * 0.08;
    const scale = 1 + n;
    pos.setXYZ(i, x * scale, y * scale * flattenY, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

const objectPlugin: ObjectPlugin = {
  order: 19,
  id: 'oak_tree',
  name: 'Pohon Rindang',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#3d7a37',
  defaultScale: 1,
  halfExtents: { x: 1.8, y: 3.2, z: 1.8 },
  mass: 1000,
  maxSpeed: 0,
  tags: ['pohon', 'alam', 'daun'],
  description: 'Pohon rindang berakar kokoh dengan kanopi berlapis yang bergoyang tertiup angin.',
  build3D({ obj, rig, bodyGroup }) {
    const baseLeafColor = new THREE.Color(obj.color || '#3d7a37');
    const leafMat = mat(obj.color || '#3d7a37', 0.88, 0.0);
    const leafDarkMat = mat(baseLeafColor.clone().multiplyScalar(0.76).getStyle(), 0.92, 0.0);
    const leafLightMat = mat(baseLeafColor.clone().lerp(new THREE.Color('#a3e635'), 0.2).getStyle(), 0.84, 0.0);
    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(leafMat);

    const barkMat = mat('#7a5436', 0.95, 0.0, { map: getBarkTexture() });

    // Sculpted flared root buttresses grounded firmly into soil
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      const root = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 7), barkMat));
      root.position.set(Math.cos(a) * 0.42, 0.28, Math.sin(a) * 0.42);
      root.rotation.set(Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65);
      bodyGroup.add(root);
    }

    // Subtle earthy moss/soil mound & base stones
    const mossMat = mat('#4d6b38', 0.95, 0.0);
    const stoneMat = mat('#64748b', 0.94, 0.04);
    const mound = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 0.14, 12), mossMat), false, true);
    mound.position.y = 0.06;
    bodyGroup.add(mound);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.5;
      const pebble = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (i % 2) * 0.05, 0), stoneMat), false, true);
      pebble.position.set(Math.cos(a) * 0.82, 0.08, Math.sin(a) * 0.82);
      pebble.scale.set(1.2, 0.6, 1.0);
      bodyGroup.add(pebble);
    }

    // Slightly curved main trunk (2 tapered segments)
    const trunkLow = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.65, 12), barkMat));
    trunkLow.position.set(0, 0.82, 0);
    bodyGroup.add(trunkLow);

    const trunkHigh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.36, 1.35, 12), barkMat));
    trunkHigh.position.set(0.05, 2.22, -0.03);
    trunkHigh.rotation.z = -0.08;
    bodyGroup.add(trunkHigh);

    // Primary spreading limbs reaching into the crown clusters
    const limbSpecs: Array<[number, number, number, number, number, number, number]> = [
      [0.45, 2.65, 0.25, 0.35, 0, -0.68, 1.45],
      [-0.48, 2.58, -0.22, -0.32, 0, 0.66, 1.4],
      [-0.1, 2.75, 0.45, 0.68, 0, 0.14, 1.25],
      [0.12, 2.72, -0.45, -0.66, 0, -0.15, 1.22],
    ];
    for (const [lx, ly, lz, rx, ry, rz, len] of limbSpecs) {
      const b = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, len, 8), barkMat));
      b.position.set(lx, ly, lz);
      b.rotation.set(rx, ry, rz);
      bodyGroup.add(b);
    }

    // Articulated canopy group that sways organically in wind
    const canopy = new THREE.Group();
    canopy.name = 'tree_canopy';
    canopy.position.set(0.04, 2.75, 0);
    bodyGroup.add(canopy);

    const puffs: Array<[number, number, number, number, number, THREE.Material, number]> = [
      // Core crown & shaded lower foliage skirts
      [0.0, 1.15, 0.0, 1.48, 0.78, leafMat, 1.1],
      [0.88, 0.55, 0.56, 1.05, 0.76, leafDarkMat, 2.3],
      [-0.86, 0.62, -0.44, 1.02, 0.76, leafDarkMat, 3.7],
      [-0.7, 0.48, 0.68, 0.92, 0.74, leafDarkMat, 4.9],
      [0.65, 0.52, -0.68, 0.95, 0.72, leafDarkMat, 5.4],
      // Sunlit mid & upper leafy clusters
      [0.42, 1.65, 0.34, 0.92, 0.78, leafLightMat, 6.2],
      [-0.44, 1.58, -0.26, 0.88, 0.76, leafLightMat, 7.1],
      [0.08, 1.98, -0.1, 0.84, 0.74, leafLightMat, 8.3],
      [1.08, 1.05, -0.12, 0.78, 0.78, leafMat, 9.0],
      [-1.06, 1.08, 0.16, 0.76, 0.78, leafMat, 10.2],
    ];
    for (const [px, py, pz, rad, flat, m, seed] of puffs) {
      const mesh = shadow(new THREE.Mesh(jitterSphere(rad, 1, seed, flat), m));
      mesh.position.set(px, py, pz);
      canopy.add(mesh);
    }
  },
};

export default objectPlugin;
