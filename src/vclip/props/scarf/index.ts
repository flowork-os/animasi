import * as THREE from 'three';
import type { VClipPropMount } from '../umbrella/index.ts';

export function createScarfProp(color: string): VClipPropMount {
  const group = new THREE.Group();
  const knitMat = new THREE.MeshStandardMaterial({ color, roughness: 0.94, metalness: 0.0 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.032, 8, 16), knitMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.set(0, 0.015, 0);
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.24, 0.025), knitMat);
  tail1.position.set(-0.048, -0.095, 0.115);
  tail1.rotation.z = -0.14;
  tail1.rotation.x = -0.08;
  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.18, 0.022), knitMat);
  tail2.position.set(0.035, -0.07, 0.122);
  tail2.rotation.z = 0.22;
  group.add(ring, tail1, tail2);
  return {
    group,
    setColor: (hex) => knitMat.color.set(hex),
    dispose: () => {
      ring.geometry.dispose(); tail1.geometry.dispose(); tail2.geometry.dispose();
      knitMat.dispose();
    },
  };
}
