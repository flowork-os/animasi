import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountFlannelOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.014, h * 0.96, d + 0.016), rig.outfitMat);
  shirt.position.y = h * 0.5;
  shirt.castShadow = true;
  const innerTee = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.11 : 0.125, h * 0.88, d + 0.022), rig.accentMat);
  innerTee.position.set(0, h * 0.48, 0.008);
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.04), rig.outfitMat);
  collarL.position.set(-0.075, 0.025, 0.055);
  collarL.rotation.z = 0.28;
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.04), rig.outfitMat);
  collarR.position.set(0.075, 0.025, 0.055);
  collarR.rotation.z = -0.28;
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.07, 0.018), rig.accentMat);
  pocket.position.set(-w * 0.26, h * 0.64, d * 0.5 + 0.008);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.25 : 0.275, 0.15, isGirl ? 0.175 : 0.185), rig.accentMat);
  pelvis.position.y = -0.01;
  pelvis.castShadow = true;
  rig.torsoSocket.add(shirt, innerTee, pocket);
  rig.collarSocket.add(collarL, collarR);
  rig.pelvisSocket.add(pelvis);

  const meshes = [shirt, innerTee, collarL, collarR, pocket, pelvis];
  return {
    dispose: () => {
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
