import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const jembatanSenjaMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'jembatan_senja',
  order: 23,
  preset: {
    id: 'jembatan_senja',
    name: 'Jembatan Layang Senja',
    description: 'Koridor jalan layang panjang menghadap matahari terbenam keemasan di atas sungai kota.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#6b4f3a',
    groundTint: '#7a5a42',
    accentColor: '#f59e0b',
    skyTop: '#3b2434',
    skyHorizon: '#f59e0b',
    fogDensity: 0.0028,
    waterLevel: -0.8,
  },
  sampleTerrain(x, z) {
    const onDeck = Math.abs(x) < 9.5 && Math.abs(z) < 95;
    if (onDeck) return { height: 0, paint: Math.abs(x) < 5.5 ? 4 : 5 };
    return { height: Math.abs(x) > 40 ? Math.sin(z * 0.03) * 3.5 + 1.5 : -1.8, paint: 2 };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 22 }, { id: 'jembatan_main', name: 'Coupe Senja', color: '#f97316', isMainVehicle: true }),
      spawnObj('road_strip', { x: 0, y: 0, z: 24 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 10 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -4 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -32 }),
      spawnObj('street_lamp', { x: -7.2, y: 0, z: 16 }),
      spawnObj('street_lamp', { x: 7.2, y: 0, z: 16 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -7.2, y: 0, z: -6 }),
      spawnObj('street_lamp', { x: 7.2, y: 0, z: -6 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -7.2, y: 0, z: -28 }),
      spawnObj('street_lamp', { x: 7.2, y: 0, z: -28 }, { rotationY: Math.PI }),
    ];
    return populateStandardMapProps(list, this.preset.terrainSize, 105, { x: 0, z: -42, rotationY: 0 });
  },
};

export default jembatanSenjaMap;
