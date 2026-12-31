import * as THREE from 'three';
import { createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { getCustomQuizImageUrl } from '../customQuizStore.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';
import { createCustomImageStand, type CustomImageStandHandle } from '../shadowQuizCustomPlane.ts';

export interface MountedQuizModel {
  rig: ModelRig | null;
  customStand: CustomImageStandHandle | null;
  savedMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]>;
  mount: THREE.Group;
}

export function mountQuizActor(
  spec: TourMomentSpec,
  targetSpan: number,
  initialSilhouette: boolean,
  silhouetteMat: THREE.MeshBasicMaterial,
): MountedQuizModel {
  const mount = new THREE.Group();
  const savedMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  let rig: ModelRig | null = null;
  let customStand: CustomImageStandHandle | null = null;

  if (spec.customItemId) {
    const imgUrl = getCustomQuizImageUrl(spec.customItemId);
    customStand = createCustomImageStand(imgUrl, spec.accentColor ?? '#fbbf24');
    customStand.setSilhouetteMode(initialSilhouette);
    mount.add(customStand.group);
    return { rig, customStand, savedMaterials, mount };
  }

  const assetId = spec.targetAssetId;
  if (assetId) {
    const sceneObj = createSceneObjectFromCatalog(assetId, { x: 0, y: 0, z: 0 });
    if (sceneObj) {
      rig = buildSceneObjectRig(sceneObj);
      rig.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rig.root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxSpan = Math.max(size.x, size.y, size.z, 0.5);
      const fitScale = Math.max(0.45, Math.min(4.8, targetSpan / maxSpan));
      rig.root.scale.setScalar(fitScale);
      rig.root.position.set(-center.x * fitScale, -box.min.y * fitScale, -center.z * fitScale);
      rig.root.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          savedMaterials.set(mesh, mesh.material);
          if (initialSilhouette) mesh.material = silhouetteMat;
        }
      });
      mount.add(rig.root);
    }
  }
  return { rig, customStand, savedMaterials, mount };
}

export function disposeStageOnly(
  group: THREE.Group,
  textures: THREE.CanvasTexture[],
  actor: MountedQuizModel,
  stageOwnedRoot: THREE.Object3D[],
): void {
  actor.savedMaterials.forEach((origMat, mesh) => {
    mesh.material = origMat;
  });
  actor.savedMaterials.clear();
  if (actor.rig) {
    actor.mount.remove(actor.rig.root);
    actor.rig = null;
  }
  if (actor.customStand) {
    actor.mount.remove(actor.customStand.group);
    actor.customStand.dispose();
    actor.customStand = null;
  }
  textures.forEach((t) => t.dispose());
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  for (const node of stageOwnedRoot) {
    node.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!seenGeo.has(obj.geometry)) {
          seenGeo.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!seenMat.has(m)) {
            seenMat.add(m);
            m.dispose();
          }
        }
      }
    });
  }
  group.clear();
}
