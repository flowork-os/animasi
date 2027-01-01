import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createMuscleClassicVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.98, lowerH: 0.48, lowerL: 4.68, lowerY: 0.58,
    hoodH: 0.15, hoodL: 1.72, hoodZ: 1.38,
    roofW: 1.58, roofL: 1.6, roofY: 1.62, roofZ: -0.34,
    wheelR: 0.35, wheelX: 0.96, wheelZ: 1.46,
    seatY: 0.54, seatZ: -0.28,
  });
