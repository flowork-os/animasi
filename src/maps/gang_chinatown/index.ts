import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const gangChinatownMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'gang_chinatown',
  order: 25,
  preset: {
    id: 'gang_chinatown',
    name: 'Gang Lampion Chinatown',
    description: 'Lorong malam hangat penuh cahaya lampion merah-emas dengan facade kayu klasik dan jalan batu.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#3f2222',
    groundTint: '#4d2828',
    accentColor: '#ef4444',
    skyTop: '#160b0f',
    skyHorizon: '#4c1d24',
    fogDensity: 0.0033,
    waterLevel: null,
  },
  sampleTerrain(x, z) {
    return { height: 0, paint: Math.abs(x) < 5.5 ? 4 : Math.abs(x) < 11 ? 5 : 2 };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 22 }, { id: 'chinatown_main', name: 'Sedan Merah', color: '#dc2626', isMainVehicle: true }),
      spawnObj('road_strip', { x: 0, y: 0, z: 16 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 2 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -12 }),
      spawnObj('house', { x: -12, y: 0, z: 6 }, { color: '#7f1d1d', scale: 1.25 }),
      spawnObj('house', { x: 12, y: 0, z: 6 }, { color: '#991b1b', scale: 1.25, rotationY: Math.PI }),
      spawnObj('house', { x: -12, y: 0, z: -12 }, { color: '#7c2d12', scale: 1.3 }),
      spawnObj('house', { x: 12, y: 0, z: -12 }, { color: '#881337', scale: 1.3, rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -5.8, y: 0, z: 10 }),
      spawnObj('street_lamp', { x: 5.8, y: 0, z: 10 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -5.8, y: 0, z: -6 }),
      spawnObj('street_lamp', { x: 5.8, y: 0, z: -6 }, { rotationY: Math.PI }),
    ];
    return populateStandardMapProps(list, this.preset.terrainSize, 105, { x: 0, z: -34, rotationY: 0 });
  },
};

export default gangChinatownMap;
