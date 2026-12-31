import * as THREE from 'three';
import type { VClipShoeMount } from '../sneakers/index.ts';

export function createBootPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const leatherMat = new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.14 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#111317', roughness: 0.9, metalness: 0.04 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.032, 0.225), soleMat);
    sole.position.set(0, -0.015, 0.05);
    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.062, 0.195), leatherMat);
    vamp.position.set(0, 0.025, 0.04);
    vamp.castShadow = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.12, 10), leatherMat);
    shaft.position.set(0, 0.09, -0.005);
    shaft.castShadow = true;
    group.add(sole, vamp, shaft);
    return {
      group,
      setColor: (hex) => leatherMat.color.set(hex),
      dispose: () => {
        sole.geometry.dispose(); vamp.geometry.dispose(); shaft.geometry.dispose();
        leatherMat.dispose(); soleMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
