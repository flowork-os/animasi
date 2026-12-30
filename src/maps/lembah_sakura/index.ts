import type { StandardMapPlugin } from '../types.ts';
import { populateStandardMapProps, spawnObj } from '../shared.ts';

/**
 * Lembah Sakura Senja — serene twilight Japanese cherry-blossom valley with a
 * winding mirror river, twin vermilion bridges, glowing lantern balloons, lush
 * pink sakura groves, and terraced hills ringing the horizon.
 */
const lembahSakuraMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'lembah_sakura',
  order: 18,
  preset: {
    id: 'lembah_sakura',
    name: 'Lembah Sakura Senja',
    description:
      'Lembah bunga sakura bernuansa senja ungu-persik dengan sungai jernih, jembatan merah, lampion udara, dan desa kuil Jepang yang damai sekaligus seru buat balapan & duel ninja.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#6d9164',
    groundTint: '#8ab07c',
    accentColor: '#f472b6',
    skyTop: '#4c1d95',
    skyHorizon: '#fda4af',
    fogDensity: 0.0022,
    waterLevel: -0.45,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    // Serene S-shaped koi river curving gently across the valley
    const riverCenter = -14 + Math.sin(x * 0.048) * 11;
    const distToRiver = Math.abs(z - riverCenter);
    if (distToRiver < 6.8 && Math.abs(x) < size * 0.45) {
      return { height: -1.75, paint: 3 };
    }
    // Gentle terraced hills ringing the valley for dramatic sunset silhouettes
    const rimStart = size * 0.25;
    const rim = Math.max(0, (dist - rimStart) / (size * 0.23));
    const terraces =
      Math.sin(x * 0.042 + 0.5) * Math.cos(z * 0.04 - 0.3) * 5.2 +
      Math.cos((x + z) * 0.028) * 3.4;
    const hillHeight = rim * rim * (12.5 + Math.max(0, terraces));
    // Slight raised stone bank along the river edge
    const bankLift = distToRiver < 10.5 ? 0.35 : 0;

    // Central circular sanctuary courtyard & crossing stone avenue
    const inPlaza = Math.hypot(x, z - 8) < 13;
    const onRoad = Math.abs(x) < 4.8 && Math.abs(z) < 46;
    const onCrossPath = Math.abs(z - 8) < 3.6 && Math.abs(x) < 40;
    const paint = onRoad || onCrossPath ? 4 : inPlaza ? 5 : distToRiver < 11.5 ? 3 : 1;

    return { height: Math.max(-1.75, hillHeight + bankLift), paint };
  },
  buildObjects() {
    const sakuraShades = ['#f9a8d4', '#fbcfe8', '#f472b6', '#fda4af'];
    const sakuraGrove: Array<{ x: number; z: number; scale: number; shade: number }> = [
      // Wide courtyard flanks (keeps camera sightline & both neon planks completely clear)
      { x: -24, z: 18, scale: 1.72, shade: 0 },
      { x: 24, z: 18, scale: 1.78, shade: 1 },
      { x: -30, z: 4, scale: 1.9, shade: 2 },
      { x: 30, z: 4, scale: 1.85, shade: 3 },
      // Framing behind & outside the floworkos.com (-20, -24) and FLOW KIDS TV (+20, -24) signs
      { x: -32, z: -26, scale: 2.1, shade: 0 },
      { x: 32, z: -26, scale: 2.05, shade: 2 },
      { x: -22, z: -38, scale: 2.05, shade: 1 },
      { x: 22, z: -38, scale: 2.0, shade: 3 },
      // Along the winding northern bank & temple ridge
      { x: -42, z: -14, scale: 2.15, shade: 1 },
      { x: -46, z: -34, scale: 2.2, shade: 3 },
      { x: -36, z: -48, scale: 1.95, shade: 0 },
      { x: 42, z: -16, scale: 2.15, shade: 2 },
      { x: 46, z: -34, scale: 2.05, shade: 1 },
      { x: 36, z: -48, scale: 1.95, shade: 3 },
      // Southern sanctuary garden framing wide shots
      { x: -36, z: 24, scale: 1.85, shade: 2 },
      { x: -42, z: 10, scale: 2.0, shade: 1 },
      { x: -28, z: 36, scale: 1.8, shade: 0 },
      { x: 36, z: 24, scale: 1.88, shade: 3 },
      { x: 42, z: 10, scale: 2.05, shade: 0 },
      { x: 28, z: 36, scale: 1.82, shade: 2 },
      // Outer horizon blossoms creating a lush pink valley backdrop
      { x: -56, z: -16, scale: 2.3, shade: 1 },
      { x: 56, z: -12, scale: 2.25, shade: 0 },
      { x: -52, z: 32, scale: 2.2, shade: 3 },
      { x: 52, z: 32, scale: 2.15, shade: 2 },
      { x: 0, z: -50, scale: 2.3, shade: 0 },
      { x: -12, z: -54, scale: 1.98, shade: 1 },
      { x: 12, z: -54, scale: 2.02, shade: 3 },
    ];

    const list = [
      // Main protagonist hero & cast with crisp contrast against pastel sakura scenery
      spawnObj('satria_bintang', { x: 0, y: 0, z: 12 }, {
        id: 'satria_bintang_main',
        name: 'Satria Bintang',
        isMainVehicle: true,
        color: '#4f46e5',
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 18 },
          { x: 0, y: 0, z: -34 },
          { x: 24, y: 0, z: -34 },
          { x: 24, y: 0, z: 18 },
        ],
      }),
      spawnObj('sport_car', { x: -8, y: 0, z: 14 }, {
        id: 'sakura_main_car',
        name: 'Roadster Sakura',
        isSecondaryVehicle: true,
        color: '#fb7185',
        rotationY: 0,
      }),
      spawnObj('suv_offroad', { x: -16, y: 0, z: 10 }, {
        id: 'sakura_suv',
        name: 'SUV Kuil Putih',
        color: '#fff1f2',
      }),
      spawnObj('ninja_unit', { x: 8, y: 0, z: 6 }, {
        id: 'sakura_ninja_1',
        name: 'Ninja Sakura',
        color: '#e11d48',
      }),
      spawnObj('ninja_unit', { x: -8, y: 0, z: -30 }, {
        id: 'sakura_ninja_2',
        name: 'Ninja Senja',
        color: '#6366f1',
      }),
      spawnObj('roblox_avatar', { x: 9, y: 0, z: -28 }, {
        id: 'sakura_hero_1',
        name: 'Roblox Sakura',
        color: '#f9a8d4',
      }),
      spawnObj('light_jet', { x: -18, y: 20, z: -38 }, {
        id: 'sakura_jet',
        name: 'Jet Senja',
        color: '#fda4af',
        rotationY: 0.35,
      }),

      // Twin bridges crossing the serene koi river
      spawnObj('bridge', { x: 0, y: 0.3, z: -14 }, {
        name: 'Jembatan Sakura',
        color: '#be123c',
        scale: 1.32,
      }),
      spawnObj('wobble_bridge', { x: 24, y: 0.3, z: -4 }, {
        name: 'Jembatan Goyang',
        color: '#e11d48',
        scale: 1.15,
      }),

      // Avenue & vermilion torii-inspired arches framing the bridge
      spawnObj('road_strip', { x: 0, y: 0, z: 20 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 8 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -30 }),
      spawnObj('swing_gate', { x: 0, y: 0, z: -2 }, {
        name: 'Gerbang Torii',
        color: '#dc2626',
        scale: 1.18,
      }),
      spawnObj('ring_gate', { x: 0, y: 12.5, z: -22 }, {
        name: 'Gerbang Senja',
        color: '#facc15',
      }),

      // Traditional sanctuary village pavilions
      spawnObj('house', { x: -24, y: 0, z: 4 }, {
        name: 'Paviliun Sakura Barat',
        color: '#be123c',
        scale: 1.12,
        rotationY: Math.PI / 2,
      }),
      spawnObj('house', { x: 24, y: 0, z: 12 }, {
        name: 'Paviliun Sakura Timur',
        color: '#f43f5e',
        scale: 1.08,
        rotationY: -Math.PI / 2,
      }),
      spawnObj('house', { x: -20, y: 0, z: -36 }, {
        name: 'Rumah Teh Utara',
        color: '#fb7185',
        scale: 1.16,
        rotationY: 0.35,
      }),
      spawnObj('barn', { x: 22, y: 0, z: -40 }, {
        name: 'Balai Lampion',
        color: '#9f1239',
        scale: 0.95,
        rotationY: -0.4,
      }),

      // Glowing stone lanterns along the courtyard and bridge approach
      spawnObj('street_lamp', { x: -5.8, y: 0, z: 14 }),
      spawnObj('street_lamp', { x: 5.8, y: 0, z: 14 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -5.8, y: 0, z: 2 }),
      spawnObj('street_lamp', { x: 5.8, y: 0, z: 2 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -5.8, y: 0, z: -26 }),
      spawnObj('street_lamp', { x: 5.8, y: 0, z: -26 }, { rotationY: Math.PI }),

      // Floating sunset lantern balloons high above the blossoms
      spawnObj('hot_air_balloon', { x: -22, y: 20, z: -18 }, {
        name: 'Lampion Udara Pink',
        color: '#fb7185',
        scale: 1.12,
      }),
      spawnObj('hot_air_balloon', { x: 24, y: 24, z: -24 }, {
        name: 'Lampion Udara Emas',
        color: '#fcd34d',
        scale: 1.18,
      }),
      spawnObj('hot_air_balloon', { x: 4, y: 28, z: -42 }, {
        name: 'Lampion Udara Lavender',
        color: '#e879f9',
        scale: 1.05,
      }),
      spawnObj('hot_air_balloon', { x: -16, y: 23, z: 20 }, {
        name: 'Lampion Udara Persik',
        color: '#fda4af',
        scale: 1.0,
      }),

      // Mossy zen boulders lining the riverbank & playful props
      spawnObj('rock_cluster', { x: -12, y: 0, z: -8 }, { scale: 1.5, color: '#78716c' }),
      spawnObj('rock_cluster', { x: 14, y: 0, z: -12 }, { scale: 1.7, color: '#57534e' }),
      spawnObj('rock_cluster', { x: -24, y: 0, z: -22 }, { scale: 1.9, color: '#64748b' }),
      spawnObj('rock_cluster', { x: 28, y: 0, z: -2 }, { scale: 1.6, color: '#78716c' }),
      spawnObj('ramp', { x: 12, y: 0, z: 22 }, {
        name: 'Tanjakan Sakura',
        color: '#f472b6',
      }),
      spawnObj('trampoline', { x: -14, y: 0, z: 22 }, {
        name: 'Trampolin Taman',
        color: '#fb7185',
      }),
    ];

    // Dense grove of lush pink cherry blossom trees across the valley
    sakuraGrove.forEach((tree, idx) => {
      list.push(
        spawnObj('oak_tree', { x: tree.x, y: 0, z: tree.z }, {
          name: `Pohon Sakura #${idx + 1}`,
          color: sakuraShades[tree.shade % sakuraShades.length],
          scale: tree.scale,
        }),
      );
    });

    return populateStandardMapProps(list, this.preset.terrainSize, 1088, {
      x: 0,
      z: -36,
      rotationY: 0,
    }, {
      getHeight: (x, z) => this.sampleTerrain?.(x, z, this.preset.terrainSize).height ?? 0,
      waterLevel: this.preset.waterLevel,
    });
  },
};

export default lembahSakuraMap;
