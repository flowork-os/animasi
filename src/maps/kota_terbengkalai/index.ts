import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const kotaTerbengkalaiMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'kota_terbengkalai',
  order: 14,
  preset: {
    id: 'kota_terbengkalai',
    name: 'Kota Terbengkalai',
    description: 'Jalan tol retak berbarikade dengan mobil terbengkalai, gank motor, dan monster untuk mode survival & Wave.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#52525b',
    groundTint: '#62626c',
    accentColor: '#71717a',
    skyTop: '#3f3f46',
    skyHorizon: '#d6c7ae',
    fogDensity: 0.0032,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const rim = Math.max(0, (dist - size * 0.3) / (size * 0.2));
    const rubble = Math.sin(x * 0.09) * Math.cos(z * 0.08) * 1.4;
    const onHighway = Math.abs(x) < 7.5;
    const height = onHighway ? 0 : rim * rim * 6.5 + Math.max(0, rubble * (dist > 28 ? 0.6 : 0));
    return { height, paint: onHighway ? 4 : 5 };
  },
  buildObjects() {
    const list = [
      spawnObj('suv_offroad', { x: 0, y: 0, z: 12 }, {
        id: 'apoc_main_suv',
        name: 'SUV Survival Utama',
        isMainVehicle: true,
        color: '#84cc16',
        waypoints: [
          { x: 0, y: 0, z: 18 },
          { x: 0, y: 0, z: -32 },
          { x: 24, y: 0, z: -32 },
          { x: 24, y: 0, z: 18 },
        ],
      }),
      spawnObj('city_bus', { x: -11, y: 0, z: -6 }, {
        id: 'apoc_wreck_bus',
        name: 'Bus Terbengkalai',
        color: '#78716c',
        rotationY: 0.48,
      }),
      spawnObj('sport_car', { x: 11, y: 0, z: -18 }, {
        id: 'apoc_wreck_car',
        name: 'Mobil Rongsok',
        color: '#a8a29e',
        rotationY: -0.7,
      }),
      spawnObj('gank_motor', { x: -14, y: 0, z: 12 }, {
        id: 'apoc_gank_1',
        color: '#ef4444',
      }),
      spawnObj('gank_motor', { x: 14, y: 0, z: 8 }, {
        id: 'apoc_gank_2',
        color: '#f97316',
      }),
      spawnObj('monster_titan', { x: 0, y: 0, z: -42 }, {
        id: 'apoc_boss_1',
        name: 'Monster Reruntuhan',
        color: '#4d7c0f',
        scale: 1.4,
      }),
      spawnObj('roblox_avatar', { x: -8, y: 0, z: -26 }, {
        id: 'apoc_hero_1',
        color: '#eab308',
      }),
      spawnObj('roblox_avatar', { x: 8, y: 0, z: -26 }, {
        id: 'apoc_hero_2',
        color: '#3b82f6',
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -30 }),
      spawnObj('barrier', { x: -6, y: 0, z: 2 }, { rotationY: 0.2 }),
      spawnObj('barrier', { x: 6, y: 0, z: 2 }, { rotationY: -0.2 }),
      spawnObj('barrier', { x: -5, y: 0, z: -14 }, { rotationY: -0.15 }),
      spawnObj('barrier', { x: 5, y: 0, z: -14 }, { rotationY: 0.15 }),
      spawnObj('bridge', { x: 24, y: 0, z: -12 }, { rotationY: 0 }),
      spawnObj('crate', { x: -16, y: 0, z: -20 }, { color: '#57534e', scale: 1.9 }),
      spawnObj('crate', { x: -16, y: 2.8, z: -20 }, { color: '#78716c', scale: 1.9 }),
      spawnObj('crate', { x: 18, y: 0, z: -4 }, { color: '#57534e', scale: 2.0 }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -36 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 701, { x: 0, z: -20, rotationY: 0 }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default kotaTerbengkalaiMap;
