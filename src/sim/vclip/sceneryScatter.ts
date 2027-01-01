export type SceneryItemKind = 'tree' | 'pine' | 'rock' | 'bush' | 'lamp' | 'sakura_tree';

export interface SceneryScatterItem {
  id: string;
  kind: SceneryItemKind;
  x: number;
  z: number;
  scale: number;
  rotY: number;
  tintHex: string;
}

export const SCENERY_EXCLUSION_RADIUS_M = 4.2;
export const SCENERY_MIN_COUNT = 6;
export const SCENERY_MAX_COUNT = 10;

function hashScenery(seed: number, idx: number, salt: number): number {
  let h = (seed ^ Math.imul(idx + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function paletteForMap(mapId: string): { kinds: readonly SceneryItemKind[]; tints: readonly string[] } {
  const id = mapId.toLowerCase();
  if (id.includes('sakura')) return { kinds: ['sakura_tree', 'bush', 'rock'], tints: ['#f9a8d4', '#f472b6', '#6b7280'] };
  if (id.includes('salju') || id.includes('aurora')) return { kinds: ['pine', 'rock'], tints: ['#cbd5e1', '#94a3b8', '#475569'] };
  if (id.includes('kota') || id.includes('shibuya') || id.includes('chinatown') || id.includes('jembatan')) {
    return { kinds: ['lamp', 'tree', 'bush'], tints: ['#94a3b8', '#4b7a4b', '#334155'] };
  }
  if (id.includes('gurun') || id.includes('berapi')) return { kinds: ['rock', 'bush'], tints: ['#9c7c5c', '#6e5c4e', '#4b5563'] };
  return { kinds: ['tree', 'pine', 'bush', 'rock'], tints: ['#3e6e42', '#4c7c48', '#6b7280', '#2f5a38'] };
}

/**
 * Generates 6–10 lightweight scenic props strictly outside the >= 4.2m actor
 * and camera corridor so frames feel alive without ever blocking the hero.
 */
export function buildSceneryScatterPlan(
  seed: number,
  slotIndex: number,
  mapId = 'padang',
): SceneryScatterItem[] {
  const count = SCENERY_MIN_COUNT + (hashScenery(seed, slotIndex, 503) % (SCENERY_MAX_COUNT - SCENERY_MIN_COUNT + 1));
  const { kinds, tints } = paletteForMap(mapId);
  const items: SceneryScatterItem[] = [];

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const h1 = (hashScenery(seed, slotIndex * 31 + i, 509) % 1000) / 1000;
    const h2 = (hashScenery(seed, slotIndex * 31 + i, 521) % 1000) / 1000;
    const h3 = (hashScenery(seed, slotIndex * 31 + i, 523) % 1000) / 1000;
    // Place cleanly outside both actor center and front camera cone
    const x = side * (SCENERY_EXCLUSION_RADIUS_M + 1.4 + h1 * 12.5);
    const z = -22 + h2 * 38;
    const dist = Math.hypot(x, z);
    const safeX = dist < SCENERY_EXCLUSION_RADIUS_M ? side * (SCENERY_EXCLUSION_RADIUS_M + 1.8) : x;
    const kind = kinds[hashScenery(seed, slotIndex + i, 541) % kinds.length];
    const tintHex = tints[hashScenery(seed, slotIndex + i, 547) % tints.length];
    items.push({
      id: `sc_${slotIndex}_${i}`,
      kind,
      x: Math.round(safeX * 100) / 100,
      z: Math.round(z * 100) / 100,
      scale: Number((0.78 + h3 * 0.65).toFixed(2)),
      rotY: Number((h2 * Math.PI * 2).toFixed(2)),
      tintHex,
    });
  }
  return items;
}
