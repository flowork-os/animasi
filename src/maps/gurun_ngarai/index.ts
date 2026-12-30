import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const gurunNgaraiMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'gurun_ngarai',
  order: 13,
  preset: {
    id: 'gurun_ngarai',
    name: 'Gurun Ngarai & Tambang',
    description: 'Tebing merah ala Grand Canyon dengan jembatan ngarai, area tambang batu, dan jalur konvoi truk dump.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#c2703d',
    groundTint: '#d98c54',
    accentColor: '#92400e',
    skyTop: '#0284c7',
    skyHorizon: '#fed7aa',
    fogDensity: 0.0023,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    // Grand Canyon stepped mesas around the perimeter
    const edgeStart = size * 0.24;
    const mesa = Math.max(0, (dist - edgeStart) / (size * 0.22));
    const ridge = Math.sin(x * 0.042) * Math.cos(z * 0.039) * 5.0 + Math.cos(x * 0.028 + z * 0.022) * 3.2;
    const stepped = Math.floor(Math.max(0, mesa * mesa * 15 + ridge * 0.6) / 2.2) * 2.2;
    // Flat mining corridor along Z axis
    const onHaulRoad = Math.abs(x) < 6 && Math.abs(z) < 42;
    const paint = onHaulRoad ? 5 : dist < size * 0.22 ? 3 : 2;
    return { height: onHaulRoad ? 0 : Math.max(0, stepped * (mesa > 0.02 ? 1 : 0)), paint };
  },
  buildObjects() {
    const list = [
      spawnObj('dump_truck', { x: 0, y: 0, z: 12 }, {
        id: 'canyon_main_dump',
        name: 'Truk Tambang Utama',
        isMainVehicle: true,
        color: '#f59e0b',
        waypoints: [
          { x: 0, y: 0, z: 18 },
          { x: 0, y: 0, z: -30 },
          { x: 26, y: 0, z: -30 },
          { x: 26, y: 0, z: 18 },
        ],
      }),
      spawnObj('heavy_tractor', { x: -12, y: 0, z: 2 }, {
        id: 'canyon_tractor_1',
        name: 'Traktor Tambang',
        color: '#eab308',
      }),
      spawnObj('suv_offroad', { x: 12, y: 0, z: 6 }, {
        id: 'canyon_suv_1',
        color: '#dc2626',
      }),
      spawnObj('cargo_truck', { x: -18, y: 0, z: -18 }, {
        id: 'canyon_cargo_1',
        color: '#ea580c',
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -30 }),
      spawnObj('bridge', { x: 0, y: 0, z: -16 }, { scale: 1.25 }),
      spawnObj('ramp', { x: 16, y: 0, z: -10 }, { color: '#b45309' }),
      spawnObj('rock_cluster', { x: -20, y: 0, z: -4 }, { scale: 2.0, color: '#9a3412' }),
      spawnObj('rock_cluster', { x: 22, y: 0, z: -2 }, { scale: 2.2, color: '#b45309' }),
      spawnObj('rock_cluster', { x: -28, y: 0, z: -26 }, { scale: 2.6, color: '#7c2d12' }),
      spawnObj('rock_cluster', { x: 30, y: 0, z: -28 }, { scale: 2.5, color: '#9a3412' }),
      spawnObj('rock_cluster', { x: 24, y: 0, z: 24 }, { scale: 1.9, color: '#c2410c' }),
      spawnObj('barrier', { x: -6, y: 0, z: -24 }, { rotationY: Math.PI / 2 }),
      spawnObj('barrier', { x: 6, y: 0, z: -24 }, { rotationY: Math.PI / 2 }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -34 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 613, { x: 0, z: -8, rotationY: 0 }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default gurunNgaraiMap;
