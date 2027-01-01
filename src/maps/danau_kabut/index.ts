import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const danauKabutMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'danau_kabut',
  order: 26,
  preset: {
    id: 'danau_kabut',
    name: 'Danau Kabut Pagi',
    description: 'Tepian danau tenang diselimuti kabut tipis fajar pastel dengan bukit pinus di kejauhan.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#567873',
    groundTint: '#688a84',
    accentColor: '#a7f3d0',
    skyTop: '#609ea2',
    skyHorizon: '#e2f1f8',
    fogDensity: 0.0042,
    waterLevel: -0.35,
  },
  sampleTerrain(x, z) {
    const onPath = Math.abs(x) < 6 && Math.abs(z) < 88;
    if (onPath) return { height: 0, paint: 4 };
    const shore = Math.hypot(x - 36, z + 10);
    const height = shore < 30 ? -1.4 : Math.max(0, (Math.hypot(x, z) - 42) * 0.06);
    return { height, paint: Math.abs(x) < 11 ? 5 : 2 };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 22 }, { id: 'danau_main', name: 'Wagon Pagi', color: '#99f6e4', isMainVehicle: true }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 4 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -10 }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: 12 }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: -8 }),
      spawnObj('rock_cluster', { x: -18, y: 0, z: -14 }, { scale: 1.5 }),
      spawnObj('rock_cluster', { x: 18, y: 0, z: 18 }, { scale: 1.3 }),
    ];
    return populateStandardMapProps(list, this.preset.terrainSize, 105, { x: 0, z: -34, rotationY: 0 });
  },
};

export default danauKabutMap;
