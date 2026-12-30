import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const festivalLampionMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'festival_lampion',
  order: 20,
  preset: {
    id: 'festival_lampion',
    name: 'Festival Lampion Malam',
    description:
      'Desa tepi danau malam bermandikan ratusan lampion emas & koral, jembatan kayu, kanal bercahaya, dan arak-arakan malam.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#1a2333',
    groundTint: '#1f293b',
    accentColor: '#f59e0b',
    skyTop: '#040614',
    skyHorizon: '#161130',
    fogDensity: 0.0028,
    waterLevel: -0.65,
    defaultTimeOfDay: 'malam',
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    // Gentle amphitheater hills wrapping the far perimeter
    const rim = Math.max(0, (dist - size * 0.34) / (size * 0.16));
    const ridge = Math.sin(x * 0.045) * Math.cos(z * 0.042) * 1.4;
    let height = rim * rim * 6.5 + Math.max(0, ridge) * Math.min(1, rim + 0.15);

    // Calm reflective central festival canal flowing E-W behind the plaza
    const canalZ = z + 15 + Math.sin(x * 0.045) * 3.5;
    const inCanal = Math.abs(canalZ) < 6.2;
    if (inCanal) {
      height = -2.2;
      return { height, paint: 2 };
    }

    // Wide stone & lantern-lit festival promenade (N-S & lakeside boulevard)
    const onMainAve = Math.abs(x) < 6.2;
    const onLakeWalk = Math.abs(canalZ) < 10.6;
    if (onMainAve || onLakeWalk) {
      return { height: Math.max(0.05, height * 0.15), paint: 4 };
    }

    return { height, paint: 0 };
  },
  buildObjects() {
    const list = [
      // Hero Protagonist: Penjaga Lampion strolling across the festival promenade
      spawnObj('penjaga_lampion', { x: 0, y: 0, z: 4 }, {
        id: 'fest_hero_lampion',
        name: 'Penjaga Lampion Utama',
        isMainVehicle: true,
        color: '#1e3a5f',
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 14 },
          { x: 0, y: 0, z: -32 },
          { x: 22, y: 0, z: -32 },
          { x: 22, y: 0, z: 14 },
        ],
      }),
      // Companion new heroes showcasing natural night motion right in the opening frame!
      spawnObj('siluman_rubah', { x: -4.2, y: 0, z: -1 }, {
        id: 'fest_kitsune',
        name: 'Kitsune Festival',
        color: '#312e81',
        rotationY: 0.25,
      }),
      spawnObj('penjelajah_aurora', { x: 4.5, y: 0, z: 1 }, {
        id: 'fest_aurora',
        name: 'Pengembara Utara',
        color: '#0e7490',
        rotationY: -0.32,
      }),

      // Wooden suspension lantern bridge spanning the glowing canal bank-to-bank
      spawnObj('wobble_bridge', { x: 0, y: 0, z: -15 }, {
        id: 'fest_main_bridge',
        name: 'Jembatan Lampion',
        color: '#b45309',
        rotationY: 0,
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 10 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -2 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -28 }),

      // Warm glowing street-lamp colonnade lining both banks & central avenue
      spawnObj('street_lamp', { x: -6.4, y: 0, z: 10 }, { rotationY: 0 }),
      spawnObj('street_lamp', { x: 6.4, y: 0, z: 10 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6.4, y: 0, z: -4 }, { rotationY: 0 }),
      spawnObj('street_lamp', { x: 6.4, y: 0, z: -4 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6.4, y: 0, z: -26 }, { rotationY: 0 }),
      spawnObj('street_lamp', { x: 6.4, y: 0, z: -26 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -18, y: 0, z: -5.5 }, { rotationY: -Math.PI / 2 }),
      spawnObj('street_lamp', { x: 18, y: 0, z: -5.5 }, { rotationY: -Math.PI / 2 }),
      spawnObj('street_lamp', { x: -18, y: 0, z: -24.5 }, { rotationY: Math.PI / 2 }),
      spawnObj('street_lamp', { x: 18, y: 0, z: -24.5 }, { rotationY: Math.PI / 2 }),

      // Lakeside festival pavilions / houses
      spawnObj('house', { x: -20, y: 0, z: 4 }, { color: '#9f1239', rotationY: Math.PI * 0.42 }),
      spawnObj('house', { x: 21, y: 0, z: 5 }, { color: '#b45309', rotationY: -Math.PI * 0.4 }),
      spawnObj('house', { x: -24, y: 0, z: -34 }, { color: '#7c2d12', rotationY: 0.25 }),
      spawnObj('house', { x: 24, y: 0, z: -35 }, { color: '#881337', rotationY: -0.25 }),

      // Festive glowing golden sky-lanterns drifting overhead (hot_air_balloon)
      spawnObj('hot_air_balloon', { x: -14, y: 12, z: -18 }, { name: 'Lampion Langit #1', color: '#f59e0b', scale: 0.72 }),
      spawnObj('hot_air_balloon', { x: 16, y: 14, z: -22 }, { name: 'Lampion Langit #2', color: '#fb7185', scale: 0.68 }),
      spawnObj('hot_air_balloon', { x: -4, y: 17, z: -34 }, { name: 'Lampion Langit #3', color: '#fbbf24', scale: 0.8 }),
      spawnObj('hot_air_balloon', { x: 28, y: 13, z: -6 }, { name: 'Lampion Langit #4', color: '#f97316', scale: 0.62 }),
      spawnObj('hot_air_balloon', { x: -28, y: 15, z: -4 }, { name: 'Lampion Langit #5', color: '#fcd34d', scale: 0.66 }),

      // Festive golden arch & celebration centerpiece
      spawnObj('ring_gate', { x: 0, y: 6.5, z: -32 }, { name: 'Gerbang Festival', color: '#f59e0b', scale: 1.15 }),
      spawnObj('birthday_cake', { x: -12, y: 0, z: 6 }, { name: 'Kue Festival', color: '#fbbf24', scale: 1.1 }),

      // Scenic lantern-bank trees
      spawnObj('oak_tree', { x: -14, y: 0, z: -4 }, { scale: 1.15 }),
      spawnObj('oak_tree', { x: 14, y: 0, z: -4 }, { scale: 1.12 }),
      spawnObj('pine_tree', { x: -13, y: 0, z: -28 }, { scale: 1.25 }),
      spawnObj('pine_tree', { x: 13, y: 0, z: -28 }, { scale: 1.2 }),

      // Classic wooden boat drifting in the canal
      spawnObj('kapal_laut', { x: -16, y: -0.65, z: -15 }, { color: '#b45309', rotationY: Math.PI / 2, scale: 0.65 }),
      spawnObj('suv_offroad', { x: 12, y: 0, z: 12 }, { color: '#f59e0b', rotationY: 0.5 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 811, {
      x: 0,
      z: -42,
      rotationY: 0,
    }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default festivalLampionMap;
