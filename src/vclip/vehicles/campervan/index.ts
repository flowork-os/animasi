import { buildVehicleFromSpec } from '../buildVehicle.ts';

export const createCampervanVehicle = (color: string) =>
  buildVehicleFromSpec(color, {
    lowerW: 2.02, lowerH: 0.72, lowerL: 4.92, lowerY: 0.76,
    hoodH: 0.08, hoodL: 0.54, hoodZ: 2.12,
    roofW: 1.88, roofL: 3.68, roofY: 2.18, roofZ: -0.26,
    wheelR: 0.38, wheelX: 0.98, wheelZ: 1.58,
    seatY: 0.72, seatZ: 0.44,
  });
