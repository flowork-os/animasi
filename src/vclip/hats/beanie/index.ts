import * as THREE from 'three';
import type { VClipHatMount } from '../cap/index.ts';

export function createBeanieHat(color: string): VClipHatMount {
  const group = new THREE.Group();
  const knitMat = new THREE.MeshStandardMaterial({ color, roughness: 0.94, metalness: 0.0 });
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 10, 18), knitMat);
  cuff.rotation.x = Math.PI * 0.5;
  cuff.position.set(0, -0.012, -0.008);
  cuff.castShadow = true;

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), knitMat);
  dome.scale.set(0.99, 1.15, 1.04);
  dome.position.set(0, -0.01, -0.016);
  dome.castShadow = true;

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), knitMat);
  pom.position.set(0, 0.145, -0.035);

  group.add(cuff, dome, pom);
  return {
    group,
    setColor: (hex) => knitMat.color.set(hex),
    dispose: () => {
      cuff.geometry.dispose(); dome.geometry.dispose(); pom.geometry.dispose();
      knitMat.dispose();
    },
  };
}
