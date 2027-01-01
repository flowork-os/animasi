import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Jendela Kamar — real hollowed window opening with thin transparent glass so
 * the live sky wallpaper (image/video) & ambient sky traffic shine straight through.
 */
export function buildBedroomWindowSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ color: '#5b4231', roughness: 0.78, metalness: 0.04 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#2b3040', roughness: 0.92, metalness: 0.02 });
  const curtainMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0', roughness: 0.85, transparent: true, opacity: 0.56, side: THREE.DoubleSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#473123', roughness: 0.7, metalness: 0.05 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#dbeafe', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide,
  });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 2.2 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 12), floorMat);
  floor.position.set(0.5, 0.01, -0.4);
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 12), wallMat);
  ceiling.position.set(0.5, 3.95, -0.4);
  group.add(floor, ceiling);

  // Back wall constructed from 4 strips around a TRUE 2.5m x 2.25m window hole (centered at z=0.15, y=1.9)
  const wBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 12), wallMat); wBot.position.set(2.95, 0.39, -0.4);
  const wTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.98, 12), wallMat); wTop.position.set(2.95, 3.51, -0.4);
  const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 5.3), wallMat); wLeft.position.set(2.95, 1.9, -3.75);
  const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 4.2), wallMat); wRight.position.set(2.95, 1.9, 3.5);
  group.add(wBot, wTop, wLeft, wRight);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.25), glassMat);
  glass.rotation.y = -Math.PI * 0.5;
  glass.position.set(2.92, 1.9, 0.15);
  const frameBarH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 2.6), woodMat); frameBarH.position.set(2.86, 1.9, 0.15);
  const frameBarV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 0.06), woodMat); frameBarV.position.set(2.86, 1.9, 0.15);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 2.7), woodMat); sill.position.set(2.82, 0.78, 0.15);
  group.add(glass, frameBarH, frameBarV, sill);

  const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.65), curtainMat);
  curtainL.rotation.y = -Math.PI * 0.5;
  curtainL.position.set(2.68, 1.75, -0.95);
  const curtainR = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.65), curtainMat);
  curtainR.rotation.y = -Math.PI * 0.5;
  curtainR.position.set(2.68, 1.75, 1.25);
  group.add(curtainL, curtainR);

  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 1.45), woodMat); desk.position.set(2.35, 0.43, -2.0);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 12), lampMat); shade.position.set(2.3, 1.05, -1.75);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.24, 10), woodMat); stand.position.set(2.3, 0.85, -1.75);
  group.add(desk, shade, stand);

  const deskLight = new THREE.PointLight('#ffd089', 15, 10); deskLight.position.set(1.9, 1.25, -1.6);
  const moonLight = new THREE.PointLight('#93c5fd', 10, 12); moonLight.position.set(2.2, 2.4, 0.4);
  group.add(deskLight, moonLight);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      const sway = Math.sin(timeSec * 1.1) * 0.04;
      curtainL.rotation.z = sway;
      curtainR.rotation.z = -sway * 0.8;
      lampMat.emissiveIntensity = 2.0 + beatPulse01 * 0.5;
      deskLight.intensity = 14 + beatPulse01 * 3;
    },
    dispose: () => disposeObject3D(group),
  };
}
