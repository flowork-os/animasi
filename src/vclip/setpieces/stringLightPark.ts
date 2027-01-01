import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Taman Lampu String — cozy evening garden patio draped with warm string bulbs,
 * timber poles, grass border, and stone walkway.
 */
export function buildStringLightParkSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const skyMat = new THREE.MeshBasicMaterial({ color: '#111827', side: THREE.BackSide, fog: false });
  const grassMat = new THREE.MeshStandardMaterial({ color: '#1f3f2b', roughness: 0.92 });
  const pathMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.8 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#3b2618', roughness: 0.78 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(56, 18, 12), skyMat);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), grassMat);
  grass.rotation.x = -Math.PI * 0.5;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 32), pathMat);
  path.rotation.x = -Math.PI * 0.5; path.position.y = 0.02;
  group.add(sky, grass, path);

  const poles: [number, number][] = [[-3.2, -3.5], [3.2, -3.5], [-3.2, 1.5], [3.2, 1.5]];
  for (const [px, pz] of poles) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 8), poleMat);
    post.position.set(px, 1.8, pz);
    group.add(post);
  }
  const bulbs: THREE.Mesh[] = [];
  for (const z of [-3.5, -1.0, 1.5]) {
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const x = -3.2 + u * 6.4;
      const sag = Math.sin(u * Math.PI) * 0.52;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), bulbMat);
      b.position.set(x, 3.4 - sag, z);
      bulbs.push(b);
      group.add(b);
    }
  }
  const warmA = new THREE.PointLight('#fde68a', 20, 16); warmA.position.set(-1.2, 2.8, -1.5);
  const warmB = new THREE.PointLight('#fbbf24', 18, 16); warmB.position.set(1.6, 2.8, -0.5);
  group.add(warmA, warmB);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      warmA.intensity = 18 + Math.sin(timeSec * 1.4) * 2 + beatPulse01 * 5;
      warmB.intensity = 16 + Math.cos(timeSec * 1.1) * 2 + beatPulse01 * 5;
    },
    dispose: () => disposeObject3D(group),
  };
}
