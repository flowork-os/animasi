import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const tebingLautMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'tebing_laut',
  order: 27,
  preset: {
    id: 'tebing_laut',
    name: 'Tebing Laut Senja',
    description: 'Jalan pesisir tinggi di atas tebing batu menghadap samudra senja oranye keemasan.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#8d6c53',
    groundTint: '#9c7b61',
    accentColor: '#fb923c',
    skyTop: '#5c2d4a',
    skyHorizon: '#fdba74',
    fogDensity: 0.0024,
    waterLevel: -2.2,
  },
  sampleTerrain(x, z) {
    if (Math.abs(x) < 6.5) return { height: 0, paint: 4 };
    if (x < -14) return { height: -3.2, paint: 1 };
    return { height: Math.max(0, (x - 12) * 0.08 + Math.sin(z * 0.04) * 1.4), paint: Math.abs(x) < 12 ? 5 : 2 };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 22 }, { id: 'tebing_main', name: 'Convertible Senja', color: '#fb7185', isMainVehicle: true }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 4 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -10 }),
      spawnObj('street_lamp', { x: 6.8, y: 0, z: 12 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: 6.8, y: 0, z: -8 }, { rotationY: Math.PI }),
      spawnObj('rock_cluster', { x: 18, y: 0, z: -6 }, { scale: 1.8 }),
      spawnObj('rock_cluster', { x: 22, y: 0, z: 18 }, { scale: 1.6 }),
    ];
    return populateStandardMapProps(list, this.preset.terrainSize, 105, { x: 0, z: -34, rotationY: 0 });
  },
};

export default tebingLautMap;
