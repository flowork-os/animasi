import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Rooftop Hujan — wet concrete roof terrace with steel guardrail, AC exhaust unit,
 * water tank tower, warm Edison string lights, and glowing city skyline silhouettes.
 */
export function buildRooftopRainSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#272c36', roughness: 0.42, metalness: 0.14 });
  const parapetMat = new THREE.MeshStandardMaterial({ color: '#39404d', roughness: 0.78, metalness: 0.08 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.38, metalness: 0.75 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3cd', emissive: '#f59e0b', emissiveIntensity: 2.8 });
  const cityMat = new THREE.MeshStandardMaterial({ color: '#141923', roughness: 0.7, metalness: 0.3 });
  const winMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 1.5 });
  const neonMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 2.1 });
  const skyMat = new THREE.MeshBasicMaterial({ color: '#182438', side: THREE.BackSide, fog: false });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(52, 18, 12), skyMat);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.25, 16), concreteMat);
  deck.position.set(0.2, -0.05, -0.5);
  deck.receiveShadow = true;
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 16), parapetMat);
  ledge.position.set(4.1, 0.34, -0.5);
  group.add(sky, deck, ledge);

  for (let i = -3; i <= 3; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), steelMat);
    post.position.set(4.1, 1.0, i * 2.2);
    group.add(post);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 14.5, 8), steelMat);
  rail.rotation.x = Math.PI * 0.5;
  rail.position.set(4.1, 1.4, 0);
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.3), parapetMat);
  acBox.position.set(2.9, 0.5, 2.7);
  const tankLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 1.2, 12), steelMat);
  tankLegs.position.set(3.2, 0.68, -4.6);
  const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.4, 14), steelMat);
  tankBody.position.set(3.2, 1.95, -4.6);
  group.add(rail, acBox, tankLegs, tankBody);

  // Edison string lights overhead
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const z = -5.5 + i * 1.55;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bulbMat);
    b.position.set(2.2, 3.1 - Math.sin((i / 7) * Math.PI) * 0.35, z);
    group.add(b);
    bulbs.push(b);
  }
  const glow = new THREE.PointLight('#ffbd6b', 16, 14);
  glow.position.set(2.1, 2.9, -0.5);
  group.add(glow);

  // Distant glowing skyline silhouette
  for (let i = 0; i < 12; i++) {
    const h = 8 + (i % 5) * 3.4;
    const w = 2.6 + (i % 3) * 0.9;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.6), cityMat);
    b.position.set(14 + (i % 3) * 3.2, h * 0.5 - 4, -18 + i * 3.4);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.35, w * 0.68), i % 3 === 0 ? neonMat : winMat);
    strip.position.set(-w * 0.5 - 0.02, h * 0.2, 0);
    b.add(strip);
    group.add(b);
  }

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'warm_sunset' ? '#4a3040' : grade === 'clean_daylight' ? '#587ca6' : '#182438');
      bulbMat.emissiveIntensity = 2.4 + Math.sin(timeSec * 3.2) * 0.3 + beatPulse01 * 0.8;
      glow.intensity = 15 + beatPulse01 * 5;
      bulbs.forEach((b, idx) => { b.position.x = 2.2 + Math.sin(timeSec * 1.4 + idx) * 0.02; });
    },
    dispose: () => disposeObject3D(group),
  };
}
