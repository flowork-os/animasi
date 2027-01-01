import * as THREE from 'three';
import type { VClipShoeMount } from '../sneakers/index.ts';

/**
 * Sneaker High-Top — retro canvas basketball high-top with white foxing sole & ankle collar.
 */
export function createHightopPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const upperMat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.85, metalness: 0.02 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.03, 0.228), whiteMat);
    sole.position.set(0, -0.014, 0.05);
    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.058, 0.19), upperMat);
    vamp.position.set(0, 0.024, 0.042);
    vamp.castShadow = true;
    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.036, 0.062), whiteMat);
    toeCap.position.set(0, 0.014, 0.13);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.05, 0.115, 10), upperMat);
    collar.position.set(0, 0.088, -0.006);
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.055, 0.022, 10), whiteMat);
    trim.position.set(0, 0.14, -0.006);
    group.add(sole, vamp, toeCap, collar, trim);
    return {
      group,
      setColor: (hex) => upperMat.color.set(hex),
      dispose: () => {
        sole.geometry.dispose(); vamp.geometry.dispose(); toeCap.geometry.dispose(); collar.geometry.dispose(); trim.geometry.dispose();
        upperMat.dispose(); whiteMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
