import type { VClipVehicleId } from '../../sim/vclip/types.ts';
import type { VClipVehicleRef } from './buildVehicle.ts';
import { createCampervanVehicle } from './campervan/index.ts';
import { createConvertibleVehicle } from './convertible/index.ts';
import { createCoupeVehicle } from './coupe/index.ts';
import { createHatchbackVehicle } from './hatchback/index.ts';
import { createKeiCarVehicle } from './kei_car/index.ts';
import { createMuscleClassicVehicle } from './muscle_classic/index.ts';
import { createPickupRetroVehicle } from './pickup_retro/index.ts';
import { createSedanVehicle } from './sedan/index.ts';
import { createSuvVehicle } from './suv/index.ts';
import { createVanVehicle } from './van/index.ts';
import { createWagonVehicle } from './wagon/index.ts';

const VEHICLE_FACTORIES: Record<VClipVehicleId, (color: string) => VClipVehicleRef> = {
  sedan: createSedanVehicle,
  coupe: createCoupeVehicle,
  suv: createSuvVehicle,
  van: createVanVehicle,
  convertible: createConvertibleVehicle,
  hatchback: createHatchbackVehicle,
  pickup_retro: createPickupRetroVehicle,
  muscle_classic: createMuscleClassicVehicle,
  wagon: createWagonVehicle,
  campervan: createCampervanVehicle,
  kei_car: createKeiCarVehicle,
};

export function createVehiclePlugin(vehicleId: VClipVehicleId | undefined, color: string): VClipVehicleRef {
  const fn = VEHICLE_FACTORIES[vehicleId ?? 'sedan'] ?? createSedanVehicle;
  return fn(color);
}

export type { VClipVehicleRef };
