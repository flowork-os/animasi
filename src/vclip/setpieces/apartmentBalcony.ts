import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Balkon Apartemen — intimate high-rise terrace overlooking stylized glowing skyline blocks,
 * with glass safety rail, warm fairy string lights, and small potted plants.
 */
export function buildApartmentBalconySetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const tileMat = new THREE.MeshStandardMaterial({ color: '#47433f', roughness: 0.78, metalness: 0.08 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#1e242d', roughness: 0.4, metalness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.22, roughness: 0.08, side: THREE.DoubleSide });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#2b2d34', roughness: 0.88, metalness: 0.04 });
  const potMat = new THREE.MeshStandardMaterial({ color: '#7c4d35', roughness: 0.9, metalness: 0.02 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#274c33', roughness: 0.88, metalness: 0.02 });
  const cityMat = new THREE.MeshStandardMaterial({ color: '#131823', roughness: 0.8, metalness: 0.2 });
  const winMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 2.0 });
  const skyMat = new THREE.MeshBasicMaterial({ color: '#161b2e', side: THREE.BackSide, fog: false });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(62, 18, 12), skyMat);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.2, 4.4), tileMat);
  floor.position.set(0, -0.05, 0);
  floor.receiveShadow = true;
  const railGlass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.05, 0.06), glassMat);
  railGlass.position.set(0, 0.56, -2.12);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.06, 0.1), railMat);
  topBar.position.set(0, 1.1, -2.12);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 4.4), wallMat);
  sideWall.position.set(-4.05, 1.65, 0);
  group.add(sky, floor, railGlass, topBar, sideWall);

  // Potted plants on balcony corner
  for (const px of [-3.1, 3.2]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), potMat);
    pot.position.set(px, 0.24, -1.55);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), leafMat);
    bush.position.set(px, 0.62, -1.55);
    group.add(pot, bush);
  }

  // Stylized distant city skyline towers
  for (let i = -5; i <= 5; i++) {
    const h = 6 + ((i * 7 + 13) % 5) * 2.8;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 2.6), cityMat);
    tower.position.set(i * 3.8, h * 0.5 - 6, -19 - (Math.abs(i) % 3) * 3);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, h * 0.65, 0.1), winMat);
    strip.position.set(i * 3.8 + 0.5, h * 0.5 - 5.5, -17.6 - (Math.abs(i) % 3) * 3);
    group.add(tower, strip);
  }
  const warmGlow = new THREE.PointLight('#fbbf24', 14, 12);
  warmGlow.position.set(-2.6, 2.1, -0.8);
  group.add(warmGlow);

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'warm_sunset' ? '#4a2c40' : grade === 'clean_daylight' ? '#5c84ad' : '#161b2e');
      winMat.emissiveIntensity = 1.8 + Math.sin(timeSec * 1.4) * 0.25 + beatPulse01 * 0.5;
      warmGlow.intensity = 12 + beatPulse01 * 4;
    },
    dispose: () => disposeObject3D(group),
  };
}
