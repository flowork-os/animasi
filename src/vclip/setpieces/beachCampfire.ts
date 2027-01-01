import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Pantai Api Unggun Senja — warm beach sand, gentle glowing ocean horizon,
 * driftwood log ring, and flickering sunset campfire.
 */
export function buildBeachCampfireSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const skyMat = new THREE.MeshBasicMaterial({ color: '#5c2d4a', side: THREE.BackSide, fog: false });
  const sandMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.94 });
  const seaMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.2, metalness: 0.35 });
  const logMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.9 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.92 });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(56, 18, 12), skyMat);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(70, 38), sandMat);
  sand.rotation.x = -Math.PI * 0.5; sand.position.z = 8;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), seaMat);
  sea.rotation.x = -Math.PI * 0.5; sea.position.set(0, -0.02, -26);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), new THREE.MeshBasicMaterial({ color: '#fdba74' }));
  sun.position.set(0, 3.6, -42);

  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 8), logMat);
    log.rotation.z = Math.PI * 0.5;
    log.rotation.y = (i * Math.PI) / 4;
    log.position.set(0, 0.08, -1.65);
    group.add(log);
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 9), flameMat);
  flame.position.set(0, 0.48, -1.65);
  const fireLight = new THREE.PointLight('#fb923c', 22, 16);
  fireLight.position.set(0, 0.9, -1.6);
  group.add(sky, sand, sea, sun, flame, fireLight);

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'sad_rain_blue' ? '#182436' : '#5c2d4a');
      const flick = 0.88 + Math.sin(timeSec * 12.5) * 0.14 + Math.cos(timeSec * 7.2) * 0.08;
      flame.scale.set(1, flick + beatPulse01 * 0.25, 1);
      fireLight.intensity = (18 + beatPulse01 * 8) * flick;
    },
    dispose: () => disposeObject3D(group),
  };
}
