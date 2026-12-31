import type { EpisodeFormatPreset, EpisodeLang } from '../eduAutoDirector.ts';
import {
  buildCustomTokens,
  buildSequenceTokens,
  CONVOY_COLORS,
  CONVOY_LEADERS,
  type ConvoyLeaderDef,
  type ConvoySequenceMode,
} from './defs.ts';

export interface TrailSample {
  x: number;
  z: number;
  rotY: number;
  dist: number;
}

export interface ConvoyOrderItem {
  index: number;
  token: string;
  kind: 'number' | 'letter';
  numericValue?: number;
  colorHex: string;
  accentHex: string;
  x: number;
  z: number;
  headingRad: number;
  adSlotIndex?: number;
}

export interface ConvoyOrderEpisodePlan {
  seed: number;
  sequenceMode: ConvoySequenceMode;
  customWord?: string;
  customQueueIndex?: number;
  customQueueTotal?: number;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  terrainSize: number;
  leader: ConvoyLeaderDef;
  spawn: { x: number; z: number; rotY: number };
  items: ConvoyOrderItem[];
  finishGate: {
    x: number;
    z: number;
    rotY: number;
    adSlotIndex: number;
  };
  introPromptId: string;
  introPromptEn: string;
  praiseId: string;
  praiseEn: string;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickScatteredPoint(
  rng: () => number,
  safeHalf: number,
  existing: ReadonlyArray<{ x: number; z: number }>,
  minGap: number,
  anchor?: { x: number; z: number },
): { x: number; z: number } {
  let best = { x: (rng() * 2 - 1) * safeHalf, z: (rng() * 2 - 1) * safeHalf };
  let bestMinDist = -1;

  for (let attempt = 0; attempt < 48; attempt++) {
    let x = (rng() * 2 - 1) * safeHalf;
    let z = (rng() * 2 - 1) * safeHalf;
    // Gently bias consecutive points across the map so the vehicle really explores
    if (anchor && attempt < 28) {
      const ang = Math.atan2(-anchor.z, -anchor.x) + (rng() * 2 - 1) * 1.65;
      const dist = Math.min(safeHalf * 1.35, Math.max(minGap + 6, safeHalf * (0.62 + rng() * 0.65)));
      x = Math.max(-safeHalf, Math.min(safeHalf, anchor.x + Math.cos(ang) * dist));
      z = Math.max(-safeHalf, Math.min(safeHalf, anchor.z + Math.sin(ang) * dist));
    }
    let minD = Infinity;
    for (const p of existing) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < minD) minD = d;
    }
    if (minD >= minGap) return { x, z };
    if (minD > bestMinDist) {
      bestMinDist = minD;
      best = { x, z };
    }
  }
  return best;
}

/**
 * Generates a free-roam convoy episode with blocks scattered randomly across
 * open map terrain (no fixed road track) so every video explores differently.
 */
export function buildConvoyOrderEpisodePlan(opts: {
  seed: number;
  sequenceMode: ConvoySequenceMode;
  customText?: string;
  customQueueIndex?: number;
  customQueueTotal?: number;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  itemCount?: number;
  terrainSize?: number;
  prevLeaderAssetId?: string | null;
}): ConvoyOrderEpisodePlan {
  const safeSeed = (opts.seed >>> 0) || 1;
  const rng = mulberry32(safeSeed);
  const terrainSize = Math.max(110, Math.min(420, opts.terrainSize ?? 200));
  const safeHalf = Math.max(38, Math.min(78, terrainSize * 0.34));

  const customBuilt = opts.sequenceMode === 'custom' ? buildCustomTokens(opts.customText ?? '') : null;
  const defaultCount =
    opts.format === 'short_9_16'
      ? 6
      : opts.sequenceMode === 'numbers_20'
        ? 12
        : 10;
  const count = opts.itemCount ?? defaultCount;
  const maxOffset =
    opts.sequenceMode === 'letters_az'
      ? Math.max(0, 26 - count)
      : opts.sequenceMode === 'numbers_20'
        ? Math.max(0, 20 - count)
        : Math.max(0, 10 - count);
  const startOffset =
    opts.sequenceMode === 'numbers_10' || (opts.format === 'short_9_16' && rng() < 0.55)
      ? 0
      : Math.floor(rng() * (maxOffset + 1));

  const tokens = customBuilt
    ? customBuilt.tokens
    : buildSequenceTokens(opts.sequenceMode, count, startOffset, opts.customText);

  const leaderPool = CONVOY_LEADERS.filter((l) => l.assetId !== opts.prevLeaderAssetId);
  const leader = leaderPool[Math.floor(rng() * leaderPool.length)] ?? CONVOY_LEADERS[0];

  // Start leader in a random outer quadrant facing loosely toward the first block
  const spawnAng = rng() * Math.PI * 2;
  const spawnR = safeHalf * (0.45 + rng() * 0.38);
  const spawnPos = { x: Math.cos(spawnAng) * spawnR, z: Math.sin(spawnAng) * spawnR };
  const occupied: Array<{ x: number; z: number }> = [spawnPos];

  const minGap = Math.max(15, Math.min(24, terrainSize * 0.11));
  const adStep = Math.max(2, Math.ceil(tokens.length / 3));
  let adCounter = safeSeed % 6;
  const items: ConvoyOrderItem[] = tokens.map((tok, i) => {
    const anchor = occupied[occupied.length - 1];
    const pt = pickScatteredPoint(rng, safeHalf, occupied, i === 0 ? Math.max(20, minGap) : minGap, anchor);
    occupied.push(pt);
    const col = CONVOY_COLORS[Math.abs(Math.trunc(i + safeSeed)) % CONVOY_COLORS.length] ?? CONVOY_COLORS[0];
    // Place drive-through Reklame arches on multiple pickup checkpoints (starting at the first block)
    const hasAdGate = i === 0 || (i % adStep === 0 && i < tokens.length - 1);
    const adSlotIndex = hasAdGate ? (adCounter++) : undefined;
    return {
      index: i,
      token: tok.token,
      kind: tok.kind,
      numericValue: tok.numericValue,
      colorHex: col.hex,
      accentHex: col.accent,
      x: pt.x,
      z: pt.z,
      headingRad: Math.atan2(-(pt.x - anchor.x), -(pt.z - anchor.z)),
      adSlotIndex,
    };
  });

  const first = items[0];
  const spawnRotY = first ? Math.atan2(-(first.x - spawnPos.x), -(first.z - spawnPos.z)) : 0;

  const last = items[items.length - 1];
  const prev = items.length > 1 ? items[items.length - 2] : { x: spawnPos.x, z: spawnPos.z };
  const outDx = last.x - prev.x;
  const outDz = last.z - prev.z;
  const outLen = Math.hypot(outDx, outDz) || 1;
  const gateDist = 20;
  let gx = last.x + (outDx / outLen) * gateDist;
  let gz = last.z + (outDz / outLen) * gateDist;
  if (Math.hypot(gx, gz) > safeHalf * 1.05) {
    gx = last.x - (last.x / (Math.hypot(last.x, last.z) || 1)) * gateDist;
    gz = last.z - (last.z / (Math.hypot(last.x, last.z) || 1)) * gateDist;
  }
  const gateRotY = Math.atan2(-(gx - last.x), -(gz - last.z));

  const firstTok = tokens[0].token;
  const lastTok = tokens[tokens.length - 1].token;
  const isCustom = opts.sequenceMode === 'custom' && customBuilt !== null;
  const isLetter = opts.sequenceMode === 'letters_az';
  const word = customBuilt?.displayWord ?? '';

  return {
    seed: safeSeed,
    sequenceMode: opts.sequenceMode,
    customWord: isCustom ? word : undefined,
    customQueueIndex: isCustom ? opts.customQueueIndex : undefined,
    customQueueTotal: isCustom ? opts.customQueueTotal : undefined,
    lang: opts.lang,
    format: opts.format,
    terrainSize,
    leader,
    spawn: { x: spawnPos.x, z: spawnPos.z, rotY: spawnRotY },
    items,
    finishGate: {
      x: gx,
      z: gz,
      rotY: gateRotY,
      adSlotIndex: safeSeed % 6,
    },
    introPromptId: isCustom
      ? `Ayo cari dan rakit ${word}!`
      : isLetter
        ? `Ayo keliling cari huruf ${firstTok} sampai ${lastTok}!`
        : `Ayo keliling cari angka ${firstTok} sampai ${lastTok}!`,
    introPromptEn: isCustom
      ? `Let's find and spell ${word}!`
      : isLetter
        ? `Let's roam and find letters ${firstTok} to ${lastTok}!`
        : `Let's roam and find numbers ${firstTok} to ${lastTok}!`,
    praiseId: isCustom
      ? `Hebat! ${leader.labelId} berhasil merakit ${word}!`
      : isLetter
        ? `Hebat! ${leader.labelId} merakit huruf ${firstTok} sampai ${lastTok}!`
        : `Hebat! ${leader.labelId} merakit angka ${firstTok} sampai ${lastTok}!`,
    praiseEn: isCustom
      ? `Awesome! ${leader.labelEn} spelled ${word}!`
      : isLetter
        ? `Awesome! ${leader.labelEn} built the ${firstTok} to ${lastTok} train!`
        : `Awesome! ${leader.labelEn} built the ${firstTok} to ${lastTok} train!`,
  };
}
