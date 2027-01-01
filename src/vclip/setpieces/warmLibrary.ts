import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Perpustakaan Hangat — cozy wooden bookshelves framing a TRUE open center window
 * with thin transparent glass so the live sky wallpaper shines straight inside.
 */
export function buildWarmLibrarySetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#3b261b', roughness: 0.85 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#4a2f1d', roughness: 0.78 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: '#2b1a10', roughness: 0.82 });
  const bookCols = ['#9f1239', '#1d4ed8', '#15803d', '#b45309', '#6d28d9'];
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 2.0 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#dbeafe', roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  group.add(floor);

  // Back wall split into 4 strips around center window opening (x=-1.1..1.1, y=0.5..3.9)
  const wBot = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 0.3), wallMat); wBot.position.set(0, 0.25, -3.6);
  const wTop = new THREE.Mesh(new THREE.BoxGeometry(16, 2.3, 0.3), wallMat); wTop.position.set(0, 5.05, -3.6);
  const wL = new THREE.Mesh(new THREE.BoxGeometry(6.9, 3.4, 0.3), wallMat); wL.position.set(-4.55, 2.2, -3.6);
  const wR = new THREE.Mesh(new THREE.BoxGeometry(6.9, 3.4, 0.3), wallMat); wR.position.set(4.55, 2.2, -3.6);
  group.add(wBot, wTop, wL, wR);

  for (const sx of [-4.2, -2.0, 2.0, 4.2]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 4.4, 0.65), shelfMat);
    shelf.position.set(sx, 2.2, -3.15);
    group.add(shelf);
    for (let row = 0; row < 4; row++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.34, 0.42),
        new THREE.MeshStandardMaterial({ color: bookCols[(row + Math.abs(Math.round(sx))) % bookCols.length], roughness: 0.7 }),
      );
      strip.position.set(sx, 0.9 + row * 0.95, -2.96);
      group.add(strip);
    }
  }

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.4), glassMat); glass.position.set(0, 2.2, -3.55);
  const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.4, 0.08), shelfMat); mullV.position.set(0, 2.2, -3.52);
  const mullH = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.08), shelfMat); mullH.position.set(0, 2.2, -3.52);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 10), lampMat); lampShade.position.set(-0.6, 1.4, -1.35);
  const key = new THREE.PointLight('#fbbf24', 22, 16); key.position.set(0, 2.6, -1.2);
  const fill = new THREE.PointLight('#f97316', 10, 12); fill.position.set(-2.5, 1.8, -1.5);
  group.add(glass, mullV, mullH, lampShade, key, fill);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      key.intensity = 20 + Math.sin(timeSec * 1.8) * 1.2 + beatPulse01 * 4;
    },
    dispose: () => disposeObject3D(group),
  };
}
