import * as THREE from 'three';
import type { VClipShoeMount } from '../sneakers/index.ts';

/**
 * Sandal Pantai — flat cork/rubber footbed with twin crisscross leather straps.
 */
export function createSandalPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const strapMat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.04 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#b7916a', roughness: 0.9, metalness: 0.02 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.02, 0.215), soleMat);
    sole.position.set(0, -0.01, 0.048);
    const strapA = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.018, 0.036), strapMat);
    strapA.position.set(0, 0.016, 0.088);
    const strapB = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.018, 0.034), strapMat);
    strapB.position.set(0, 0.024, 0.028);
    strapB.rotation.y = 0.24;
    const strapC = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.016, 0.026), strapMat);
    strapC.position.set(0, 0.022, -0.02);
    group.add(sole, strapA, strapB, strapC);
    return {
      group,
      setColor: (hex) => strapMat.color.set(hex),
      dispose: () => {
        sole.geometry.dispose(); strapA.geometry.dispose(); strapB.geometry.dispose(); strapC.geometry.dispose();
        strapMat.dispose(); soleMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
