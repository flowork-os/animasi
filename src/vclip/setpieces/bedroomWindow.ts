import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

/**
 * Jendela Kamar — intimate bedroom corner with oak flooring, tall window
 * framing moonlight bokeh, gently swaying sheer curtains, and warm bedside lamp.
 */
export function buildBedroomWindowSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ color: '#5b4231', roughness: 0.78, metalness: 0.04 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#2b3040', roughness: 0.92, metalness: 0.02 });
  const curtainMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0', roughness: 0.85, transparent: true, opacity: 0.58, side: THREE.DoubleSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#473123', roughness: 0.7, metalness: 0.05 });
  const nightSkyMat = new THREE.MeshBasicMaterial({ color: '#0f172a', fog: false });
  const moonMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 2.2 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 12), floorMat);
  floor.position.set(0.5, 0.01, -0.4);
  floor.receiveShadow = true;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.0, 12), wallMat);
  backWall.position.set(2.95, 2.0, -0.4);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 12), wallMat);
  ceiling.position.set(0.5, 3.95, -0.4);
  group.add(floor, backWall, ceiling);

  // Tall glowing moonlit window frame
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.25), nightSkyMat);
  winGlow.rotation.y = -Math.PI * 0.5;
  winGlow.position.set(2.83, 1.9, 0.15);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), moonMat);
  moon.rotation.y = -Math.PI * 0.5;
  moon.position.set(2.81, 2.45, 0.65);
  const frameBarH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 2.6), woodMat);
  frameBarH.position.set(2.8, 1.85, 0.15);
  const frameBarV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 0.07), woodMat);
  frameBarV.position.set(2.8, 1.9, 0.15);
  group.add(winGlow, moon, frameBarH, frameBarV);

  const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.65), curtainMat);
  curtainL.rotation.y = -Math.PI * 0.5;
  curtainL.position.set(2.68, 1.75, -0.95);
  const curtainR = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.65), curtainMat);
  curtainR.rotation.y = -Math.PI * 0.5;
  curtainR.position.set(2.68, 1.75, 1.25);
  group.add(curtainL, curtainR);

  // Bedside desk & warm lamp
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 1.45), woodMat);
  desk.position.set(2.35, 0.43, -2.0);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 12), lampMat);
  shade.position.set(2.3, 1.05, -1.75);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.24, 10), woodMat);
  stand.position.set(2.3, 0.85, -1.75);
  group.add(desk, shade, stand);

  const deskLight = new THREE.PointLight('#ffd089', 15, 10);
  deskLight.position.set(1.9, 1.25, -1.6);
  const moonLight = new THREE.PointLight('#93c5fd', 10, 12);
  moonLight.position.set(2.2, 2.4, 0.4);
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
