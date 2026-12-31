import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createCoupeVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.92, lowerH: 0.48, lowerL: 4.42, lowerY: 0.56,
    hoodH: 0.12, hoodL: 1.54, hoodZ: 1.32,
    roofW: 1.52, roofL: 1.62, roofY: 1.64, roofZ: -0.26,
    wheelR: 0.34, wheelX: 0.93, wheelZ: 1.4,
    seatY: 0.54, seatZ: -0.22,
  });
