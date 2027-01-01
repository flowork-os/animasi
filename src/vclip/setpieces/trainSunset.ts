import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Gerbong Kereta Senja — wood-paneled commuter train carriage with REAL see-through
 * panoramic windows so the live sky wallpaper & passing utility poles shine through.
 */
export function buildTrainSunsetSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#4d3224', roughness: 0.72, metalness: 0.08 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.85, metalness: 0.05 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#6b2737', roughness: 0.86, metalness: 0.04 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.88 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#ffe8b6', emissive: '#f59e0b', emissiveIntensity: 2.4 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe', roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 18), floorMat); floor.position.set(0.2, 0.01, 0);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 18), woodMat); ceiling.position.set(0.2, 3.35, 0);
  const wallLower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 18), woodMat); wallLower.position.set(2.52, 0.56, 0);
  const wallHeader = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 18), woodMat); wallHeader.position.set(2.52, 2.95, 0);
  group.add(floor, ceiling, wallLower, wallHeader);

  // Thin clear panoramic window strip + mullions along +X (NO opaque sunset panel!)
  const panGlass = new THREE.Mesh(new THREE.PlaneGeometry(18, 1.5), glassMat);
  panGlass.rotation.y = -Math.PI * 0.5;
  panGlass.position.set(2.52, 1.82, 0);
  group.add(panGlass);
  for (let i = -3; i <= 3; i++) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 0.26), woodMat);
    pillar.position.set(2.52, 1.82, i * 2.5);
    group.add(pillar);
  }

  const poles: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7, 8), poleMat);
    p.position.set(5.4, 2.2, -12 + i * 5);
    group.add(p);
    poles.push(p);
  }

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 4.6), seatMat); bench.position.set(2.05, 0.29, -0.35);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 4.6), seatMat); backrest.position.set(2.36, 0.72, -0.35);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 16, 8), railMat);
  rail.rotation.x = Math.PI * 0.5; rail.position.set(1.3, 2.65, 0);

  // End wall with real door window opening
  const eBot = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.35, 0.2), woodMat); eBot.position.set(0.2, 0.675, -7.8);
  const eTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 0.2), woodMat); eTop.position.set(0.2, 2.875, -7.8);
  const eL = new THREE.Mesh(new THREE.BoxGeometry(2.87, 0.95, 0.2), woodMat); eL.position.set(-1.26, 1.825, -7.8);
  const eR = new THREE.Mesh(new THREE.BoxGeometry(2.27, 0.95, 0.2), woodMat); eR.position.set(1.96, 1.825, -7.8);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.95), glassMat); doorGlass.position.set(0.5, 1.825, -7.78);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.08), railMat); armL.position.set(2.05, 0.56, -2.6);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.08), railMat); armR.position.set(2.05, 0.56, 1.9);
  group.add(bench, backrest, rail, eBot, eTop, eL, eR, doorGlass, armL, armR);

  for (let i = -2; i <= 2; i++) {
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.9), lampMat); sconce.position.set(0.7, 3.22, i * 3.1);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12), railMat); strap.position.set(1.3, 2.42, i * 2.2);
    group.add(sconce, strap);
  }

  const swayLight = new THREE.PointLight('#ffb969', 14, 14); swayLight.position.set(0.8, 2.9, -0.4);
  group.add(swayLight);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      for (let i = 0; i < poles.length; i++) {
        poles[i].position.z = (((i * 5 - timeSec * 14) + 15) % 30 + 30) % 30 - 15;
      }
      group.position.y = Math.sin(timeSec * 8.5) * 0.012;
      lampMat.emissiveIntensity = 2.0 + beatPulse01 * 0.6;
      swayLight.intensity = 13 + beatPulse01 * 4;
    },
    dispose: () => disposeObject3D(group),
  };
}
