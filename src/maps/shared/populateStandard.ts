import type { SceneObject } from '../../sim/types.ts';
import { ALPHABET_LETTERS, generateMapWideScatterPoints, SHAPE_DEFS } from '../../sim/pluggable.ts';
import { getNumberWordEn, getNumberWordId, NUMBER_VALUES } from '../../sim/edu.ts';
import { RAINBOW_HEX, spawnObj, type MapTerrainSpawnOpts } from './core.ts';
import { populateScatteredParkedVehicles } from './parkedVehicles.ts';

export function populateStandardMapProps(
  list: SceneObject[],
  mapSize: number,
  seedBase: number,
  tunnelSpec: { x: number; z: number; rotationY: number },
  terrainOpts?: MapTerrainSpawnOpts,
): SceneObject[] {
  populateScatteredParkedVehicles(list, mapSize, seedBase + 19, { ...terrainOpts, avoidTunnel: tunnelSpec });

  const findClearPropSpot = (baseX: number, baseZ: number, pad: number): { x: number; z: number } => {
    const isBlocked = (tx: number, tz: number) =>
      list.some((o) => {
        if (o.assetId === 'road_strip' || o.assetId === 'hot_air_balloon' || o.assetId === 'ring_gate') return false;
        return Math.hypot(o.position.x - tx, o.position.z - tz) < Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale + pad;
      });
    if (!isBlocked(baseX, baseZ)) return { x: baseX, z: baseZ };
    for (let step = 1; step <= 18; step++) {
      const ang = step * 0.9, dist = 2.8 + step * 1.4;
      const tx = Number((baseX + Math.cos(ang) * dist).toFixed(1));
      const tz = Number((baseZ + Math.sin(ang) * dist).toFixed(1));
      if (!isBlocked(tx, tz)) return { x: tx, z: tz };
    }
    return { x: baseX, z: baseZ };
  };

  generateMapWideScatterPoints(48, mapSize, seedBase + 101, 10).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 1.9);
    list.push(spawnObj('physics_ball', { x: spot.x, y: 0, z: spot.z }, {
      name: `Bola Warna #${i + 1}`, color: RAINBOW_HEX[i % RAINBOW_HEX.length], scale: i % 4 === 0 ? 1.45 : i % 2 === 0 ? 1.18 : 1.0,
    }));
  });

  generateMapWideScatterPoints(64, mapSize, seedBase + 207, 11).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 1.6);
    list.push(spawnObj('crate', { x: spot.x, y: 0, z: spot.z }, {
      name: `Kotak Warna #${i + 1}`, color: RAINBOW_HEX[(i * 3) % RAINBOW_HEX.length], rotationY: (i * 0.7) % Math.PI,
    }));
  });

  generateMapWideScatterPoints(22, mapSize, seedBase + 313, 18).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 2.8);
    list.push(spawnObj(i % 2 === 0 ? 'oak_tree' : 'pine_tree', { x: spot.x, y: 0, z: spot.z }, {
      name: i % 2 === 0 ? `Pohon Rindang #${i + 1}` : `Pohon Pinus #${i + 1}`, scale: 0.9 + (i % 4) * 0.14,
    }));
  });

  const animalKinds = ['cow', 'sheep', 'horse', 'dog'] as const;
  const animalNames: Record<string, string> = { cow: 'Sapi', sheep: 'Domba', horse: 'Kuda', dog: 'Anjing' };
  generateMapWideScatterPoints(16, mapSize, seedBase + 419, 13).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 2.0);
    const kind = animalKinds[i % animalKinds.length];
    list.push(spawnObj(kind, { x: spot.x, y: 0, z: spot.z }, { name: `${animalNames[kind]} #${i + 1}`, rotationY: (i * 1.1) % (Math.PI * 2) }));
  });

  const shirtColors = ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#ec4899', '#a855f7', '#f97316', '#06b6d4'];
  generateMapWideScatterPoints(12, mapSize, seedBase + 521, 12).forEach((pt, i) => {
    const spot = findClearPropSpot(pt.x, pt.z, 1.5);
    const isRobot = i % 4 === 0;
    list.push(spawnObj(isRobot ? 'robot_unit' : 'citizen', { x: spot.x, y: 0, z: spot.z }, {
      name: isRobot ? `RoboCop Cyber #${i + 1}` : `Superhero Petir #${i + 1}`, color: shirtColors[i % shirtColors.length], rotationY: (i * 0.8) % (Math.PI * 2),
    }));
  });

  generateMapWideScatterPoints(52, mapSize, seedBase + 617, 13).forEach((pt, i) => {
    const ch = ALPHABET_LETTERS[i % ALPHABET_LETTERS.length];
    const spot = findClearPropSpot(pt.x, pt.z, 2.2);
    list.push(spawnObj('letter_block', { x: spot.x, y: 0, z: spot.z }, {
      name: `Huruf ${ch}`, decalText: ch, color: RAINBOW_HEX[i % RAINBOW_HEX.length],
      eduColorName: `HURUF ${ch}`, eduLabelEn: `LETTER ${ch}`, rotationY: (i * 0.45) % (Math.PI * 2),
    }));
  });

  const spread = Math.max(38, mapSize * 0.24);
  const starterLetters: [string, number, number, string][] = [
    ['A', -spread * 0.85, -spread * 0.55, '#ef4444'],
    ['B', spread * 0.9, -spread * 0.72, '#3b82f6'],
    ['C', -spread * 0.68, spread * 0.85, '#22c55e'],
  ];
  starterLetters.forEach(([ch, lx, lz, col]) => {
    const spot = findClearPropSpot(Number(lx.toFixed(1)), Number(lz.toFixed(1)), 2.0);
    list.push(spawnObj('letter_block', { x: spot.x, y: 0, z: spot.z }, { name: `Letter ${ch}`, decalText: ch, color: col, eduColorName: `LETTER ${ch}`, eduLabelEn: `LETTER ${ch}`, rotationY: 0.12 }));
  });

  generateMapWideScatterPoints(30, mapSize, seedBase + 733, 14).forEach((pt, i) => {
    const def = SHAPE_DEFS[i % SHAPE_DEFS.length];
    const spot = findClearPropSpot(pt.x, pt.z, 2.2);
    list.push(spawnObj('shape_block', { x: spot.x, y: 0, z: spot.z }, {
      name: def.labelEn, decalText: def.id, color: def.defaultColor,
      eduColorName: def.labelId.toUpperCase(), eduLabelEn: def.labelEn.toUpperCase(), rotationY: (i * 0.55) % (Math.PI * 2),
    }));
  });

  const starterShapes: [string, number, number][] = [
    ['triangle', spread * 0.75, spread * 0.62],
    ['star', -spread * 0.92, -spread * 0.18],
    ['heart', spread * 0.42, -spread * 0.95],
  ];
  starterShapes.forEach(([shapeId, sx, sz]) => {
    const def = SHAPE_DEFS.find((d) => d.id === shapeId) ?? SHAPE_DEFS[0];
    const spot = findClearPropSpot(Number(sx.toFixed(1)), Number(sz.toFixed(1)), 2.0);
    list.push(spawnObj('shape_block', { x: spot.x, y: 0, z: spot.z }, {
      name: def.labelEn, decalText: def.id, color: def.defaultColor,
      eduColorName: def.labelId.toUpperCase(), eduLabelEn: def.labelEn.toUpperCase(), scale: 1.15,
    }));
  });

  generateMapWideScatterPoints(20, mapSize, seedBase + 859, 14).forEach((pt, i) => {
    const n = NUMBER_VALUES[i % NUMBER_VALUES.length];
    const spot = findClearPropSpot(pt.x, pt.z, 2.2);
    list.push(spawnObj('number_block', { x: spot.x, y: 0, z: spot.z }, {
      name: `Number ${n}`, decalText: String(n), color: RAINBOW_HEX[(i + 1) % RAINBOW_HEX.length],
      eduColorName: getNumberWordId(n).toUpperCase(), eduLabelEn: getNumberWordEn(n).toUpperCase(), rotationY: (i * 0.4) % (Math.PI * 2),
    }));
  });

  const starterNums: [number, number, number, string][] = [
    [1, -spread * 0.45, -spread * 0.92, '#3b82f6'],
    [2, spread * 0.95, spread * 0.15, '#f97316'],
    [3, -spread * 0.55, spread * 0.48, '#a855f7'],
  ];
  starterNums.forEach(([n, nx, nz, col]) => {
    const spot = findClearPropSpot(Number(nx.toFixed(1)), Number(nz.toFixed(1)), 2.0);
    list.push(spawnObj('number_block', { x: spot.x, y: 0, z: spot.z }, {
      name: `Number ${n}`, decalText: String(n), color: col,
      eduColorName: getNumberWordId(n).toUpperCase(), eduLabelEn: getNumberWordEn(n).toUpperCase(), rotationY: 0.08,
    }));
  });

  list.push(spawnObj('color_tunnel', { x: tunnelSpec.x, y: 0, z: tunnelSpec.z }, { name: 'Terowongan Warna', color: '#ec4899', rotationY: tunnelSpec.rotationY }));
  return list;
}
