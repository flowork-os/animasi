import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const tamanDinoMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'taman_dino',
  order: 16,
  preset: {
    id: 'taman_dino',
    name: 'Taman Dino Prasejarah',
    description: 'Hutan prasejarah lebat dengan sungai oasis, batu besar, titan raksasa, dan ekspedisi SUV off-road.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#3f7a38',
    groundTint: '#4f8f45',
    accentColor: '#15803d',
    skyTop: '#0e7490',
    skyHorizon: '#bbf7d0',
    fogDensity: 0.0027,
    waterLevel: -0.45,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    // Winding jungle oasis river on the east side
    const river = Math.hypot(x - 28, z + 12) < 17 ? -1.4 : 0;
    const edge = Math.max(0, (dist - size * 0.26) / (size * 0.22));
    const hills = Math.sin(x * 0.045) * Math.cos(z * 0.042) * 4.5 + 3.2;
    const height = Math.max(-1.6, edge * edge * hills * 1.9 + river);
    const paint = Math.abs(x) < 4.5 && Math.abs(z) < 40 ? 2 : river < 0 ? 3 : 1;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('suv_offroad', { x: 0, y: 0, z: 12 }, {
        id: 'dino_main_suv',
        name: 'SUV Ekspedisi Dino',
        isMainVehicle: true,
        color: '#22c55e',
        waypoints: [
          { x: 0, y: 0, z: 16 },
          { x: 0, y: 0, z: -28 },
          { x: 22, y: 0, z: -28 },
          { x: 22, y: 0, z: 14 },
        ],
      }),
      spawnObj('monster_titan', { x: -16, y: 0, z: -24 }, {
        id: 'dino_rex_1',
        name: 'Titan T-Rex',
        color: '#16a34a',
        scale: 1.45,
      }),
      spawnObj('monster_titan', { x: 18, y: 0, z: -38 }, {
        id: 'dino_rex_2',
        name: 'Titan Raptor',
        color: '#ea580c',
        scale: 1.1,
      }),
      spawnObj('helicopter', { x: -18, y: 16, z: -30 }, {
        id: 'dino_heli',
        color: '#facc15',
      }),
      spawnObj('bridge', { x: 22, y: 0, z: -12 }, { name: 'Jembatan Oasis', scale: 1.25 }),
      spawnObj('pine_tree', { x: -18, y: 0, z: -4 }, { scale: 1.75 }),
      spawnObj('pine_tree', { x: -24, y: 0, z: 8 }, { scale: 1.65 }),
      spawnObj('oak_tree', { x: 16, y: 0, z: 12 }, { scale: 1.6 }),
      spawnObj('oak_tree', { x: -28, y: 0, z: -18 }, { scale: 1.8 }),
      spawnObj('oak_tree', { x: 28, y: 0, z: -34 }, { scale: 1.7 }),
      spawnObj('rock_cluster', { x: -12, y: 0, z: 12 }, { scale: 1.7, color: '#57534e' }),
      spawnObj('rock_cluster', { x: 14, y: 0, z: -4 }, { scale: 1.5, color: '#78716c' }),
      spawnObj('rock_cluster', { x: -22, y: 0, z: -32 }, { scale: 2.1, color: '#44403c' }),
      spawnObj('horse', { x: -8, y: 0, z: -8 }, { scale: 1.35 }),
      spawnObj('cow', { x: 10, y: 0, z: 4 }, { scale: 1.25 }),
      spawnObj('ramp', { x: 8, y: 0, z: -18 }, { color: '#65a30d' }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -30 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 919, { x: 0, z: -12, rotationY: 0 }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default tamanDinoMap;
