import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountTrenchOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const isGirl = rig.gender === 'girl';
  const torso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h * 1.02, d + 0.02), rig.outfitMat);
  torso.position.y = h * 0.5;
  torso.castShadow = true;
  const flapL = new THREE.Mesh(new THREE.BoxGeometry(0.08, h * 0.44, 0.022), rig.outfitMat);
  flapL.position.set(-w * 0.24, h * 0.72, d * 0.5 + 0.01);
  const flapR = new THREE.Mesh(new THREE.BoxGeometry(0.08, h * 0.44, 0.022), rig.outfitMat);
  flapR.position.set(w * 0.24, h * 0.72, d * 0.5 + 0.01);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.048, d + 0.036), rig.accentMat);
  belt.position.y = 0.08;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.052, 0.02), rig.outfitMat);
  buckle.position.set(0, 0.08, d * 0.5 + 0.018);
  const epL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.055), rig.accentMat);
  epL.position.set(-w * 0.46, h * 0.99, 0);
  const epR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.055), rig.accentMat);
  epR.position.set(w * 0.46, h * 0.99, 0);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.26 : 0.28, 0.14, isGirl ? 0.18 : 0.19), rig.outfitMat);
  pelvis.position.y = -0.01;
  const coatTail = new THREE.Mesh(new THREE.CylinderGeometry(isGirl ? 0.155 : 0.165, isGirl ? 0.265 : 0.245, 0.44, 14), rig.outfitMat);
  coatTail.position.y = -0.22;
  coatTail.castShadow = true;
  rig.torsoSocket.add(torso, flapL, flapR, belt, buckle, epL, epR);
  rig.pelvisSocket.add(pelvis, coatTail);

  const meshes = [torso, flapL, flapR, belt, buckle, epL, epR, pelvis, coatTail];
  return {
    coatTail,
    dispose: () => {
      for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    },
  };
}
