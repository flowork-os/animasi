import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Halte Bus Hujan — rain-soaked night bus shelter with glowing route lightbox,
 * wet asphalt reflection sheen, wooden bench, and warm street lamp cone.
 */
export function buildBusStopRainSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const roadMat = new THREE.MeshStandardMaterial({ color: '#1a2029', roughness: 0.24, metalness: 0.34 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#2b3441', roughness: 0.45, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#93c5fd', transparent: true, opacity: 0.26, roughness: 0.08, side: THREE.DoubleSide });
  const benchMat = new THREE.MeshStandardMaterial({ color: '#6b4f35', roughness: 0.85, metalness: 0.05 });
  const signMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 2.3 });
  const skyMat = new THREE.MeshBasicMaterial({ color: '#0f172a', side: THREE.BackSide, fog: false });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(56, 18, 12), skyMat);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), roadMat);
  road.rotation.x = -Math.PI * 0.5;
  road.receiveShadow = true;
  const curb = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 3.6), frameMat);
  curb.position.set(0, 0.07, -1.6);
  group.add(sky, road, curb);

  // Shelter roof & pillars
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 2.2), frameMat);
  roof.position.set(0, 2.65, -2.0);
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.3), glassMat);
  backGlass.position.set(0, 1.35, -2.95);
  group.add(roof, backGlass);
  for (const px of [-2.6, 0, 2.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.6, 0.11), frameMat);
    post.position.set(px, 1.3, -2.9);
    group.add(post);
  }
  const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.52), benchMat);
  bench.position.set(-0.6, 0.56, -2.42);
  const lightbox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.55, 0.16), signMat);
  lightbox.position.set(2.05, 1.35, -2.55);
  const lamp = new THREE.PointLight('#fbbf24', 18, 14);
  lamp.position.set(1.6, 2.35, -1.4);
  const coolRim = new THREE.PointLight('#38bdf8', 10, 14);
  coolRim.position.set(-2.4, 2.1, -1.2);
  group.add(bench, lightbox, lamp, coolRim);

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'warm_sunset' ? '#3b2434' : grade === 'clean_daylight' ? '#475569' : '#0f172a');
      signMat.emissiveIntensity = 2.0 + Math.sin(timeSec * 3.1) * 0.16 + beatPulse01 * 0.65;
      lamp.intensity = 15 + beatPulse01 * 5;
    },
    dispose: () => disposeObject3D(group),
  };
}
