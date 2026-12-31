import * as THREE from 'three';
import type { VClipCoreRig } from '../../characters/buildCharacterCore.ts';
import type { VClipOutfitMount } from '../coat/index.ts';

export function mountHoodieOutfit(rig: VClipCoreRig): VClipOutfitMount {
  const { w, h, d } = rig.torsoDims;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.02, d + 0.045), rig.outfitMat);
  torso.position.y = h * 0.49;
  torso.castShadow = true;

  const pocket = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.12, 0.03), rig.outfitMat);
  pocket.position.set(0, 0.14, d * 0.5 + 0.028);

  const hem = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.045, d + 0.035), rig.accentMat);
  hem.position.set(0, 0.02, 0);

  const drawL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), rig.accentMat);
  drawL.position.set(-0.045, h - 0.06, d * 0.5 + 0.03);
  const drawR = drawL.clone();
  drawR.position.x = 0.045;

  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.045, 8, 14), rig.outfitMat);
  hood.rotation.x = Math.PI * 0.42;
  hood.position.set(0, 0.01, -0.025);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d + 0.01), rig.accentMat);
  pelvis.position.y = -0.01;
  pelvis.castShadow = true;

  rig.torsoSocket.add(torso, pocket, hem, drawL, drawR);
  rig.collarSocket.add(hood);
  rig.pelvisSocket.add(pelvis);

  const meshes = [torso, pocket, hem, drawL, drawR, hood, pelvis];
  return {
    dispose: () => {
      const seen = new Set<THREE.BufferGeometry>();
      for (const m of meshes) {
        m.parent?.remove(m);
        if (!seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
      }
    },
  };
}
