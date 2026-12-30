import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 63,
  id: 'perimeter_tree',
  name: 'Pohon Perimeter',
  category: 'alam',
  interaction: 'destructible',
  defaultColor: '#2e6333',
  defaultScale: 1,
  halfExtents: { x: 2.4, y: 3.6, z: 2.4 },
  mass: 600,
  maxSpeed: 0,
  tags: ['pohon', 'perimeter', 'alam', 'hutan', 'batas'],
  description: 'Pohon pinus batas perimeter arena yang dapat tumbang dan tumbuh kembali secara otomatis.',
  build3D({ bodyGroup, paintMat }) {
    const trunk = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.48, 3.0, 6),
        mat('#5c3c22', 0.95, 0.02),
      ),
    );
    trunk.position.set(0, 1.5, 0);
    bodyGroup.add(trunk);

    const crown = shadow(
      new THREE.Mesh(new THREE.ConeGeometry(2.5, 5.4, 7), paintMat),
    );
    crown.position.set(0, 4.4, 0);
    bodyGroup.add(crown);
  },
};

export default objectPlugin;
