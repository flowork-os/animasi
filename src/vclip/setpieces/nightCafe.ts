import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Kafe Malam — cozy brick-walled interior with a REAL hollowed street window opening
 * and thin transparent glass so the live sky wallpaper shines straight through.
 */
export function buildNightCafeSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ color: '#3b281e', roughness: 0.78, metalness: 0.05 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#5c3329', roughness: 0.9, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6f4e37', roughness: 0.65, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.28, metalness: 0.86 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff2cf', emissive: '#f59e0b', emissiveIntensity: 2.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe', roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.14, 14), floorMat);
  floor.position.set(0.4, 0.01, -0.4);
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(8, 0.16, 14), floorMat);
  ceiling.position.set(0.4, 4.15, -0.4);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 0.22), floorMat);
  sideWall.position.set(0.4, 2.1, -6.9);
  group.add(floor, ceiling, sideWall);

  // Brick back wall with true hollowed 2.8m x 2.0m window opening (centered at z=1.55, y=2.0)
  const bBot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 14), brickMat); bBot.position.set(3.05, 0.5, -0.4);
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.2, 14), brickMat); bTop.position.set(3.05, 3.6, -0.4);
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.0, 7.55), brickMat); bL.position.set(3.05, 2.0, -3.625);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.0, 3.65), brickMat); bR.position.set(3.05, 2.0, 4.775);
  group.add(bBot, bTop, bL, bR);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), glassMat);
  glass.rotation.y = -Math.PI * 0.5;
  glass.position.set(3.02, 2.0, 1.55);
  const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.06, 0.06), woodMat); mullV.position.set(2.96, 2.0, 1.55);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 2.95), woodMat); sill.position.set(2.94, 1.0, 1.55);
  group.add(glass, mullV, sill);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.95, 3.2), woodMat); counter.position.set(2.48, 0.55, -2.55);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 3.32), floorMat); counterTop.position.set(2.48, 1.05, -2.55);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 18), woodMat); tableTop.position.set(1.65, 0.78, -0.15);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.72, 10), brassMat); tableLeg.position.set(1.65, 0.42, -0.15);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.1, 10), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 }));
  cup.position.set(1.58, 0.85, -0.1);
  group.add(counter, counterTop, tableTop, tableLeg, cup);

  for (const lz of [-1.7, 0.45]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6), brassMat); cord.position.set(1.75, 3.4, lz);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 14), brassMat); shade.position.set(1.75, 2.7, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), lampMat); bulb.position.set(1.75, 2.58, lz);
    group.add(cord, shade, bulb);
  }
  const warmLight = new THREE.PointLight('#ffbd70', 18, 14); warmLight.position.set(1.4, 2.5, -0.4);
  group.add(warmLight);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      lampMat.emissiveIntensity = 2.4 + Math.sin(timeSec * 1.9) * 0.2 + beatPulse01 * 0.55;
      warmLight.intensity = 17 + beatPulse01 * 4;
    },
    dispose: () => disposeObject3D(group),
  };
}
