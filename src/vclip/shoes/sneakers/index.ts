import * as THREE from 'three';

export interface VClipShoeMount {
  group: THREE.Group;
  setColor: (hex: string) => void;
  dispose: () => void;
}

export function createSneakerPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const upperMat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.88, metalness: 0.0 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.032, 0.22), soleMat);
    sole.position.set(0, -0.015, 0.05);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.056, 0.19), upperMat);
    upper.position.set(0, 0.025, 0.04);
    upper.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.015, 0.09), soleMat);
    stripe.position.set(0, 0.028, 0.035);
    group.add(sole, upper, stripe);
    return {
      group,
      setColor: (hex) => upperMat.color.set(hex),
      dispose: () => {
        sole.geometry.dispose(); upper.geometry.dispose(); stripe.geometry.dispose();
        upperMat.dispose(); soleMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
