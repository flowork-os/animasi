import * as THREE from 'three';
import type { VClipVehicleId } from '../../sim/vclip/types.ts';
import { createVehiclePlugin, type VClipVehicleRef } from './index.ts';
import { createRealEntityVehicleRef, type VClipRealEntityVehicleRef } from './realEntityAdapter.ts';

export interface VClipVehicleSwapHost {
  getActive: () => VClipVehicleRef;
  ensureVehicle: (
    builtinId: VClipVehicleId,
    entityId: string | undefined,
    carColor: string,
    origin: { x: number; y: number; z: number },
    detachActors?: () => void,
  ) => VClipVehicleRef;
  animate: (timeSec: number, isCar: boolean, scrollZ?: number) => void;
  dispose: () => void;
}

/**
 * Manages swapping between lightweight built-in VClip vehicles (`sedan`/`coupe`/`suv`/`van`)
 * and real repository entities (`supercar_svj`, `suv_g63`, `helicopter`, etc.) cleanly.
 */
export function createVClipVehicleSwapHost(
  scene: THREE.Scene,
  initialOrigin: { x: number; y: number; z: number },
): VClipVehicleSwapHost {
  let activeKey = 'builtin:sedan';
  let vehicle: VClipVehicleRef = createVehiclePlugin('sedan', '#374151');
  let realRef: VClipRealEntityVehicleRef | null = null;
  vehicle.group.position.set(initialOrigin.x, initialOrigin.y, initialOrigin.z);
  scene.add(vehicle.group);

  const ensureVehicle = (
    builtinId: VClipVehicleId,
    entityId: string | undefined,
    carColor: string,
    origin: { x: number; y: number; z: number },
    detachActors?: () => void,
  ): VClipVehicleRef => {
    const cleanEntity = entityId && entityId.trim() ? entityId.trim() : '';
    const desiredKey = cleanEntity ? `entity:${cleanEntity}` : `builtin:${builtinId}`;

    if (activeKey !== desiredKey) {
      detachActors?.();
      scene.remove(vehicle.group);
      vehicle.dispose();
      realRef = null;
      if (cleanEntity) {
        const created = createRealEntityVehicleRef(cleanEntity, carColor);
        if (created) {
          realRef = created;
          vehicle = created;
        } else {
          vehicle = createVehiclePlugin(builtinId, carColor);
        }
      } else {
        vehicle = createVehiclePlugin(builtinId, carColor);
      }
      vehicle.group.position.set(origin.x, origin.y, origin.z);
      scene.add(vehicle.group);
      activeKey = desiredKey;
    }

    if (realRef) realRef.applyPaint(carColor);
    else vehicle.bodyMat.color.set(carColor);

    return vehicle;
  };

  const animate = (timeSec: number, isCar: boolean, scrollZ?: number) => {
    if (!isCar) return;
    const dist = typeof scrollZ === 'number' && scrollZ > 0 ? scrollZ : timeSec * 14.5;
    const wheelAng = dist / 0.35;
    const spin = realRef ? -wheelAng : wheelAng;
    for (const w of vehicle.wheels) {
      w.rotation.x = spin;
    }
    if (realRef) {
      for (const p of realRef.propellers) {
        p.rotation.y = timeSec * 22;
      }
    }
  };

  const dispose = () => {
    scene.remove(vehicle.group);
    vehicle.dispose();
  };

  return {
    getActive: () => vehicle,
    ensureVehicle,
    animate,
    dispose,
  };
}
