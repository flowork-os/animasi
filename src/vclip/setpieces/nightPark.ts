import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Taman Kota Malam — calm park footpath bordered by low foliage hedges,
 * wooden park bench, and warm vintage globe lamps under a quiet night sky.
 */
export function buildNightParkSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const pathMat = new THREE.MeshStandardMaterial({ color: '#3b3d44', roughness: 0.9, metalness: 0.04 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: '#1b3124', roughness: 0.96, metalness: 0.02 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#14261c', roughness: 0.95, metalness: 0.02 });
  const benchMat = new THREE.MeshStandardMaterial({ color: '#5c4028', roughness: 0.85, metalness: 0.04 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#181c22', roughness: 0.45, metalness: 0.72 });
  const globeMat = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#f5b961', emissiveIntensity: 2.8 });
  const skyMat = new THREE.MeshBasicMaterial({ color: '#0d1526', side: THREE.BackSide, fog: false });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(56, 18, 12), skyMat);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), lawnMat);
  lawn.rotation.x = -Math.PI * 0.5;
  const path = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.06, 26), pathMat);
  path.position.set(0, 0.02, 0);
  path.receiveShadow = true;
  group.add(sky, lawn, path);

  // Hedges + park bench
  for (const hx of [-4.2, 4.2]) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 18), hedgeMat);
    hedge.position.set(hx, 0.52, -1);
    group.add(hedge);
  }
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.52), benchMat);
  benchSeat.position.set(-1.9, 0.5, -1.6);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.08), benchMat);
  benchBack.position.set(-1.9, 0.82, -1.84);
  group.add(benchSeat, benchBack);

  // Pair of warm vintage globe lamp posts
  const lights: THREE.PointLight[] = [];
  for (const [lx, lz] of [[2.8, -2.2], [-2.8, 3.2]] as const) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.1, 10), ironMat);
    post.position.set(lx, 1.55, lz);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), globeMat);
    globe.position.set(lx, 3.22, lz);
    const pt = new THREE.PointLight('#ffcc78', 18, 15);
    pt.position.set(lx, 3.1, lz);
    lights.push(pt);
    group.add(post, globe, pt);
  }

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'warm_sunset' ? '#3d2842' : grade === 'clean_daylight' ? '#4a7599' : '#0d1526');
      globeMat.emissiveIntensity = 2.4 + Math.sin(timeSec * 1.8) * 0.22 + beatPulse01 * 0.55;
      lights.forEach((l) => { l.intensity = 16 + beatPulse01 * 4.5; });
    },
    dispose: () => disposeObject3D(group),
  };
}
