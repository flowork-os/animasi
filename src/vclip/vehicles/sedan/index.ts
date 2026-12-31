import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createSedanVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.84, lowerH: 0.56, lowerL: 4.18, lowerY: 0.62,
    hoodH: 0.12, hoodL: 1.28, hoodZ: 1.32,
    roofW: 1.56, roofL: 1.82, roofY: 1.66, roofZ: -0.18,
    wheelR: 0.34, wheelX: 0.9, wheelZ: 1.32,
    seatY: 0.12, seatZ: -0.14,
  });
