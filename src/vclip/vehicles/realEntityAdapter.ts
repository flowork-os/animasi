import * as THREE from 'three';
import { ENTITY_MANIFESTS } from '../../entities/registry.generated.ts';
import { buildSceneObjectRig } from '../../engine/models.ts';
import type { SceneObject } from '../../sim/types.ts';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipVehicleRef } from './buildVehicle.ts';

export interface VClipRealEntityVehicleRef extends VClipVehicleRef {
  entityId: string;
  propellers: THREE.Object3D[];
  applyPaint: (hex: string) => void;
}

/**
 * Adapts any real entity from `src/entities/` (21+ vehicles, aircraft, watercraft, tanks)
 * into a `VClipVehicleRef`, auto-grounding tires at y=0 and placing the door sponsor decal
 * flush on the camera-facing `-X` flank.
 */
export function createRealEntityVehicleRef(entityId: string, initialColor: string): VClipRealEntityVehicleRef | null {
  const manifest = ENTITY_MANIFESTS[entityId];
  if (!manifest) return null;

  const cat = manifest.category === 'aircraft' ? 'pesawat' : manifest.category === 'animal' ? 'hewan' : manifest.category === 'character' ? 'karakter' : manifest.category === 'trailer' ? 'trailer' : 'kendaraan';
  const sceneObj: SceneObject = {
    id: `vclip_veh_${entityId}`,
    assetId: entityId,
    name: manifest.name,
    category: cat,
    kind: manifest.category === 'aircraft' ? 'aircraft' : manifest.category === 'animal' ? 'animal' : manifest.category === 'character' ? 'character' : 'vehicle',
    position: { x: 0, y: 0, z: 0 },
    rotationY: Math.PI,
    scale: 1,
    color: initialColor || manifest.defaultColor,
    halfExtents: manifest.halfExtents ?? { x: 1, y: 0.8, z: 2 },
    isSolid: true,
    physicsMode: 'dynamic',
    interaction: manifest.category === 'aircraft' ? 'aircraft' : manifest.category === 'animal' ? 'animal' : 'vehicle',
    mass: 1200,
    maxSpeed: 20,
    motionPreset: 'idle',
    waypointIds: [],
    tags: ['vclip'],
  };

  const rig = buildSceneObjectRig(sceneObj);
  const group = new THREE.Group();
  group.name = `vclip_real_entity_${entityId}`;
  group.add(rig.root);

  // Measure bounds so oversized trucks/aircraft fit the MV shot framing cleanly
  group.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(rig.root);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const maxLen = Math.max(rawSize.x, rawSize.z, 0.5);
  const targetMaxLen = manifest.category === 'aircraft' ? 5.2 : 4.7;
  const fitScale = Math.min(1.18, targetMaxLen / maxLen);
  rig.root.scale.setScalar(fitScale);
  group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(rig.root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Center X/Z and place bottom flush at y=0
  rig.root.position.set(-center.x, -box.min.y, -center.z);
  group.updateMatrixWorld(true);

  const seatAnchor = new THREE.Group();
  seatAnchor.position.set(-size.x * 0.16, Math.max(0.55, size.y * 0.42), size.z * 0.06);
  const passengerAnchor = new THREE.Group();
  passengerAnchor.position.set(size.x * 0.16, Math.max(0.55, size.y * 0.42), size.z * 0.06);
  group.add(seatAnchor, passengerAnchor);

  const dummyBodyMat = rig.paintMaterials[0] ?? new THREE.MeshStandardMaterial({ color: initialColor });
  const wheelMeshes: THREE.Mesh[] = rig.wheels.filter((w): w is THREE.Mesh => (w as THREE.Mesh).isMesh);
  const allWheels = rig.wheels;
  const props = rig.propellers;

  const applyPaint = (hex: string) => {
    for (const m of rig.paintMaterials) m.color.set(hex);
  };

  // Monkey-patch spin support via wheels array proxy? Better: expose spin helper on swapHost
  void wheelMeshes;

  const dispose = () => {
    disposeObject3D(group);
    if (!rig.paintMaterials[0]) dummyBodyMat.dispose();
  };

  return {
    entityId,
    group,
    bodyMat: dummyBodyMat,
    wheels: allWheels as THREE.Mesh[],
    propellers: props,
    seatAnchor,
    passengerAnchor,
    doorAnchorX: -(size.x * 0.5 + 0.03),
    doorAnchorY: Math.max(0.45, Math.min(1.15, size.y * 0.42)),
    hideActorsInVehicle: true,
    applyPaint,
    dispose,
  };
}
