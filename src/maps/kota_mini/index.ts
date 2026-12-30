import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

const kotaMiniMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'kota_mini',
  order: 15,
  preset: {
    id: 'kota_mini',
    name: 'Kota Mini & Sekolah',
    description: 'Jalanan kota rapi ramah anak lengkap dengan sekolah, polisi, pemadam, ambulans, bus kota, dan cuci mobil.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#76b041',
    groundTint: '#84be4f',
    accentColor: '#3b82f6',
    skyTop: '#2563eb',
    skyHorizon: '#dbeafe',
    fogDensity: 0.0021,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const rim = Math.max(0, (dist - size * 0.35) / (size * 0.16));
    const height = rim * rim * 2.2;
    const onCrossRoad = Math.abs(x) < 6.5 || Math.abs(z + 6) < 6.5;
    return { height, paint: onCrossRoad ? 4 : 1 };
  },
  buildObjects() {
    const list = [
      spawnObj('police_car', { x: 0, y: 0, z: 12 }, {
        id: 'city_main_police',
        name: 'Mobil Polisi Utama',
        isMainVehicle: true,
        color: '#2563eb',
        waypoints: [
          { x: 0, y: 0, z: 18 },
          { x: 0, y: 0, z: -26 },
          { x: 26, y: 0, z: -26 },
          { x: 26, y: 0, z: 18 },
        ],
      }),
      spawnObj('fire_truck', { x: -12, y: 0, z: -6 }, {
        id: 'city_fire_1',
        name: 'Truk Pemadam',
        color: '#ef4444',
        rotationY: Math.PI / 2,
      }),
      spawnObj('ambulance', { x: 14, y: 0, z: -6 }, {
        id: 'city_amb_1',
        name: 'Ambulans Kota',
        color: '#f8fafc',
        rotationY: -Math.PI / 2,
      }),
      spawnObj('city_bus', { x: -18, y: 0, z: 10 }, {
        id: 'city_bus_1',
        name: 'Bus Sekolah',
        color: '#facc15',
      }),
      spawnObj('foam_car_wash', { x: 0, y: 0, z: -26 }, {
        id: 'city_wash',
        name: 'Cuci Mobil Kota',
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 18 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -6 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -18 }),
      spawnObj('road_strip', { x: -12, y: 0, z: -6 }, { rotationY: Math.PI / 2 }),
      spawnObj('road_strip', { x: 12, y: 0, z: -6 }, { rotationY: Math.PI / 2 }),
      // Colorful buildings positioned cleanly along the outer sidewalks (never blocking camera!)
      spawnObj('house', { x: -24, y: 0, z: -24 }, { name: 'Sekolah', color: '#f59e0b', scale: 1.35, rotationY: Math.PI / 2 }),
      spawnObj('house', { x: 26, y: 0, z: -24 }, { name: 'Rumah Sakit', color: '#f8fafc', scale: 1.35, rotationY: -Math.PI / 2 }),
      spawnObj('house', { x: -32, y: 0, z: 18 }, { name: 'Pos Pemadam', color: '#ef4444', scale: 1.25, rotationY: Math.PI / 2 }),
      spawnObj('house', { x: 34, y: 0, z: 16 }, { name: 'Toko Kota', color: '#38bdf8', scale: 1.2, rotationY: -Math.PI / 2 }),
      spawnObj('citizen', { x: -8, y: 0, z: 2 }),
      spawnObj('citizen', { x: 8, y: 0, z: 2 }),
      spawnObj('citizen', { x: -8, y: 0, z: -14 }),
      spawnObj('citizen', { x: 8, y: 0, z: -14 }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: 4 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: 4 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: -16 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: -16 }, { rotationY: Math.PI }),
      spawnObj('traffic_cone', { x: -4.5, y: 0, z: 0 }),
      spawnObj('traffic_cone', { x: 4.5, y: 0, z: 0 }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -36 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 809, { x: 0, z: -16, rotationY: 0 });
  },
};

export default kotaMiniMap;
