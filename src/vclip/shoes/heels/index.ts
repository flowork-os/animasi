import * as THREE from 'three';
import type { VClipShoeMount } from '../sneakers/index.ts';

export function createHeelPair(color: string): { left: VClipShoeMount; right: VClipShoeMount } {
  const buildOne = (): VClipShoeMount => {
    const group = new THREE.Group();
    const glossyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0.16 });
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.036, 0.125), glossyMat);
    front.position.set(0, -0.008, 0.082);
    front.rotation.x = 0.14;
    front.castShadow = true;
    const heelPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.009, 0.068, 8), glossyMat);
    heelPin.position.set(0, 0.002, -0.025);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.048, 0.068), glossyMat);
    back.position.set(0, 0.034, -0.012);
    group.add(front, heelPin, back);
    return {
      group,
      setColor: (hex) => glossyMat.color.set(hex),
      dispose: () => {
        front.geometry.dispose(); heelPin.geometry.dispose(); back.geometry.dispose();
        glossyMat.dispose();
      },
    };
  };
  return { left: buildOne(), right: buildOne() };
}
