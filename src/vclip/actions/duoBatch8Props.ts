import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch8PropsHost {
  update: (action: VClipAction, anchors: VClipStageAnchors, propColor?: string) => void;
  dispose: () => void;
}

/**
 * Fase 8 Batch 8 duo prop bundle: duo_rail_lean (city lookout railing).
 */
export function createDuoBatch8Props(root: THREE.Group): DuoBatch8PropsHost {
  const railGroup = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.35 });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.8), mat);
  topBar.position.set(-0.46, 0.96, 0);
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.8), mat);
  midBar.position.set(-0.46, 0.56, 0);
  railGroup.add(topBar, midBar);
  for (const pz of [-1.2, 0, 1.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), mat);
    post.position.set(-0.46, 0.5, pz);
    railGroup.add(post);
  }
  root.add(railGroup);

  return {
    update: (action, anchors, propColor) => {
      railGroup.visible = action === 'duo_rail_lean';
      if (!railGroup.visible) return;
      mat.color.set(propColor || '#475569');
      railGroup.position.set(anchors.actorOrigin.x, anchors.sidewalkY, 0);
    },
    dispose: () => disposeObject3D(railGroup),
  };
}
