import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createHatchbackVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.78, lowerH: 0.54, lowerL: 3.92, lowerY: 0.6,
    hoodH: 0.09, hoodL: 0.92, hoodZ: 1.36,
    roofW: 1.54, roofL: 2.1, roofY: 1.68, roofZ: -0.28,
    wheelR: 0.32, wheelX: 0.86, wheelZ: 1.24,
    seatY: 0.58, seatZ: -0.1,
  });
