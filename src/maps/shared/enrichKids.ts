import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { ALPHABET_LETTERS, generateMapWideScatterPoints, SHAPE_DEFS } from '../../sim/pluggable.ts';
import { getNumberWordEn, getNumberWordId, NUMBER_VALUES } from '../../sim/edu.ts';
import { bilinearHeight, RAINBOW_HEX, spawnObj } from './core.ts';
import { populateScatteredParkedVehicles } from './parkedVehicles.ts';

export function enrichKidsPreset(
  objs: SceneObject[],
  terrain: TerrainState,
  trackRx: number,
  trackRz: number,
  waterLevel?: number | null,
): SceneObject[] {
  populateScatteredParkedVehicles(objs, terrain.size, Math.round(trackRx * 7 + trackRz * 13), {
    getHeight: (x, z) => bilinearHeight(terrain, x, z),
    waterLevel,
    avoidTunnel: { x: 0, z: -trackRz },
    avoidOval: { rx: trackRx, rz: trackRz, band: 7.5 },
  });

  const findClearSpot = (bx: number, bz: number, pad: number): { x: number; z: number } => {
    const blocked = (tx: number, tz: number) =>
      objs.some((o) => {
        if (o.assetId === 'road_strip' || o.assetId === 'hot_air_balloon' || o.assetId === 'ring_gate') return false;
        return Math.hypot(o.position.x - tx, o.position.z - tz) < Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale + pad;
      });
    if (!blocked(bx, bz)) return { x: bx, z: bz };
    for (let s = 1; s <= 12; s++) {
      const ang = s * 0.9, dist = 2.4 + s * 0.9;
      const tx = Number((bx + Math.cos(ang) * dist).toFixed(1));
      const tz = Number((bz + Math.sin(ang) * dist).toFixed(1));
      if (!blocked(tx, tz)) return { x: tx, z: tz };
    }
    return { x: bx, z: bz };
  };

  generateMapWideScatterPoints(40, terrain.size, Math.round(trackRx * 13 + trackRz * 7), 8).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 1.8);
    objs.push(spawnObj('physics_ball', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: `Bola Ceria #${i + 1}`, color: RAINBOW_HEX[i % RAINBOW_HEX.length], scale: i % 3 === 0 ? 1.45 : 1.12 }));
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, offset = i % 2 === 0 ? -5.8 : 6.2;
    const spot = findClearSpot(Math.cos(a) * (trackRx + offset), Math.sin(a) * (trackRz + offset), 1.8);
    objs.push(spawnObj('physics_ball', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: `Bola Jalur #${i + 1}`, color: RAINBOW_HEX[(i + 2) % RAINBOW_HEX.length], scale: 1.35 }));
  }

  generateMapWideScatterPoints(56, terrain.size, Math.round(trackRx * 19 + trackRz * 11), 8).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 1.6);
    objs.push(spawnObj('crate', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: `Kotak #${i + 1}`, color: RAINBOW_HEX[(i * 3) % RAINBOW_HEX.length], rotationY: (i * 0.65) % Math.PI }));
  });

  generateMapWideScatterPoints(20, terrain.size, Math.round(trackRx * 23 + trackRz * 5), 14).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 2.8);
    objs.push(spawnObj(i % 2 === 0 ? 'oak_tree' : 'pine_tree', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: i % 2 === 0 ? `Pohon #${i + 1}` : `Pinus #${i + 1}`, scale: 0.92 + (i % 4) * 0.14 }));
  });

  const animals = ['cow', 'sheep', 'horse', 'dog'] as const;
  generateMapWideScatterPoints(14, terrain.size, Math.round(trackRx * 29 + trackRz * 3), 10).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 2.0);
    objs.push(spawnObj(animals[i % animals.length], { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: `Hewan #${i + 1}`, rotationY: (i * 1.1) % (Math.PI * 2) }));
  });

  generateMapWideScatterPoints(12, terrain.size, Math.round(trackRx * 31 + trackRz * 17), 9).forEach((pt, i) => {
    const spot = findClearSpot(pt.x, pt.z, 1.6);
    const isRobot = i % 3 === 0;
    objs.push(spawnObj(isRobot ? 'robot_unit' : 'citizen', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: isRobot ? `RoboCop Cyber #${i + 1}` : `Superhero Petir #${i + 1}`, color: RAINBOW_HEX[(i + 2) % RAINBOW_HEX.length], rotationY: (i * 0.9) % (Math.PI * 2) }));
  });

  generateMapWideScatterPoints(52, terrain.size, Math.round(trackRx * 37 + trackRz * 19), 9).forEach((pt, i) => {
    const ch = ALPHABET_LETTERS[i % ALPHABET_LETTERS.length];
    const spot = findClearSpot(pt.x, pt.z, 2.1);
    objs.push(spawnObj('letter_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: `Huruf ${ch}`, decalText: ch, color: RAINBOW_HEX[i % RAINBOW_HEX.length], eduColorName: `HURUF ${ch}`, eduLabelEn: `LETTER ${ch}`, rotationY: (i * 0.5) % (Math.PI * 2) }));
  });

  const wideR = Math.max(trackRx + 18, terrain.size * 0.28);
  for (let i = 0; i < 4; i++) {
    const ch = ALPHABET_LETTERS[i], a = (i / 4) * Math.PI * 2 + 0.35;
    const spot = findClearSpot(Number((Math.cos(a) * wideR).toFixed(1)), Number((Math.sin(a) * wideR).toFixed(1)), 2.0);
    objs.push(spawnObj('letter_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: `Huruf ${ch}`, decalText: ch, color: RAINBOW_HEX[(i * 2) % RAINBOW_HEX.length], eduColorName: `HURUF ${ch}`, eduLabelEn: `LETTER ${ch}`, scale: 1.15 }));
  }

  generateMapWideScatterPoints(30, terrain.size, Math.round(trackRx * 43 + trackRz * 23), 9).forEach((pt, i) => {
    const def = SHAPE_DEFS[i % SHAPE_DEFS.length];
    const spot = findClearSpot(pt.x, pt.z, 2.2);
    objs.push(spawnObj('shape_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: def.labelEn, decalText: def.id, color: def.defaultColor, eduColorName: def.labelId.toUpperCase(), eduLabelEn: def.labelEn.toUpperCase(), rotationY: (i * 0.6) % (Math.PI * 2) }));
  });

  ['triangle', 'star', 'diamond', 'heart'].forEach((sid, i) => {
    const def = SHAPE_DEFS.find((d) => d.id === sid) ?? SHAPE_DEFS[0];
    const a = (i / 4) * Math.PI * 2 + 1.05;
    const spot = findClearSpot(Number((Math.cos(a) * wideR * 0.92).toFixed(1)), Number((Math.sin(a) * wideR * 0.92).toFixed(1)), 2.0);
    objs.push(spawnObj('shape_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: def.labelEn, decalText: def.id, color: def.defaultColor, eduColorName: def.labelId.toUpperCase(), eduLabelEn: def.labelEn.toUpperCase(), scale: 1.2 }));
  });

  generateMapWideScatterPoints(20, terrain.size, Math.round(trackRx * 53 + trackRz * 29), 9).forEach((pt, i) => {
    const n = NUMBER_VALUES[i % NUMBER_VALUES.length];
    const spot = findClearSpot(pt.x, pt.z, 2.1);
    objs.push(spawnObj('number_block', { x: spot.x, y: bilinearHeight(terrain, spot.x, spot.z), z: spot.z }, { name: `Number ${n}`, decalText: String(n), color: RAINBOW_HEX[(i + 4) % RAINBOW_HEX.length], eduColorName: getNumberWordId(n).toUpperCase(), eduLabelEn: getNumberWordEn(n).toUpperCase(), rotationY: (i * 0.45) % (Math.PI * 2) }));
  });

  objs.push(spawnObj('color_tunnel', { x: 0, y: bilinearHeight(terrain, 0, -trackRz), z: -trackRz }, { name: 'Terowongan Warna', color: '#a855f7', rotationY: Math.PI / 2 }));
  return objs;
}
