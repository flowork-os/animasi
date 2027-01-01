import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createKeiCarVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.62, lowerH: 0.58, lowerL: 3.42, lowerY: 0.58,
    hoodH: 0.07, hoodL: 0.62, hoodZ: 1.24,
    roofW: 1.48, roofL: 2.18, roofY: 1.78, roofZ: -0.24,
    wheelR: 0.3, wheelX: 0.78, wheelZ: 1.12,
    seatY: 0.58, seatZ: -0.02,
  });
