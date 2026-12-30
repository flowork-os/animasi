import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const kotaCyberpunkMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'kota_cyberpunk',
  order: 12,
  preset: {
    id: 'kota_cyberpunk',
    name: 'Kota Cyberpunk Neon',
    description: 'Jalanan kota malam futuristik bercahaya neon cyan & magenta untuk kejar-kejaran gank motor dan duel Roblox.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#1e293b',
    groundTint: '#253147',
    accentColor: '#7e22ce',
    skyTop: '#090d1f',
    skyHorizon: '#3b0764',
    fogDensity: 0.0028,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const rim = Math.max(0, (dist - size * 0.36) / (size * 0.16));
    const height = rim * rim * 2.5;
    // Sleek dark avenue grid forming central cross roads
    const onRoad = Math.abs(x) < 7 || Math.abs(z) < 7;
    return { height, paint: onRoad ? 4 : 5 };
  },
  buildObjects() {
    const neonColors = ['#06b6d4', '#ec4899', '#8b5cf6', '#3b82f6', '#22d3ee', '#f43f5e'];
    const towers: Array<{ x: number; z: number; scale: number; levels: number; c: number }> = [
      { x: -24, z: -18, scale: 3.1, levels: 3, c: 0 },
      { x: -34, z: -28, scale: 3.6, levels: 4, c: 1 },
      { x: -22, z: -38, scale: 3.2, levels: 3, c: 2 },
      { x: -38, z: -6, scale: 2.9, levels: 3, c: 3 },
      { x: 24, z: -18, scale: 3.1, levels: 3, c: 1 },
      { x: 34, z: -28, scale: 3.6, levels: 4, c: 4 },
      { x: 22, z: -38, scale: 3.2, levels: 3, c: 5 },
      { x: 38, z: -6, scale: 2.9, levels: 3, c: 0 },
      { x: -48, z: -42, scale: 4.0, levels: 4, c: 2 },
      { x: 48, z: -42, scale: 4.0, levels: 4, c: 0 },
      { x: -44, z: 22, scale: 2.8, levels: 2, c: 5 },
      { x: 44, z: 22, scale: 2.8, levels: 2, c: 1 },
    ];

    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 12 }, {
        id: 'cyber_main_car',
        name: 'Sport Neon Utama',
        isMainVehicle: true,
        color: '#06b6d4',
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 24 },
          { x: 0, y: 0, z: -30 },
          { x: 26, y: 0, z: -30 },
          { x: 26, y: 0, z: 24 },
        ],
      }),
      spawnObj('gank_motor', { x: -8, y: 0, z: 14 }, {
        id: 'cyber_gank_1',
        color: '#ec4899',
      }),
      spawnObj('gank_motor', { x: 8, y: 0, z: 14 }, {
        id: 'cyber_gank_2',
        color: '#8b5cf6',
      }),
      spawnObj('police_car', { x: 10, y: 0, z: -12 }, {
        id: 'cyber_police_1',
        color: '#3b82f6',
      }),
      spawnObj('roblox_avatar', { x: -10, y: 0, z: -10 }, {
        id: 'cyber_roblox_1',
        color: '#22d3ee',
      }),
      spawnObj('robot_unit', { x: 0, y: 0, z: -26 }, {
        id: 'cyber_robot_1',
        color: '#f43f5e',
      }),
      spawnObj('light_jet', { x: -18, y: 18, z: -36 }, {
        id: 'cyber_jet_1',
        color: '#06b6d4',
        rotationY: 0.3,
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -30 }),
      spawnObj('bridge', { x: 0, y: 0, z: -14 }, { scale: 1.2 }),
      spawnObj('ramp', { x: 14, y: 0, z: 0 }, { color: '#ec4899' }),
      spawnObj('barrier', { x: -7, y: 0, z: -4 }, { rotationY: Math.PI / 2, color: '#06b6d4' }),
      spawnObj('barrier', { x: 7, y: 0, z: -4 }, { rotationY: Math.PI / 2, color: '#ec4899' }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: 10 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: 10 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: -10 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: -10 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: -26 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: -26 }, { rotationY: Math.PI }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -32 }, { color: '#ec4899' }),
    ];

    for (const t of towers) {
      for (let lvl = 0; lvl < t.levels; lvl++) {
        list.push(
          spawnObj('crate', { x: t.x, y: lvl * (t.scale * 1.45), z: t.z }, {
            name: 'Menara Neon',
            color: neonColors[(t.c + lvl) % neonColors.length],
            scale: t.scale,
          }),
        );
      }
    }

    return populateStandardMapProps(list, this.preset.terrainSize, 521, { x: 0, z: -18, rotationY: 0 });
  },
};

export default kotaCyberpunkMap;
