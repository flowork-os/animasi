import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const hutanKunangMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'hutan_kunang',
  order: 22,
  preset: {
    id: 'hutan_kunang',
    name: 'Hutan Kunang Mistis',
    description:
      'Lembah hutan malam bioluminesensi dengan sungai tosca bercahaya, jembatan goyang kayu, ratusan kunang-kunang terapung, dan Kitsune Cahaya.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#132a25',
    groundTint: '#16332c',
    accentColor: '#2dd4bf',
    skyTop: '#030812',
    skyHorizon: '#092024',
    fogDensity: 0.0029,
    waterLevel: -0.7,
    defaultTimeOfDay: 'malam',
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const rim = Math.max(0, (dist - size * 0.33) / (size * 0.16));
    const mossRoll = Math.sin(x * 0.055) * Math.sin(z * 0.055) * 1.1;
    let height = rim * rim * 7.5 + mossRoll * 0.55;

    // Winding bioluminescent forest creek
    const creekX = x - Math.sin(z * 0.065) * 8.5 - 11;
    if (Math.abs(creekX) < 5.2) {
      height = -2.1;
      return { height, paint: 2 };
    }

    // Soft mossy stepping trail looping near central shrine clearing
    const trailDist = Math.abs(Math.hypot(x, z + 6) - 18);
    if (trailDist < 3.4 || (Math.abs(x) < 4.5 && z > -24 && z < 20)) {
      return { height: Math.max(0.05, height * 0.2), paint: 4 };
    }

    return { height, paint: 0 };
  },
  buildObjects() {
    const list = [
      // Hero Protagonist: Kitsune Cahaya prowling the glowing forest path!
      spawnObj('siluman_rubah', { x: 0, y: 0, z: 4 }, {
        id: 'kunang_hero_kitsune',
        name: 'Kitsune Cahaya Utama',
        isMainVehicle: true,
        color: '#312e81',
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 12 },
          { x: -12, y: 0, z: -6 },
          { x: 0, y: 0, z: -24 },
          { x: 16, y: 0, z: -6 },
        ],
      }),
      // Companions
      spawnObj('penjaga_lampion', { x: -4.2, y: 0, z: -0.5 }, {
        id: 'kunang_lampion_buddy',
        color: '#1e3a5f',
        rotationY: 0.3,
      }),
      spawnObj('penjelajah_aurora', { x: 4.5, y: 0, z: -1 }, {
        id: 'kunang_aurora_buddy',
        color: '#0e7490',
        rotationY: -0.35,
      }),

      // Wooden wobble bridge centered precisely over the glowing bioluminescent creek (x = 11 + sin(-6*0.065)*8.5 ≈ 7.8)
      spawnObj('wobble_bridge', { x: 7.8, y: 0, z: -6 }, {
        name: 'Jembatan Kunang',
        rotationY: Math.PI / 2,
      }),
      spawnObj('trampoline', { x: -8, y: 0, z: 10 }, {
        name: 'Trampolin Jamur',
        color: '#2dd4bf',
      }),
      spawnObj('ring_gate', { x: 0, y: 6.2, z: -24 }, {
        name: 'Gerbang Cahaya',
        color: '#2dd4bf',
        scale: 1.35,
      }),

      // Towering ancient forest ring framing the clearing
      spawnObj('oak_tree', { x: -13, y: 0, z: 2 }, { scale: 1.48 }),
      spawnObj('oak_tree', { x: -16, y: 0, z: -14 }, { scale: 1.56 }),
      spawnObj('oak_tree', { x: 18, y: 0, z: 4 }, { scale: 1.42 }),
      spawnObj('pine_tree', { x: -8, y: 0, z: -22 }, { scale: 1.6 }),
      spawnObj('pine_tree', { x: 8, y: 0, z: -26 }, { scale: 1.52 }),
      spawnObj('pine_tree', { x: 24, y: 0, z: -18 }, { scale: 1.65 }),
      spawnObj('pine_tree', { x: -24, y: 0, z: -6 }, { scale: 1.55 }),

      // Warm mossy shrine lanterns marking the trail
      spawnObj('street_lamp', { x: -5.2, y: 0, z: 6 }),
      spawnObj('street_lamp', { x: 5.2, y: 0, z: 6 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -5.2, y: 0, z: -12 }),
      spawnObj('street_lamp', { x: 5.2, y: 0, z: -12 }, { rotationY: Math.PI }),

      // Floating luminous firefly orbs / spirit balloons drifting through the mist
      spawnObj('hot_air_balloon', { x: -12, y: 9, z: -10 }, { name: 'Kunang Besar #1', color: '#5eead4', scale: 0.42 }),
      spawnObj('hot_air_balloon', { x: 10, y: 11, z: -18 }, { name: 'Kunang Besar #2', color: '#fde047', scale: 0.36 }),
      spawnObj('hot_air_balloon', { x: 2, y: 8.5, z: -8 }, { name: 'Kunang Besar #3', color: '#6ee7b7', scale: 0.3 }),
      spawnObj('hot_air_balloon', { x: -18, y: 12, z: -22 }, { name: 'Kunang Besar #4', color: '#a7f3d0', scale: 0.38 }),

      // Mystic moss boulders
      spawnObj('rock_cluster', { x: -9, y: 0, z: -6 }, { scale: 1.3 }),
      spawnObj('rock_cluster', { x: 16, y: 0, z: -14 }, { scale: 1.45 }),
      spawnObj('horse', { x: -6, y: 0, z: -16 }, { color: '#e2e8f0', rotationY: 0.8 }),
      spawnObj('sport_car', { x: 8, y: 0, z: 12 }, { color: '#2dd4bf', rotationY: -0.45 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 1021, {
      x: 0,
      z: -42,
      rotationY: 0,
    }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default hutanKunangMap;
