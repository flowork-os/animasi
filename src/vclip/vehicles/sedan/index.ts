import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createSedanVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.86, lowerH: 0.54, lowerL: 4.32, lowerY: 0.62,
    hoodH: 0.1, hoodL: 1.28, hoodZ: 1.38,
    roofW: 1.58, roofL: 1.9, roofY: 1.72, roofZ: -0.18,
    wheelR: 0.35, wheelX: 0.9, wheelZ: 1.36,
    seatY: 0.6, seatZ: -0.14,
  });
