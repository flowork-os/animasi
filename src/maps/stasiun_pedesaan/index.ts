import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const stasiunPedesaanMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'stasiun_pedesaan',
  order: 24,
  preset: {
    id: 'stasiun_pedesaan',
    name: 'Stasiun Pedesaan',
    description: 'Peron kereta kayu tenang di tepi perbukitan hijau dengan angin sore dan rumah kecil bernuansa nostalgia.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#7a9e67',
    groundTint: '#8cb078',
    accentColor: '#eab308',
    skyTop: '#3b82f6',
    skyHorizon: '#fef3c7',
    fogDensity: 0.0024,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const hill = Math.max(0, (dist - size * 0.28) / (size * 0.2)) ** 2 * (Math.sin(x * 0.04) * 5 + 6);
    const onLine = Math.abs(x) < 5.5;
    return { height: hill, paint: onLine ? 4 : Math.abs(x) < 10 ? 5 : 2 };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 20 }, { id: 'stasiun_main', name: 'Kei Pedesaan', color: '#eab308', isMainVehicle: true }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 4 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -10 }),
      spawnObj('house', { x: -16, y: 0, z: -12 }, { color: '#fef3c7', scale: 1.2 }),
      spawnObj('barn', { x: 18, y: 0, z: -14 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: 10 }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: -8 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: 10 }, { rotationY: Math.PI }),
      spawnObj('rock_cluster', { x: 26, y: 0, z: 18 }, { scale: 1.2 }),
    ];
    return populateStandardMapProps(list, this.preset.terrainSize, 105, { x: 0, z: -34, rotationY: 0 });
  },
};

export default stasiunPedesaanMap;
