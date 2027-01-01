import * as THREE from 'three';
import type { VClipShoeMount } from '../sneakers/index.ts';

/**
 * Pantofel Oxford — polished leather dress shoe with subtle stacked heel and sleek welt trim.
 */
export function createOxfordHighPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const leatherMat = new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.18 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#1b1411', roughness: 0.72, metalness: 0.08 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.018, 0.225), soleMat);
    sole.position.set(0, -0.012, 0.052);
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.024, 0.072), soleMat);
    heel.position.set(0, -0.018, -0.025);
    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.2), leatherMat);
    vamp.position.set(0, 0.018, 0.048);
    vamp.castShadow = true;
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), leatherMat);
    toe.scale.set(1.0, 0.56, 1.35);
    toe.position.set(0, 0.012, 0.125);
    group.add(sole, heel, vamp, toe);
    return {
      group,
      setColor: (hex) => leatherMat.color.set(hex),
      dispose: () => {
        sole.geometry.dispose(); heel.geometry.dispose(); vamp.geometry.dispose(); toe.geometry.dispose();
        leatherMat.dispose(); soleMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
