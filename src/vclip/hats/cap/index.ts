import * as THREE from 'three';

export interface VClipHatMount {
  group: THREE.Group;
  setColor: (hex: string) => void;
  dispose: () => void;
}

export function createCapHat(color: string): VClipHatMount {
  const group = new THREE.Group();
  const clothMat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6, metalness: 0.1 });

  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), clothMat);
  crown.scale.set(0.98, 0.92, 1.05);
  crown.position.set(0, -0.025, -0.01);
  crown.castShadow = true;

  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.018, 14, 1, false, -0.95, 1.9), clothMat);
  visor.position.set(0, -0.022, 0.095);
  visor.rotation.x = 0.18;
  visor.castShadow = true;

  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), trimMat);
  btn.position.set(0, 0.098, -0.01);

  group.add(crown, visor, btn);
  return {
    group,
    setColor: (hex) => clothMat.color.set(hex),
    dispose: () => {
      crown.geometry.dispose(); visor.geometry.dispose(); btn.geometry.dispose();
      clothMat.dispose(); trimMat.dispose();
    },
  };
}
