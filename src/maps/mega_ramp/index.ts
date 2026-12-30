import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, RAINBOW_HEX, spawnObj } from '../shared.ts';

const megaRampMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'mega_ramp',
  order: 17,
  preset: {
    id: 'mega_ramp',
    name: 'Mega Ramp Pelangi',
    description: 'Arena stunt warna-warni penuh tanjakan lompat raksasa, domino, trampolin, dan bola raksasa untuk Shorts satisfying.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#38bdf8',
    groundTint: '#60a5fa',
    accentColor: '#f472b6',
    skyTop: '#2563eb',
    skyHorizon: '#fde68a',
    fogDensity: 0.002,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const rim = Math.max(0, (dist - size * 0.36) / (size * 0.16));
    const height = rim * rim * 2.5;
    const onRunway = Math.abs(x) < 8 && z > -55 && z < 40;
    return { height, paint: onRunway ? 4 : 0 };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 20 }, {
        id: 'mega_main_sport',
        name: 'Sport Stunt Utama',
        isMainVehicle: true,
        color: '#ec4899',
        waypoints: [
          { x: 0, y: 0, z: 24 },
          { x: 0, y: 0, z: -44 },
          { x: 24, y: 0, z: -44 },
          { x: 24, y: 0, z: 20 },
        ],
      }),
      spawnObj('dump_truck', { x: -12, y: 0, z: 16 }, {
        id: 'mega_truck_1',
        color: '#facc15',
      }),
      spawnObj('suv_offroad', { x: 12, y: 0, z: 16 }, {
        id: 'mega_suv_1',
        color: '#22c55e',
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 20 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 8 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -4 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -16 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -28 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -40 }),
      // Giant rainbow mega ramps along the stunt lanes
      spawnObj('ramp', { x: 0, y: 0, z: 0 }, { color: RAINBOW_HEX[0], scale: 1.55 }),
      spawnObj('ramp', { x: -16, y: 0, z: -4 }, { color: RAINBOW_HEX[2], scale: 1.4 }),
      spawnObj('ramp', { x: 16, y: 0, z: -4 }, { color: RAINBOW_HEX[4], scale: 1.4 }),
      spawnObj('ramp', { x: 0, y: 0, z: -26 }, { color: RAINBOW_HEX[6], scale: 1.65 }),
      // Trampolines & ring gates
      spawnObj('trampoline', { x: -10, y: 0, z: -16 }, { color: '#ec4899' }),
      spawnObj('trampoline', { x: 10, y: 0, z: -16 }, { color: '#06b6d4' }),
      spawnObj('ring_gate', { x: 0, y: 10, z: -12 }, { color: '#facc15' }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -38 }, { color: '#ec4899' }),
      // Giant satisfying bowling-style balls & domino run
      spawnObj('physics_ball', { x: -6, y: 0, z: -20 }, { color: '#ef4444', scale: 2.2 }),
      spawnObj('physics_ball', { x: 6, y: 0, z: -20 }, { color: '#facc15', scale: 2.2 }),
      spawnObj('physics_ball', { x: 0, y: 0, z: -34 }, { color: '#22c55e', scale: 2.5 }),
      spawnObj('domino_block', { x: -14, y: 0, z: -22 }, { color: RAINBOW_HEX[0] }),
      spawnObj('domino_block', { x: -14, y: 0, z: -25 }, { color: RAINBOW_HEX[1] }),
      spawnObj('domino_block', { x: -14, y: 0, z: -28 }, { color: RAINBOW_HEX[2] }),
      spawnObj('domino_block', { x: -14, y: 0, z: -31 }, { color: RAINBOW_HEX[3] }),
      spawnObj('domino_block', { x: 14, y: 0, z: -22 }, { color: RAINBOW_HEX[4] }),
      spawnObj('domino_block', { x: 14, y: 0, z: -25 }, { color: RAINBOW_HEX[5] }),
      spawnObj('domino_block', { x: 14, y: 0, z: -28 }, { color: RAINBOW_HEX[6] }),
      spawnObj('domino_block', { x: 14, y: 0, z: -31 }, { color: RAINBOW_HEX[7] }),
      spawnObj('hot_air_balloon', { x: -20, y: 20, z: -34 }, { color: '#ec4899' }),
      spawnObj('hot_air_balloon', { x: 20, y: 22, z: -30 }, { color: '#facc15' }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 1021, { x: 0, z: -12, rotationY: 0 });
  },
};

export default megaRampMap;
