import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Minimarket Neon 24 Jam — glowing late-night konbini storefront, wet pavement,
 * crisp cyan/amber canopy fascia, and vending glow beside the entrance.
 */
export function buildNeonKonbiniSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const skyMat = new THREE.MeshBasicMaterial({ color: '#0f172a', side: THREE.BackSide, fog: false });
  const groundMat = new THREE.MeshStandardMaterial({ color: '#1e2430', roughness: 0.28, metalness: 0.28 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 0.85, roughness: 0.15 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#fb923c', emissiveIntensity: 1.5 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#4ade80', emissiveIntensity: 1.3 });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(56, 18, 12), skyMat);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  const shop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.2, 3.6), wallMat);
  shop.position.set(0, 1.6, -4.6);
  const windowGlow = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.0), glassMat);
  windowGlow.position.set(0, 1.3, -2.78);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.42, 0.5), fasciaMat);
  fascia.position.set(0, 2.95, -2.6);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 0.52), stripeMat);
  stripe.position.set(0, 2.66, -2.6);
  const vending = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.65), new THREE.MeshStandardMaterial({ color: '#f1f5f9', emissive: '#e879f9', emissiveIntensity: 0.9 }));
  vending.position.set(3.4, 0.92, -2.35);
  const cool = new THREE.PointLight('#7dd3fc', 20, 16);
  cool.position.set(0, 2.4, -1.5);
  const warm = new THREE.PointLight('#fb923c', 12, 12);
  warm.position.set(3.2, 2.1, -1.4);
  group.add(sky, ground, shop, windowGlow, fascia, stripe, vending, cool, warm);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      fasciaMat.emissiveIntensity = 1.35 + beatPulse01 * 0.45 + Math.sin(timeSec * 2.2) * 0.1;
      cool.intensity = 18 + beatPulse01 * 5;
    },
    dispose: () => disposeObject3D(group),
  };
}
