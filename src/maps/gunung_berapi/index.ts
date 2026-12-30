import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const gunungBerapiMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'gunung_berapi',
  order: 11,
  preset: {
    id: 'gunung_berapi',
    name: 'Gunung Berapi & Lava',
    description: 'Kawah gunung berapi dengan sungai lava menyala, jembatan batu, cover batu tajam, dan arena Boss Raksasa dramatis.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#292524',
    groundTint: '#3b332f',
    accentColor: '#9a3412',
    skyTop: '#450a0a',
    skyHorizon: '#ea580c',
    fogDensity: 0.0029,
    waterLevel: -0.5,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    // Winding glowing lava river carving horizontally across z ~ -16
    const riverCenter = -16 + Math.sin(x * 0.055) * 9;
    const distToRiver = Math.abs(z - riverCenter);
    if (distToRiver < 7.5 && Math.abs(x) < size * 0.44) {
      return { height: -2.1, paint: 2 };
    }
    // Raised crater rim around the outer arena for dramatic silhouettes
    const rimStart = size * 0.24;
    const rim = Math.max(0, (dist - rimStart) / (size * 0.23));
    const ridgeNoise =
      Math.sin(x * 0.048) * Math.cos(z * 0.046) * 6.5 +
      Math.cos((x - z) * 0.032) * 3.8;
    const craterHeight = rim * rim * (14 + Math.max(0, ridgeNoise));
    // Slight volcanic center mound behind the bridge
    const bankLift = distToRiver < 12 ? 0.65 : 0;
    const paint = Math.abs(x) < 4.5 && Math.abs(z) < 38 ? 4 : distToRiver < 13 ? 2 : 5;
    return { height: Math.max(-2.1, craterHeight + bankLift), paint };
  },
  buildObjects() {
    const list = [
      spawnObj('suv_offroad', { x: 0, y: 0, z: 12 }, {
        id: 'lava_main_suv',
        name: 'SUV Magma Utama',
        isMainVehicle: true,
        color: '#f97316',
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 14 },
          { x: 0, y: 0, z: -38 },
          { x: 24, y: 0, z: -38 },
          { x: 24, y: 0, z: 14 },
        ],
      }),
      spawnObj('gank_motor', { x: -12, y: 0, z: 4 }, {
        id: 'lava_gank_1',
        color: '#dc2626',
      }),
      spawnObj('gank_motor', { x: 12, y: 0, z: 6 }, {
        id: 'lava_gank_2',
        color: '#ea580c',
      }),
      spawnObj('monster_titan', { x: 0, y: 0, z: -48 }, {
        id: 'lava_boss_1',
        name: 'Titan Lava',
        color: '#b91c1c',
        scale: 1.5,
      }),
      spawnObj('roblox_avatar', { x: -14, y: 0, z: -32 }, {
        id: 'lava_hero_1',
        color: '#facc15',
      }),
      spawnObj('roblox_avatar', { x: 14, y: 0, z: -32 }, {
        id: 'lava_hero_2',
        color: '#ef4444',
      }),
      spawnObj('bridge', { x: 0, y: 0.4, z: -16 }, {
        name: 'Jembatan Lava',
        scale: 1.35,
      }),
      spawnObj('bridge', { x: 24, y: 0.4, z: -10 }, {
        name: 'Jembatan Timur',
        scale: 1.25,
      }),
      spawnObj('ramp', { x: -18, y: 0, z: -4 }, { color: '#7c2d12' }),
      spawnObj('road_strip', { x: 0, y: 0, z: 12 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 0 }),
      spawnObj('rock_cluster', { x: -16, y: 0, z: 14 }, { scale: 1.6, color: '#44403c' }),
      spawnObj('rock_cluster', { x: 18, y: 0, z: 12 }, { scale: 1.8, color: '#57534e' }),
      spawnObj('rock_cluster', { x: -24, y: 0, z: -36 }, { scale: 2.1, color: '#292524' }),
      spawnObj('rock_cluster', { x: 26, y: 0, z: -38 }, { scale: 2.0, color: '#44403c' }),
      spawnObj('rock_cluster', { x: -34, y: 0, z: -8 }, { scale: 2.4, color: '#1c1917' }),
      spawnObj('rock_cluster', { x: 34, y: 0, z: -22 }, { scale: 2.3, color: '#292524' }),
      spawnObj('street_lamp', { x: -5, y: 0, z: -6 }),
      spawnObj('street_lamp', { x: 5, y: 0, z: -6 }, { rotationY: Math.PI }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -28 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 409, { x: 0, z: 4, rotationY: 0 }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default gunungBerapiMap;
