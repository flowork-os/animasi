import * as THREE from 'three';
import type { VClipHatMount } from '../cap/index.ts';

export function createFedoraHat(color: string): VClipHatMount {
  const group = new THREE.Group();
  const feltMat = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.02 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: '#0f1116', roughness: 0.42, metalness: 0.14 });

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.016, 20), feltMat);
  brim.position.set(0, -0.01, -0.005);
  brim.castShadow = true;

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.128, 0.125, 16), feltMat);
  crown.position.set(0, 0.058, -0.012);
  crown.castShadow = true;

  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.129, 0.131, 0.028, 16), ribbonMat);
  ribbon.position.set(0, 0.014, -0.012);

  group.add(brim, crown, ribbon);
  return {
    group,
    setColor: (hex) => feltMat.color.set(hex),
    dispose: () => {
      brim.geometry.dispose(); crown.geometry.dispose(); ribbon.geometry.dispose();
      feltMat.dispose(); ribbonMat.dispose();
    },
  };
}
