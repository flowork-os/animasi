import * as THREE from 'three';
import type { VClipShoeMount } from '../sneakers/index.ts';

/**
 * Chelsea / Ankle Boots — low-shaft suede ankle boot with dark elastic side gusset.
 */
export function createAnkleBootPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const suedeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.02 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.82, metalness: 0.05 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.026, 0.218), soleMat);
    sole.position.set(0, -0.013, 0.048);
    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.056, 0.192), suedeMat);
    vamp.position.set(0, 0.022, 0.04);
    vamp.castShadow = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.047, 0.088, 10), suedeMat);
    shaft.position.set(0, 0.072, -0.004);
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.058, 0.042), soleMat);
    gusset.position.set(0, 0.074, -0.004);
    group.add(sole, vamp, shaft, gusset);
    return {
      group,
      setColor: (hex) => suedeMat.color.set(hex),
      dispose: () => {
        sole.geometry.dispose(); vamp.geometry.dispose(); shaft.geometry.dispose(); gusset.geometry.dispose();
        suedeMat.dispose(); soleMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
