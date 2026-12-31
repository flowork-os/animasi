import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createSuvVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.96, lowerH: 0.72, lowerL: 4.45, lowerY: 0.76,
    hoodH: 0.14, hoodL: 1.22, hoodZ: 1.5,
    roofW: 1.72, roofL: 2.38, roofY: 1.94, roofZ: -0.3,
    wheelR: 0.4, wheelX: 0.96, wheelZ: 1.42,
    seatY: 0.28, seatZ: -0.14,
  });
