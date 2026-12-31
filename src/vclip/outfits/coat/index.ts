import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';

export interface VClipOutfitMount {
  coatTail?: THREE.Mesh;
  dispose: () => void;
}

export function mountCoatOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';
  const torso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h, d + 0.01), rig.outfitMat);
  torso.position.y = h * 0.5;
  torso.castShadow = true;

  const lapel = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.065 : 0.09, h * 0.78, d + 0.024), rig.accentMat);
  lapel.position.set(0, h * 0.5, 0.006);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.032, 0.04, d + 0.028), rig.accentMat);
  belt.position.set(0, 0.07, 0);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(isGirl ? 0.095 : 0.105, isGirl ? 0.125 : 0.135, 0.08, 12), rig.accentMat);
  rig.torsoSocket.add(torso, lapel, belt);
  rig.collarSocket.add(collar);

  const pelvis = new THREE.Mesh(
    new THREE.BoxGeometry(isGirl ? 0.26 : 0.28, 0.14, isGirl ? 0.18 : 0.19),
    isGirl ? rig.outfitMat : rig.accentMat,
  );
  pelvis.position.y = -0.01;
  pelvis.castShadow = true;
  rig.pelvisSocket.add(pelvis);

  let coatTail: THREE.Mesh | undefined;
  coatTail = new THREE.Mesh(
    new THREE.CylinderGeometry(isGirl ? 0.145 : 0.16, isGirl ? 0.245 : 0.23, isGirl ? 0.34 : 0.26, 14),
    rig.outfitMat,
  );
  coatTail.position.y = isGirl ? -0.15 : -0.12;
  coatTail.castShadow = true;
  rig.pelvisSocket.add(coatTail);

  const meshes = [torso, lapel, belt, collar, pelvis, coatTail];
  return {
    coatTail,
    dispose: () => {
      for (const m of meshes) {
        m.parent?.remove(m);
        m.geometry.dispose();
      }
    },
  };
}
