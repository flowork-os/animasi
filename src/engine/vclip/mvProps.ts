import * as THREE from 'three';
import { createVehiclePlugin, type VClipVehicleRef } from '../../vclip/vehicles/index.ts';

export type VClipCarRef = VClipVehicleRef;
export { createVehiclePlugin };

export interface VClipLampRef {
  bulbMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight | null;
  group: THREE.Group;
  baseZ: number;
}

export function createParkBench(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.78, metalness: 0.04 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#22262e', roughness: 0.42, metalness: 0.78 });
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.045, 0.14), woodMat);
    slat.position.set(0, 0.43, -0.16 + i * 0.16); slat.castShadow = true; slat.receiveShadow = true; g.add(slat);
  }
  for (let i = 0; i < 2; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.04), woodMat);
    back.position.set(0, 0.68 + i * 0.16, -0.26 - i * 0.03); back.rotation.x = -0.18; back.castShadow = true; g.add(back);
  }
  for (const sx of [-0.74, 0.74]) {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.43, 0.06), ironMat); fl.position.set(sx, 0.215, 0.18);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), ironMat); bl.position.set(sx, 0.45, -0.24); bl.rotation.x = -0.12;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.48), ironMat); arm.position.set(sx, 0.63, -0.02);
    g.add(fl, bl, arm);
  }
  return g;
}

export function createStreetLamp(withPointLight: boolean, baseZ: number): VClipLampRef {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1f2530', roughness: 0.38, metalness: 0.75 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffb347', emissiveIntensity: 2.6, roughness: 0.18 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.22, 10), poleMat); base.position.y = 0.11;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.072, 3.25, 10), poleMat); pole.position.y = 1.65; pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.055, 0.055), poleMat); arm.position.set(-0.38, 3.24, 0);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 12), poleMat); hood.position.set(-0.74, 3.2, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bulbMat); bulb.position.set(-0.74, 3.09, 0);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffbe6b', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.set(-0.74, 3.06, 0);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24), new THREE.MeshBasicMaterial({ color: '#ffba5c', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(-0.74, 0.03, 0);
  group.add(base, pole, arm, hood, bulb, halo, pool);
  let light: THREE.PointLight | null = null;
  if (withPointLight) {
    light = new THREE.PointLight('#ffbf6b', 20, 18, 1.6); light.position.set(-0.74, 2.85, 0); group.add(light);
  }
  return { bulbMat, light, group, baseZ };
}

export function createBusStopShelter(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.35, metalness: 0.8 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#9ec5e6', transparent: true, opacity: 0.26, roughness: 0.1, metalness: 0.1 });
  const signMat = new THREE.MeshStandardMaterial({ color: '#1b212c', roughness: 0.42, metalness: 0.72 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.45), metalMat); roof.position.y = 2.45;
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.25, 0.05), glassMat); back.position.set(0, 1.25, -0.64);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.25, 1.28), glassMat); sideL.position.set(-1.62, 1.25, -0.02);
  g.add(roof, back, sideL);
  for (const sx of [-1.62, 0, 1.62]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.45, 0.08), metalMat); post.position.set(sx, 1.225, -0.64); g.add(post);
  }
  const adBox = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.32, 0.08), signMat); adBox.position.set(-1.05, 1.26, -0.58); g.add(adBox);
  return g;
}

export function createCruisingCar(initialColor: string): VClipCarRef {
  return createVehiclePlugin('sedan', initialColor);
}
