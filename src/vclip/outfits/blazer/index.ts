import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountBlazerOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';
  const torso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.022, h, d + 0.02), rig.outfitMat);
  torso.position.y = h * 0.5;
  torso.castShadow = true;
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.095 : 0.11, h * 0.86, d + 0.028), rig.accentMat);
  shirt.position.set(0, h * 0.56, 0.008);
  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.052, h * 0.56, 0.024), rig.outfitMat);
  lapelL.position.set(-0.075, h * 0.64, d * 0.5 + 0.012);
  lapelL.rotation.z = -0.22;
  const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.052, h * 0.56, 0.024), rig.outfitMat);
  lapelR.position.set(0.075, h * 0.64, d * 0.5 + 0.012);
  lapelR.rotation.z = 0.22;
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.25 : 0.275, 0.15, isGirl ? 0.175 : 0.185), rig.outfitMat);
  pelvis.position.y = -0.01;
  pelvis.castShadow = true;
  const coatTail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.18, d + 0.02), rig.outfitMat);
  coatTail.position.y = -0.1;
  coatTail.castShadow = true;
  rig.torsoSocket.add(torso, shirt, lapelL, lapelR);
  rig.pelvisSocket.add(pelvis, coatTail);

  const meshes = [torso, shirt, lapelL, lapelR, pelvis, coatTail];
  return {
    coatTail,
    dispose: () => {
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
