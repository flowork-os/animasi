import * as THREE from 'three';
import { ENTITY_MANIFESTS } from '../../entities/registry.generated.ts';
import { buildSceneObjectRig, type ModelRig } from '../../engine/models.ts';
import type { SceneObject } from '../../sim/types.ts';
import { isAirborneCameoEntity } from '../../sim/vclip/worldCatalog.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface VClipCameoHost {
  update: (entityId: string | undefined, timeSec: number, visible: boolean) => void;
  dispose: () => void;
}

/**
 * Mounts an optional real entity cameo from `src/entities/` in the background of the MV
 * (gliding bird/helicopter/plane overhead, or parked vehicle/animal beside the promenade).
 */
export function createVClipCameoHost(scene: THREE.Scene): VClipCameoHost {
  let activeId = '';
  let rig: ModelRig | null = null;
  let airborne = false;

  const clear = () => {
    if (rig) {
      scene.remove(rig.root);
      disposeObject3D(rig.root);
      rig = null;
    }
    activeId = '';
    airborne = false;
  };

  const mount = (entityId: string) => {
    clear();
    const manifest = ENTITY_MANIFESTS[entityId];
    if (!manifest) return;
    const cat = manifest.category === 'aircraft' ? 'pesawat' : manifest.category === 'animal' ? 'hewan' : manifest.category === 'character' ? 'karakter' : manifest.category === 'trailer' ? 'trailer' : 'kendaraan';
    const obj: SceneObject = {
      id: `vclip_cameo_${entityId}`,
      assetId: entityId,
      name: manifest.name,
      category: cat,
      kind: manifest.category === 'aircraft' ? 'aircraft' : manifest.category === 'animal' ? 'animal' : manifest.category === 'character' ? 'character' : 'vehicle',
      position: { x: 0, y: 0, z: 0 },
      rotationY: 0,
      scale: 1,
      color: manifest.defaultColor,
      halfExtents: manifest.halfExtents ?? { x: 0.6, y: 0.6, z: 0.6 },
      isSolid: false,
      physicsMode: 'static',
      interaction: 'decor',
      mass: 100,
      maxSpeed: 0,
      motionPreset: 'idle',
      waypointIds: [],
      tags: ['vclip_cameo'],
    };
    const built = buildSceneObjectRig(obj);
    airborne = isAirborneCameoEntity(entityId);

    built.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(built.root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.25);
    const targetDim = airborne
      ? (manifest.category === 'aircraft' ? 3.8 : 0.9)
      : (manifest.category === 'vehicle' ? 3.6 : 1.15);
    const s = Math.min(1.6, targetDim / maxDim);
    built.root.scale.setScalar(s);
    built.root.position.y = -box.min.y * s;

    rig = built;
    activeId = entityId;
    scene.add(rig.root);
  };

  const update = (entityId: string | undefined, timeSec: number, visible: boolean) => {
    const clean = entityId?.trim() ?? '';
    if (!clean || !visible) {
      if (rig) rig.root.visible = false;
      return;
    }
    if (activeId !== clean) mount(clean);
    if (!rig) return;
    rig.root.visible = true;

    if (airborne) {
      const zTravel = ((timeSec * 3.2) % 30) - 15;
      rig.root.position.set(7.5 + Math.sin(timeSec * 0.45) * 1.6, 4.4 + Math.sin(timeSec * 1.4) * 0.28, -zTravel);
      rig.root.rotation.set(0.05, Math.PI, Math.sin(timeSec * 0.8) * 0.08);
      for (const p of rig.propellers) p.rotation.y = timeSec * 20;
    } else {
      rig.root.position.set(3.25, 0.08 + Math.abs(Math.sin(timeSec * 2.1)) * 0.03, -2.6);
      rig.root.rotation.set(0, -Math.PI * 0.58 + Math.sin(timeSec * 0.55) * 0.08, 0);
    }
  };

  return { update, dispose: clear };
}
