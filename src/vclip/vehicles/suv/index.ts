import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createSuvVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.98, lowerH: 0.64, lowerL: 4.5, lowerY: 0.72,
    hoodH: 0.12, hoodL: 1.24, hoodZ: 1.52,
    roofW: 1.72, roofL: 2.38, roofY: 1.9, roofZ: -0.3,
    wheelR: 0.4, wheelX: 0.96, wheelZ: 1.42,
    seatY: 0.68, seatZ: -0.14,
  });
