import * as THREE from 'three';
import type { VClipHatMount } from '../cap/index.ts';

export function createBucketHat(color: string): VClipHatMount {
  const group = new THREE.Group();
  const cottonMat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.02 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.132, 0.1, 16), cottonMat);
  top.position.set(0, 0.04, -0.01);
  top.castShadow = true;

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.215, 0.065, 18, 1, true), cottonMat);
  cottonMat.side = THREE.DoubleSide;
  brim.position.set(0, -0.028, -0.01);
  brim.castShadow = true;

  group.add(top, brim);
  return {
    group,
    setColor: (hex) => cottonMat.color.set(hex),
    dispose: () => {
      top.geometry.dispose(); brim.geometry.dispose();
      cottonMat.dispose();
    },
  };
}
