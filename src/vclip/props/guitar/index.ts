import * as THREE from 'three';
import type { VClipPropMount } from '../umbrella/index.ts';

export function createGuitarProp(color: string): VClipPropMount {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1614', roughness: 0.72, metalness: 0.04 });

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.075, 16), woodMat);
  lower.rotation.x = Math.PI * 0.5;
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.074, 16), woodMat);
  upper.rotation.x = Math.PI * 0.5;
  upper.position.y = 0.16;
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 12), darkMat);
  hole.rotation.x = Math.PI * 0.5;
  hole.position.y = 0.095;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.36, 0.025), darkMat);
  neck.position.y = 0.38;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.026), woodMat);
  head.position.y = 0.58;

  group.add(lower, upper, hole, neck, head);
  group.position.set(0.02, 0.18, 0.155);
  group.rotation.z = -0.68;
  return {
    group,
    setColor: (hex) => woodMat.color.set(hex),
    dispose: () => {
      lower.geometry.dispose(); upper.geometry.dispose(); hole.geometry.dispose();
      neck.geometry.dispose(); head.geometry.dispose();
      woodMat.dispose(); darkMat.dispose();
    },
  };
}
