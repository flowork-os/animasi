import * as THREE from 'three';
import type { VClipShoeMount } from '../sneakers/index.ts';

export function createLoaferPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const leatherMat = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.18 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.88 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.048, 0.205), leatherMat);
    body.position.set(0, 0.004, 0.045);
    body.castShadow = true;
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.06), leatherMat);
    heel.position.set(0, -0.02, -0.02);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.02), brassMat);
    buckle.position.set(0, 0.032, 0.06);
    group.add(body, heel, buckle);
    return {
      group,
      setColor: (hex) => leatherMat.color.set(hex),
      dispose: () => {
        body.geometry.dispose(); heel.geometry.dispose(); buckle.geometry.dispose();
        leatherMat.dispose(); brassMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
