import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Panggung Akustik — intimate wooden live-session stage with velvet burgundy curtains,
 * vintage condenser mic on stand, warm fairy lights, and wooden guitar amp wedge.
 */
export function buildAcousticStageSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const stageMat = new THREE.MeshStandardMaterial({ color: '#3b2920', roughness: 0.68, metalness: 0.06 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#5b1f2a', roughness: 0.92, metalness: 0.02 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.86 });
  const ampMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.72, metalness: 0.2 });
  const fairyMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#fbbf24', emissiveIntensity: 2.8 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 12), stageMat);
  floor.position.set(0.6, -0.03, -0.4);
  floor.receiveShadow = true;
  group.add(floor);

  // Pleated velvet curtain backdrop along +X
  for (let i = -5; i <= 5; i++) {
    const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 4.6, 10), curtainMat);
    fold.position.set(3.25 + (i % 2 === 0 ? 0.06 : -0.06), 2.3, i * 0.72);
    group.add(fold);
  }

  // Vintage microphone stand slightly forward of actor
  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 14), metalMat);
  micBase.position.set(0.42, 0.1, -0.18);
  const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 8), metalMat);
  micPole.position.set(0.42, 0.8, -0.18);
  const micHead = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.09, 6, 10), metalMat);
  micHead.position.set(0.46, 1.5, -0.18);
  micHead.rotation.z = -0.3;
  group.add(micBase, micPole, micHead);

  // Wooden acoustic amp wedge
  const amp = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.68), ampMat);
  amp.position.set(2.25, 0.34, 0.85);
  amp.rotation.y = -0.4;
  group.add(amp);

  // Fairy lights draped behind stage
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), fairyMat);
    const z = -3.8 + i * 0.58;
    const y = 3.1 - Math.abs(Math.sin(i * 0.55)) * 0.65;
    f.position.set(2.85, y, z);
    group.add(f);
  }

  const keySpot = new THREE.PointLight('#ffd291', 22, 14);
  keySpot.position.set(-0.6, 3.2, 0.8);
  const backRim = new THREE.PointLight('#ff7b54', 12, 12);
  backRim.position.set(2.4, 2.2, -1.6);
  group.add(keySpot, backRim);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      fairyMat.emissiveIntensity = 2.4 + Math.sin(timeSec * 3.0) * 0.35 + beatPulse01 * 0.9;
      keySpot.intensity = 20 + beatPulse01 * 7;
      backRim.intensity = 10 + beatPulse01 * 6;
    },
    dispose: () => disposeObject3D(group),
  };
}
