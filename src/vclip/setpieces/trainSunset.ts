import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Gerbong Kereta Senja — intimate wood-paneled commuter train carriage
 * with panoramic windows on +X, scrolling sunset poles outside, and warm sconces.
 */
export function buildTrainSunsetSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#4d3224', roughness: 0.72, metalness: 0.08 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.85, metalness: 0.05 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#6b2737', roughness: 0.86, metalness: 0.04 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.88 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#ffe8b6', emissive: '#f59e0b', emissiveIntensity: 2.4 });
  const skyMat = new THREE.MeshBasicMaterial({ color: '#e67e51', fog: false });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.9 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 18), floorMat);
  floor.position.set(0.2, 0.01, 0);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 18), woodMat);
  ceiling.position.set(0.2, 3.35, 0);
  const wallLower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 18), woodMat);
  wallLower.position.set(2.52, 0.56, 0);
  const wallHeader = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 18), woodMat);
  wallHeader.position.set(2.52, 2.95, 0);
  group.add(floor, ceiling, wallLower, wallHeader);

  // Window mullions along +X framing the passing golden sunset
  for (let i = -3; i <= 3; i++) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 0.26), woodMat);
    pillar.position.set(2.52, 1.82, i * 2.5);
    group.add(pillar);
  }
  const sunsetBack = new THREE.Mesh(new THREE.PlaneGeometry(34, 12), skyMat);
  sunsetBack.rotation.y = -Math.PI * 0.5;
  sunsetBack.position.set(9.5, 3.6, 0);
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 24),
    new THREE.MeshBasicMaterial({ color: '#ffe5a3', fog: false }),
  );
  sunDisc.rotation.y = -Math.PI * 0.5;
  sunDisc.position.set(9.2, 3.3, -2.5);
  group.add(sunsetBack, sunDisc);

  const poles: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7, 8), poleMat);
    p.position.set(5.4, 2.2, -12 + i * 5);
    group.add(p);
    poles.push(p);
  }

  // Long bench seat, armrest dividers & grab rail along window side
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 4.6), seatMat);
  bench.position.set(2.05, 0.29, -0.35);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 4.6), seatMat);
  backrest.position.set(2.36, 0.72, -0.35);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 16, 8), railMat);
  rail.rotation.x = Math.PI * 0.5;
  rail.position.set(1.3, 2.65, 0);
  const endWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.45, 0.2), woodMat);
  endWall.position.set(0.2, 1.72, -7.8);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.24), floorMat);
  doorPanel.position.set(0.5, 1.25, -7.75);
  const doorWin = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.9), skyMat);
  doorWin.position.set(0.5, 1.85, -7.61);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.08), railMat);
  armL.position.set(2.05, 0.56, -2.6);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.08), railMat);
  armR.position.set(2.05, 0.56, 1.9);
  group.add(bench, backrest, rail, endWall, doorPanel, doorWin, armL, armR);

  for (let i = -2; i <= 2; i++) {
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.9), lampMat);
    sconce.position.set(0.7, 3.22, i * 3.1);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12), railMat);
    strap.position.set(1.3, 2.42, i * 2.2);
    group.add(sconce, strap);
  }

  const swayLight = new THREE.PointLight('#ffb969', 14, 14);
  swayLight.position.set(0.8, 2.9, -0.4);
  group.add(swayLight);

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'sad_rain_blue' ? '#2c415e' : grade === 'cyber_neon' ? '#241b44' : '#e67e51');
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
