import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createVanVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.96, lowerH: 0.66, lowerL: 4.54, lowerY: 0.7,
    hoodH: 0.08, hoodL: 0.48, hoodZ: 1.98,
    roofW: 1.82, roofL: 3.18, roofY: 1.98, roofZ: -0.22,
    wheelR: 0.36, wheelX: 0.94, wheelZ: 1.48,
    seatY: 0.66, seatZ: 0.28,
  });
