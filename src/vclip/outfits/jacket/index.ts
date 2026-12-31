import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountJacketOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h * 0.96, d + 0.03), rig.outfitMat);
  torso.position.y = h * 0.51;
  torso.castShadow = true;

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h * 0.94, d + 0.042), rig.accentMat);
  shirt.position.set(0, h * 0.5, 0.008);

  const zipMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.28, metalness: 0.85 });
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.012, h * 0.88, 0.012), zipMat);
  zip.position.set(w * 0.17, h * 0.5, d * 0.5 + 0.025);

  const waistBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.036, 0.055, d + 0.036), rig.accentMat);
  waistBand.position.set(0, 0.05, 0);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.118, 0.06, 12), rig.outfitMat);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d + 0.01), rig.accentMat);
  pelvis.position.y = -0.01;
  pelvis.castShadow = true;

  rig.torsoSocket.add(torso, shirt, zip, waistBand);
  rig.collarSocket.add(collar);
  rig.pelvisSocket.add(pelvis);

  const meshes = [torso, shirt, zip, waistBand, collar, pelvis];
  return {
    dispose: () => {
      zipMat.dispose();
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
