import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountCardiganOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';
  const inner = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.96, d + 0.014), rig.accentMat);
  inner.position.y = h * 0.5;
  inner.castShadow = true;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h, d + 0.028), rig.outfitMat);
  sideL.position.set(-w * 0.34, h * 0.5, 0.004);
  sideL.castShadow = true;
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h, d + 0.028), rig.outfitMat);
  sideR.position.set(w * 0.34, h * 0.5, 0.004);
  sideR.castShadow = true;
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h, d * 0.5), rig.outfitMat);
  backPanel.position.set(0, h * 0.5, -d * 0.32);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.25 : 0.27, 0.14, isGirl ? 0.17 : 0.18), rig.accentMat);
  pelvis.position.y = -0.01;
  const coatTail = new THREE.Mesh(new THREE.CylinderGeometry(isGirl ? 0.15 : 0.16, isGirl ? 0.21 : 0.2, 0.36, 12), rig.outfitMat);
  coatTail.position.y = -0.18;
  coatTail.castShadow = true;
  rig.torsoSocket.add(inner, sideL, sideR, backPanel);
  rig.pelvisSocket.add(pelvis, coatTail);

  const meshes = [inner, sideL, sideR, backPanel, pelvis, coatTail];
  return {
    coatTail,
    dispose: () => {
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
