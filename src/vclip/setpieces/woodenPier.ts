import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Dermaga Kayu — weathered wooden pier deck extending over calm reflective water,
 * lined with rope bollards and a warm glowing harbor lantern post.
 */
export function buildWoodenPierSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({ color: '#5b4332', roughness: 0.88, metalness: 0.04 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#3f2e21', roughness: 0.92, metalness: 0.02 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#b59469', roughness: 0.92, metalness: 0.02 });
  const waterMat = new THREE.MeshPhysicalMaterial({ color: '#1b4965', roughness: 0.12, metalness: 0.28, transparent: true, opacity: 0.86 });
  const skyMat = new THREE.MeshBasicMaterial({ color: '#243a5e', side: THREE.BackSide, fog: false });
  const lanternMat = new THREE.MeshStandardMaterial({ color: '#ffefc2', emissive: '#ff9f1c', emissiveIntensity: 2.9 });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(56, 18, 12), skyMat);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), waterMat);
  water.rotation.x = -Math.PI * 0.5;
  water.position.y = -0.35;
  group.add(sky, water);

  // Individual wooden planks forming the walkway
  const plankGeo = new THREE.BoxGeometry(5.6, 0.1, 0.44);
  for (let i = -14; i <= 14; i++) {
    const p = new THREE.Mesh(plankGeo, plankMat);
    p.position.set(0.8, 0.03, i * 0.48);
    p.receiveShadow = true;
    group.add(p);
  }

  // Bollard posts and rope railing along water edge (+X)
  for (let i = -3; i <= 3; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.15, 10), postMat);
    post.position.set(3.45, 0.52, i * 2.1);
    group.add(post);
  }
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 12.6, 8), ropeMat);
  rope.rotation.x = Math.PI * 0.5;
  rope.position.set(3.45, 0.92, 0);
  group.add(rope);

  // Glowing harbor lantern post near focal point
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.8, 8), postMat);
  lampPost.position.set(3.3, 1.4, 1.1);
  const lanternBulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lanternMat);
  lanternBulb.position.set(3.3, 2.82, 1.1);
  const lanternGlow = new THREE.PointLight('#ffaa44', 18, 16);
  lanternGlow.position.set(2.9, 2.7, 1.1);
  group.add(lampPost, lanternBulb, lanternGlow);

  return {
    group,
    update: (timeSec, beatPulse01, grade) => {
      skyMat.color.set(grade === 'warm_sunset' ? '#6c424f' : grade === 'clean_daylight' ? '#6fa0c7' : '#243a5e');
      water.position.y = -0.35 + Math.sin(timeSec * 1.2) * 0.03;
      lanternMat.emissiveIntensity = 2.4 + Math.sin(timeSec * 2.5) * 0.3 + beatPulse01 * 0.7;
      lanternGlow.intensity = 16 + beatPulse01 * 5;
    },
    dispose: () => disposeObject3D(group),
  };
}
