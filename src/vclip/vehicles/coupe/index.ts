import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createCoupeVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.92, lowerH: 0.48, lowerL: 4.35, lowerY: 0.52,
    hoodH: 0.14, hoodL: 1.62, hoodZ: 1.26,
    roofW: 1.48, roofL: 1.48, roofY: 1.48, roofZ: -0.34,
    wheelR: 0.33, wheelX: 0.93, wheelZ: 1.38,
    seatY: 0.04, seatZ: -0.26,
  });
