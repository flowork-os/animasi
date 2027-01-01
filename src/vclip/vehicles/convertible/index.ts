import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createConvertibleVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 1.9, lowerH: 0.46, lowerL: 4.38, lowerY: 0.56,
    hoodH: 0.11, hoodL: 1.5, hoodZ: 1.32,
    roofW: 1.56, roofL: 1.58, roofY: 1.52, roofZ: -0.22,
    wheelR: 0.34, wheelX: 0.92, wheelZ: 1.38,
    seatY: 0.55, seatZ: -0.2,
    openTop: true,
  });
