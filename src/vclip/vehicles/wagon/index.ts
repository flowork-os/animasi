import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createWagonVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.88, lowerH: 0.56, lowerL: 4.62, lowerY: 0.62,
    hoodH: 0.1, hoodL: 1.22, hoodZ: 1.48,
    roofW: 1.62, roofL: 2.74, roofY: 1.72, roofZ: -0.42,
    wheelR: 0.34, wheelX: 0.9, wheelZ: 1.46,
    seatY: 0.6, seatZ: -0.08,
  });
