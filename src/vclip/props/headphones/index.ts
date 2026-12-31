import * as THREE from 'three';
import type { VClipPropMount } from '../umbrella/index.ts';

export function createHeadphonesProp(color: string): VClipPropMount {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.55 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85, metalness: 0.02 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.016, 8, 18, Math.PI), bodyMat);
  band.position.set(0, -0.04, -0.005);
  const cupGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.036, 12);
  cupGeo.rotateZ(Math.PI * 0.5);
  const cupL = new THREE.Mesh(cupGeo, bodyMat);
  cupL.position.set(-0.132, -0.082, -0.005);
  const cupR = new THREE.Mesh(cupGeo, bodyMat);
  cupR.position.set(0.132, -0.082, -0.005);
  const padGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.016, 12);
  padGeo.rotateZ(Math.PI * 0.5);
  const padL = new THREE.Mesh(padGeo, padMat);
  padL.position.set(-0.114, -0.082, -0.005);
  const padR = new THREE.Mesh(padGeo, padMat);
  padR.position.set(0.114, -0.082, -0.005);
  group.add(band, cupL, cupR, padL, padR);
  return {
    group,
    setColor: (hex) => bodyMat.color.set(hex),
    dispose: () => {
      band.geometry.dispose(); cupGeo.dispose(); padGeo.dispose();
      bodyMat.dispose(); padMat.dispose();
    },
  };
}
