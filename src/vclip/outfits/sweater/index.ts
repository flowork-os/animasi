import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountSweaterOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';
  const torso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.025, h * 0.98, d + 0.028), rig.outfitMat);
  torso.position.y = h * 0.5;
  torso.castShadow = true;
  const hem = new THREE.Mesh(new THREE.BoxGeometry(w + 0.032, 0.055, d + 0.034), rig.accentMat);
  hem.position.y = 0.03;
  const neck = new THREE.Mesh(new THREE.TorusGeometry(isGirl ? 0.095 : 0.105, 0.028, 8, 16), rig.accentMat);
  neck.rotation.x = Math.PI / 2;
  neck.position.y = 0.025;
  const cable = new THREE.Mesh(new THREE.BoxGeometry(0.05, h * 0.8, d + 0.036), rig.outfitMat);
  cable.position.set(0, h * 0.52, 0.004);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.25 : 0.27, 0.15, isGirl ? 0.175 : 0.185), rig.accentMat);
  pelvis.position.y = -0.01;
  pelvis.castShadow = true;
  rig.torsoSocket.add(torso, hem, cable);
  rig.collarSocket.add(neck);
  rig.pelvisSocket.add(pelvis);

  const meshes = [torso, hem, neck, cable, pelvis];
  return {
    dispose: () => {
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
