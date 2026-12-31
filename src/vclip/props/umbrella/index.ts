import * as THREE from 'three';

export interface VClipPropMount {
  group: THREE.Group;
  setColor: (hex: string) => void;
  dispose: () => void;
}

export function createUmbrellaProp(color: string): VClipPropMount {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color, transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.05, side: THREE.DoubleSide,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 8), metalMat);
  shaft.position.y = 0.4;
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), canopyMat);
  canopy.position.y = 0.44;
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.09, 8), metalMat);
  ferrule.position.y = 1.01;
  group.add(shaft, canopy, ferrule);
  group.rotation.x = 0.28;
  group.rotation.z = -0.18;
  return {
    group,
    setColor: (hex) => canopyMat.color.set(hex),
    dispose: () => {
      shaft.geometry.dispose(); canopy.geometry.dispose(); ferrule.geometry.dispose();
      metalMat.dispose(); canopyMat.dispose();
    },
  };
}
