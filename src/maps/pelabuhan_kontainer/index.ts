import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const pelabuhanKontainerMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'pelabuhan_kontainer',
  order: 10,
  preset: {
    id: 'pelabuhan_kontainer',
    name: 'Pelabuhan Kontainer',
    description: 'Dermaga laut luas dengan labirin kontainer warna-warni, truk trailer kargo, kapal laut, dan jalur tempur Roblox.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#64748b',
    groundTint: '#78869a',
    accentColor: '#0e7490',
    skyTop: '#0369a1',
    skyHorizon: '#bae6fd',
    fogDensity: 0.0024,
    waterLevel: -0.6,
  },
  sampleTerrain(x, z, size) {
    const half = size * 0.5;
    // Open harbor sea along the north (-Z) edge and east (+X) cove
    const inNorthSea = z < -half * 0.28;
    const inEastDock = x > half * 0.36 && z < half * 0.15;
    if (inNorthSea || inEastDock) {
      return { height: -2.4, paint: 3 };
    }
    // Slight concrete quay edge ramp leading into the water
    const nearQuay = z < -half * 0.22 || (x > half * 0.31 && z < half * 0.2);
    if (nearQuay) {
      return { height: 0.15, paint: 5 };
    }
    // Flat asphalt container yard across the main dock
    const paint = Math.abs(x) < 6 && z > -half * 0.22 && z < 44 ? 4 : 5;
    return { height: 0, paint };
  },
  buildObjects() {
    const containerColors = ['#ef4444', '#0284c7', '#eab308', '#f97316', '#22c55e', '#7c3aed'];
    const stacks: Array<{ x: number; z: number; rot: number; c: number; levels: number }> = [
      { x: -18, z: -12, rot: 0, c: 0, levels: 2 },
      { x: -18, z: -4, rot: 0, c: 1, levels: 2 },
      { x: -24, z: -8, rot: 0, c: 2, levels: 3 },
      { x: 18, z: -14, rot: 0, c: 3, levels: 2 },
      { x: 18, z: -6, rot: 0, c: 4, levels: 2 },
      { x: 24, z: -10, rot: 0, c: 5, levels: 3 },
      { x: -16, z: 14, rot: Math.PI / 2, c: 1, levels: 2 },
      { x: -8, z: 22, rot: 0, c: 0, levels: 2 },
      { x: 14, z: 14, rot: Math.PI / 2, c: 2, levels: 2 },
      { x: 22, z: 22, rot: 0, c: 3, levels: 2 },
      { x: -32, z: -20, rot: Math.PI / 2, c: 4, levels: 3 },
      { x: 32, z: -24, rot: 0, c: 0, levels: 2 },
    ];

    const list = [
      spawnObj('cargo_truck', { x: 0, y: 0, z: 10 }, {
        id: 'port_main_truck',
        name: 'Truk Pelabuhan Utama',
        isMainVehicle: true,
        color: '#f59e0b',
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 16 },
          { x: 0, y: 0, z: -28 },
          { x: 28, y: 0, z: -28 },
          { x: 28, y: 0, z: 14 },
          { x: -22, y: 0, z: 14 },
        ],
      }),
      spawnObj('cargo_trailer', { x: 0, y: 0, z: 19 }, {
        id: 'port_trailer_1',
        name: 'Trailer Kontainer',
        color: '#0284c7',
      }),
      spawnObj('dump_truck', { x: -12, y: 0, z: 4 }, {
        id: 'port_dump_1',
        color: '#ef4444',
      }),
      spawnObj('suv_offroad', { x: 12, y: 0, z: 4 }, {
        id: 'port_suv_1',
        color: '#22c55e',
      }),
      spawnObj('kapal_laut', { x: -16, y: -0.5, z: -64 }, {
        id: 'port_ship_1',
        name: 'Kapal Kargo Besar',
        color: '#0f172a',
        rotationY: Math.PI / 2,
        scale: 1.35,
      }),
      spawnObj('kapal_laut', { x: 30, y: -0.5, z: -72 }, {
        id: 'port_ship_2',
        name: 'Kapal Patroli',
        color: '#1d4ed8',
        rotationY: -Math.PI / 2,
      }),
      spawnObj('helicopter', { x: 20, y: 15, z: -38 }, {
        id: 'port_heli_1',
        color: '#f97316',
      }),
      spawnObj('roblox_avatar', { x: -10, y: 0, z: -18 }, {
        id: 'port_roblox_1',
        color: '#3b82f6',
      }),
      spawnObj('roblox_avatar', { x: 10, y: 0, z: -20 }, {
        id: 'port_roblox_2',
        color: '#ef4444',
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -30 }),
      spawnObj('bridge', { x: 28, y: 0, z: -34 }, { rotationY: 0 }),
      spawnObj('barrier', { x: -6, y: 0, z: -32 }, { rotationY: 0 }),
      spawnObj('barrier', { x: 6, y: 0, z: -32 }, { rotationY: 0 }),
      spawnObj('street_lamp', { x: -5.5, y: 0, z: 0 }),
      spawnObj('street_lamp', { x: 5.5, y: 0, z: 0 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -5.5, y: 0, z: -24 }),
      spawnObj('street_lamp', { x: 5.5, y: 0, z: -24 }, { rotationY: Math.PI }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -40 }),
    ];

    for (const s of stacks) {
      for (let lvl = 0; lvl < s.levels; lvl++) {
        list.push(
          spawnObj('crate', { x: s.x, y: lvl * 3.1, z: s.z }, {
            name: `Kontainer ${lvl + 1}`,
            color: containerColors[(s.c + lvl) % containerColors.length],
            rotationY: s.rot,
            scale: 2.15,
          }),
        );
      }
    }

    return populateStandardMapProps(list, this.preset.terrainSize, 311, { x: 0, z: -14, rotationY: 0 }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default pelabuhanKontainerMap;
