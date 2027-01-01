import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Dermaga Senja — golden-hour coastal pier with warm glowing sun orb low on horizon,
 * amber string lights, reflective ocean plane, and slatted teak walkway.
 */
export function buildSunsetPierSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({ color: '#7a5234', roughness: 0.82, metalness: 0.05 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#4a3120', roughness: 0.9, metalness: 0.03 });
  const waterMat = new THREE.MeshPhysicalMaterial({ color: '#3b4f68', roughness: 0.14, metalness: 0.36, transparent: true, opacity: 0.9 });
  const sunMat = new THREE.MeshBasicMaterial({ color: '#ffd394', fog: false });
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#ffefc2', emissive: '#ff8f3a', emissiveIntensity: 3.1 });
  const skyMat = new THREE.MeshBasicMaterial({ color: '#8f4742', side: THREE.BackSide, fog: false });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(62, 18, 12), skyMat);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), waterMat);
  water.rotation.x = -Math.PI * 0.5;
  water.position.y = -0.38;
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(5.5, 20, 16), sunMat);
  sunOrb.position.set(0, 5.2, -44);
  group.add(sky, water, sunOrb);

  const plankGeo = new THREE.BoxGeometry(5.4, 0.1, 0.42);
  for (let i = -14; i <= 14; i++) {
    const p = new THREE.Mesh(plankGeo, plankMat);
    p.position.set(0, 0.04, i * 0.48);
    p.receiveShadow = true;
    group.add(p);
  }
  const bulbGeo = new THREE.SphereGeometry(0.08, 8, 8);
  for (const side of [-2.55, 2.55] as const) {
    for (let i = -2; i <= 2; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 8), postMat);
      post.position.set(side, 1.2, i * 2.8);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(side, 2.45, i * 2.8);
      group.add(post, bulb);
    }
  }
  const sunLight = new THREE.PointLight('#ff9b54', 28, 30);
  sunLight.position.set(0, 4.2, -9);
  group.add(sunLight);

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'clean_daylight' ? '#79a8c9' : grade === 'monochrome_film' ? '#2c2f36' : '#8f4742');
      water.position.y = -0.38 + Math.sin(timeSec * 1.15) * 0.035;
      bulbMat.emissiveIntensity = 2.6 + Math.sin(timeSec * 2.2) * 0.3 + beatPulse01 * 0.6;
      sunLight.intensity = 25 + beatPulse01 * 5;
    },
    dispose: () => disposeObject3D(group),
  };
}
