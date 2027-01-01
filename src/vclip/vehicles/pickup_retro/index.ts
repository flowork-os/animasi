import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createPickupRetroVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.98, lowerH: 0.62, lowerL: 4.78, lowerY: 0.72,
    hoodH: 0.14, hoodL: 1.4, hoodZ: 1.58,
    roofW: 1.68, roofL: 1.52, roofY: 1.92, roofZ: 0.24,
    wheelR: 0.38, wheelX: 0.96, wheelZ: 1.54,
    seatY: 0.7, seatZ: 0.22,
  });
