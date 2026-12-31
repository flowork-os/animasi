import type { EpisodeFormatPreset, EpisodeLang } from '../eduAutoDirector.ts';
import {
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
  routeDist: number;
}

export interface ConvoyOrderEpisodePlan {
  seed: number;
  sequenceMode: ConvoySequenceMode;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  terrainSize: number;
  leader: ConvoyLeaderDef;
  items: ConvoyOrderItem[];
  path: TrailSample[];
  totalLength: number;
  finishGate: {
    x: number;
    z: number;
    rotY: number;
    routeDist: number;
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

function buildWindingTrail(
  terrainSize: number,
  seed: number,
  itemCount: number,
  rng: () => number,
): TrailSample[] {
  const safeHalf = Math.max(42, Math.min(72, terrainSize * 0.34));
  const rx = Math.max(30, safeHalf * (0.78 + rng() * 0.14));
  const rz = Math.max(26, safeHalf * (0.72 + rng() * 0.16));
  const phase = rng() * Math.PI * 2;
  const dir = seed % 2 === 0 ? 1 : -1;
  const lobeFreq = itemCount > 8 ? 3 : 2;
  const lobeAmp = 0.14 + rng() * 0.08;
  // Slightly less than a full circle so the finish gate sits clearly ahead of the start
  const spanRad = Math.PI * (itemCount > 10 ? 2.45 : 1.72);
  const sampleCount = Math.max(140, itemCount * 22);

  const raw: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= sampleCount; i++) {
    const u = i / sampleCount;
    const angle = phase + dir * u * spanRad;
    const radialScale = 1 + Math.sin(u * Math.PI * 2 * lobeFreq + phase * 0.5) * lobeAmp;
    raw.push({
      x: Math.cos(angle) * rx * radialScale,
      z: Math.sin(angle) * rz * radialScale,
    });
  }

  const samples: TrailSample[] = [];
  let accDist = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i > 0) {
      accDist += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].z - raw[i - 1].z);
    }
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    // Vehicle local -Z is forward => rotY = atan2(-(dx), -(dz))
    const rotY = Math.atan2(-(next.x - prev.x), -(next.z - prev.z));
    samples.push({ x: raw[i].x, z: raw[i].z, rotY, dist: accDist });
  }
  return samples;
}

function sampleByDistance(path: readonly TrailSample[], dist: number): TrailSample {
  if (dist <= 0) return path[0];
  const last = path[path.length - 1];
  if (dist >= last.dist) return last;
  let lo = 0;
  let hi = path.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (path[mid].dist <= dist) lo = mid;
    else hi = mid;
  }
  const a = path[lo];
  const b = path[hi];
  const t = b.dist > a.dist ? (dist - a.dist) / (b.dist - a.dist) : 0;
  const dRot = Math.atan2(Math.sin(b.rotY - a.rotY), Math.cos(b.rotY - a.rotY));
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    rotY: a.rotY + dRot * t,
    dist,
  };
}

/**
 * Generates a unique, scenic sequential block-collecting convoy episode across
 * randomized map quadrants so Shorts videos never look duplicated.
 */
export function buildConvoyOrderEpisodePlan(opts: {
  seed: number;
  sequenceMode: ConvoySequenceMode;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  itemCount?: number;
  terrainSize?: number;
  prevLeaderAssetId?: string | null;
}): ConvoyOrderEpisodePlan {
  const rng = mulberry32(opts.seed);
  const terrainSize = Math.max(110, Math.min(420, opts.terrainSize ?? 200));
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
    opts.sequenceMode === 'numbers_10' || opts.format === 'short_9_16' && rng() < 0.55
      ? 0
      : Math.floor(rng() * (maxOffset + 1));

  const tokens = buildSequenceTokens(opts.sequenceMode, count, startOffset);
  const leaderPool = CONVOY_LEADERS.filter((l) => l.assetId !== opts.prevLeaderAssetId);
  const leader = leaderPool[Math.floor(rng() * leaderPool.length)] ?? CONVOY_LEADERS[0];

  const path = buildWindingTrail(terrainSize, opts.seed, tokens.length, rng);
  const totalLength = path[path.length - 1].dist;

  // Spread pickup blocks evenly between 14% and 84% of the path; finish gate at 94%
  const startDist = totalLength * 0.14;
  const endDist = totalLength * 0.84;
  const stepDist = tokens.length > 1 ? (endDist - startDist) / (tokens.length - 1) : 0;

  const items: ConvoyOrderItem[] = tokens.map((tok, i) => {
    const routeDist = startDist + i * stepDist;
    const pt = sampleByDistance(path, routeDist);
    const col = CONVOY_COLORS[Math.abs(Math.trunc(i + opts.seed)) % CONVOY_COLORS.length] ?? CONVOY_COLORS[0];
    return {
      index: i,
      token: tok.token,
      kind: tok.kind,
      numericValue: tok.numericValue,
      colorHex: col.hex,
      accentHex: col.accent,
      x: pt.x,
      z: pt.z,
      headingRad: pt.rotY,
      routeDist,
    };
  });

  const finishDist = totalLength * 0.94;
  const finishPt = sampleByDistance(path, finishDist);
  const firstTok = tokens[0].token;
  const lastTok = tokens[tokens.length - 1].token;
  const isLetter = opts.sequenceMode === 'letters_az';

  return {
    seed: opts.seed,
    sequenceMode: opts.sequenceMode,
    lang: opts.lang,
    format: opts.format,
    terrainSize,
    leader,
    items,
    path,
    totalLength,
    finishGate: {
      x: finishPt.x,
      z: finishPt.z,
      rotY: finishPt.rotY,
      routeDist: finishDist,
      adSlotIndex: Math.abs(opts.seed) % 6,
    },
    introPromptId: isLetter
      ? `Ayo kumpulkan huruf ${firstTok} sampai ${lastTok}!`
      : `Ayo kumpulkan angka ${firstTok} sampai ${lastTok}!`,
    introPromptEn: isLetter
      ? `Let's collect letters ${firstTok} to ${lastTok}!`
      : `Let's collect numbers ${firstTok} to ${lastTok}!`,
    praiseId: isLetter
      ? `Hebat! ${leader.labelId} merakit huruf ${firstTok} sampai ${lastTok}!`
      : `Hebat! ${leader.labelId} merakit angka ${firstTok} sampai ${lastTok}!`,
    praiseEn: isLetter
      ? `Awesome! ${leader.labelEn} built the ${firstTok} to ${lastTok} train!`
      : `Awesome! ${leader.labelEn} built the ${firstTok} to ${lastTok} train!`,
  };
}
