import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createVanVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.94, lowerH: 0.76, lowerL: 4.5, lowerY: 0.72,
    hoodH: 0.08, hoodL: 0.45, hoodZ: 1.98,
    roofW: 1.82, roofL: 3.4, roofY: 2.02, roofZ: -0.25,
    wheelR: 0.36, wheelX: 0.94, wheelZ: 1.48,
    seatY: 0.26, seatZ: 0.32,
  });
