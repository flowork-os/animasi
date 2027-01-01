import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountVarsityOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';
  const torso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.026, h * 0.96, d + 0.028), rig.outfitMat);
  torso.position.y = h * 0.5;
  torso.castShadow = true;
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, h * 0.96, d + 0.034), rig.accentMat);
  placket.position.set(0, h * 0.5, 0.008);
  const hem = new THREE.Mesh(new THREE.BoxGeometry(w + 0.034, 0.055, d + 0.036), rig.accentMat);
  hem.position.y = 0.03;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(isGirl ? 0.095 : 0.106, 0.024, 8, 16), rig.accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.02;
  const patch = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.078, 0.016), rig.accentMat);
  patch.position.set(w * 0.25, h * 0.68, d * 0.5 + 0.014);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.25 : 0.275, 0.15, isGirl ? 0.175 : 0.185), rig.accentMat);
  pelvis.position.y = -0.01;
  pelvis.castShadow = true;
  rig.torsoSocket.add(torso, placket, hem, patch);
  rig.collarSocket.add(collar);
  rig.pelvisSocket.add(pelvis);

  const meshes = [torso, placket, hem, collar, patch, pelvis];
  return {
    dispose: () => {
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
