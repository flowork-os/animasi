import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountDressOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';

  const bodice = new THREE.Mesh(new THREE.BoxGeometry(w, h, d + 0.01), rig.outfitMat);
  bodice.position.y = h * 0.5;
  bodice.castShadow = true;

  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(w + 0.025, 0.045, d + 0.024), rig.accentMat);
  ribbon.position.set(0, 0.06, 0);

  const vTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, h * 0.52, d + 0.022), rig.accentMat);
  vTrim.position.set(0, h * 0.72, 0.005);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.12, d), isGirl ? rig.outfitMat : rig.accentMat);
  pelvis.position.y = -0.01;

  const coatTail = new THREE.Mesh(
    new THREE.CylinderGeometry(isGirl ? 0.13 : 0.16, isGirl ? 0.3 : 0.21, isGirl ? 0.48 : 0.24, 16),
    rig.outfitMat,
  );
  coatTail.position.y = isGirl ? -0.22 : -0.11;
  coatTail.castShadow = true;

  rig.torsoSocket.add(bodice, ribbon, vTrim);
  rig.pelvisSocket.add(pelvis, coatTail);

  const meshes = [bodice, ribbon, vTrim, pelvis, coatTail];
  return {
    coatTail,
    dispose: () => {
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
