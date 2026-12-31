import type { VClipVehicleId } from '../../sim/vclip/types.ts';
import type { VClipVehicleRef } from './buildVehicle.ts';
import { createCoupeVehicle } from './coupe/index.ts';
import { createSedanVehicle } from './sedan/index.ts';
import { createSuvVehicle } from './suv/index.ts';
import { createVanVehicle } from './van/index.ts';

const VEHICLE_FACTORIES: Record<VClipVehicleId, (color: string) => VClipVehicleRef> = {
  sedan: createSedanVehicle,
  coupe: createCoupeVehicle,
  suv: createSuvVehicle,
  van: createVanVehicle,
};

export function createVehiclePlugin(vehicleId: VClipVehicleId | undefined, color: string): VClipVehicleRef {
  const fn = VEHICLE_FACTORIES[vehicleId ?? 'sedan'] ?? createSedanVehicle;
  return fn(color);
}

export type { VClipVehicleRef };
