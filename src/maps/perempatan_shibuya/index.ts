import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const perempatanShibuyaMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'perempatan_shibuya',
  order: 22,
  preset: {
    id: 'perempatan_shibuya',
    name: 'Perempatan Shibuya Malam Hujan',
    description: 'Simpang metropolitan ramai bernuansa biru neon dengan trotoar basah, gedung tinggi, dan lampu jalan rapat.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#1f2937',
    groundTint: '#2b3444',
    accentColor: '#38bdf8',
    skyTop: '#0b1224',
    skyHorizon: '#1e3a5f',
    fogDensity: 0.0034,
    waterLevel: null,
  },
  sampleTerrain(x, z) {
    const onRoad = Math.abs(x) < 6.5 || Math.abs(z) < 6.5 || Math.abs(x + z) < 5.2;
    return { height: 0, paint: onRoad ? 4 : Math.abs(x) < 12 || Math.abs(z) < 12 ? 5 : 2 };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 24 }, { id: 'shibuya_main', name: 'Sport Neon', color: '#38bdf8', isMainVehicle: true }),
      spawnObj('road_strip', { x: 0, y: 0, z: 14 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -14 }),
      spawnObj('road_strip', { x: 14, y: 0, z: 0 }, { rotationY: Math.PI / 2 }),
      spawnObj('road_strip', { x: -14, y: 0, z: 0 }, { rotationY: Math.PI / 2 }),
      spawnObj('house', { x: -18, y: 0, z: -18 }, { color: '#334155', scale: 1.55 }),
      spawnObj('house', { x: 18, y: 0, z: -18 }, { color: '#1e293b', scale: 1.65, rotationY: Math.PI }),
      spawnObj('house', { x: -18, y: 0, z: 18 }, { color: '#0f172a', scale: 1.45 }),
      spawnObj('house', { x: 18, y: 0, z: 18 }, { color: '#1e3a5f', scale: 1.5, rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -8, y: 0, z: -8 }),
      spawnObj('street_lamp', { x: 8, y: 0, z: -8 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -8, y: 0, z: 8 }),
      spawnObj('street_lamp', { x: 8, y: 0, z: 8 }, { rotationY: Math.PI }),
    ];
    return populateStandardMapProps(list, this.preset.terrainSize, 105, { x: 0, z: -36, rotationY: 0 });
  },
};

export default perempatanShibuyaMap;
