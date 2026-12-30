import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const telukAuroraMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'teluk_aurora',
  order: 21,
  preset: {
    id: 'teluk_aurora',
    name: 'Teluk Aurora Utara',
    description:
      'Fjord kutub tengah malam di bawah langit aurora hijau-tosca, perairan es berkilau, gerbang cahaya utara, dan hujan salju halus.',
    terrainSize: 380,
    gridRes: 65,
    baseColor: '#2d4558',
    groundTint: '#365066',
    accentColor: '#10b981',
    skyTop: '#020714',
    skyHorizon: '#06202b',
    fogDensity: 0.0025,
    waterLevel: -0.85,
    defaultTimeOfDay: 'malam',
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    // Dramatic snowy fjord peaks framing the bay
    const rim = Math.max(0, (dist - size * 0.31) / (size * 0.17));
    const peaks =
      Math.abs(Math.sin(x * 0.032 + z * 0.02)) * 8.5 +
      Math.cos(z * 0.05 - x * 0.025) * 2.2;
    let height = rim * rim * 14 + Math.max(0, peaks * rim);

    // Glacial fjord cove to the north-east
    const bayDist = Math.hypot(x - 16, z + 26);
    if (bayDist < 19) {
      height = -2.8;
      return { height, paint: 4 };
    }

    // Coastal expedition road looping near spawn
    const ringDist = Math.abs(Math.hypot(x, z + 8) - 24);
    const onMainCauseway = Math.abs(x) < 5.8 && z > -14 && z < 26;
    if (ringDist < 3.8 || onMainCauseway) {
      return { height: Math.max(0.15, height * 0.12), paint: 4 };
    }

    return { height, paint: 0 };
  },
  buildObjects() {
    const list = [
      // Hero Protagonist: Penjelajah Aurora
      spawnObj('penjelajah_aurora', { x: 0, y: 0, z: 6 }, {
        id: 'aurora_hero_explorer',
        name: 'Penjelajah Aurora Utama',
        isMainVehicle: true,
        color: '#0e7490',
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 16 },
          { x: -24, y: 0, z: -8 },
          { x: 0, y: 0, z: -32 },
          { x: 24, y: 0, z: -8 },
        ],
      }),
      // Fellow night characters exploring the icy bay
      spawnObj('penjaga_lampion', { x: -4.8, y: 0, z: 2.5 }, {
        id: 'aurora_lampion_buddy',
        color: '#1e3a5f',
        rotationY: 0.4,
      }),
      spawnObj('siluman_rubah', { x: 5.0, y: 0, z: 1.5 }, {
        id: 'aurora_kitsune_buddy',
        color: '#312e81',
        rotationY: -0.45,
      }),

      // Glowing Aurora arches arching across the northern fjord sky!
      spawnObj('ring_gate', { x: 0, y: 12, z: -26 }, {
        name: 'Aurora Emerald',
        color: '#34d399',
        scale: 2.1,
        rotationY: 0.15,
      }),
      spawnObj('ring_gate', { x: 18, y: 16, z: -34 }, {
        name: 'Aurora Cyan',
        color: '#22d3ee',
        scale: 2.35,
        rotationY: -0.25,
      }),
      spawnObj('ring_gate', { x: -18, y: 15, z: -36 }, {
        name: 'Aurora Violet',
        color: '#a78bfa',
        scale: 2.0,
        rotationY: 0.35,
      }),

      // Coastal base & ice harbor
      spawnObj('kapal_laut', { x: 18, y: -0.85, z: -24 }, {
        name: 'Kapal Riset Kutub',
        color: '#0e7490',
        rotationY: -0.5,
      }),
      spawnObj('helicopter', { x: -16, y: 11, z: -18 }, {
        name: 'Heli Ekspedisi',
        color: '#34d399',
        rotationY: 0.65,
      }),
      spawnObj('house', { x: -20, y: 0, z: 12 }, {
        name: 'Pos Observasi',
        color: '#0f766e',
        rotationY: Math.PI * 0.35,
      }),
      spawnObj('wobble_bridge', { x: 4, y: 0, z: -13 }, {
        name: 'Dermaga Aurora',
        color: '#0e7490',
        rotationY: 0.72,
      }),

      // Runway / coast beacons
      spawnObj('street_lamp', { x: -6, y: 0, z: 12 }),
      spawnObj('street_lamp', { x: 6, y: 0, z: 12 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6, y: 0, z: -2 }),
      spawnObj('street_lamp', { x: 6, y: 0, z: -2 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -22, y: 0, z: -6 }),
      spawnObj('street_lamp', { x: 22, y: 0, z: -6 }, { rotationY: Math.PI }),

      // Expedition vehicles
      spawnObj('suv_offroad', { x: -10, y: 0, z: 14 }, { color: '#38bdf8', rotationY: -0.35 }),
      spawnObj('heavy_tractor', { x: 12, y: 0, z: 14 }, { color: '#f97316', rotationY: 0.28 }),

      // Arctic pine stands framing the snowy bay
      spawnObj('pine_tree', { x: -15, y: 0, z: 4 }, { scale: 1.32 }),
      spawnObj('pine_tree', { x: -22, y: 0, z: -16 }, { scale: 1.48 }),
      spawnObj('pine_tree', { x: 15, y: 0, z: 6 }, { scale: 1.28 }),
      spawnObj('pine_tree', { x: 28, y: 0, z: -2 }, { scale: 1.45 }),
      spawnObj('pine_tree', { x: -12, y: 0, z: -30 }, { scale: 1.4 }),
      spawnObj('rock_cluster', { x: -14, y: 0, z: -20 }, { scale: 1.4 }),
      spawnObj('rock_cluster', { x: 26, y: 0, z: -18 }, { scale: 1.65 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 919, {
      x: 0,
      z: -48,
      rotationY: 0,
    }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default telukAuroraMap;
