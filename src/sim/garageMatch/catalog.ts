import type { EpisodeFormatPreset, EpisodeLang } from '../eduAutoDirector.ts';
import type { EngineSoundClass } from '../types/primitives.ts';
import type { GarageCtaKey } from './defs.ts';
import { buildGarageRound } from './roundBuilder.ts';

export type GarageMatchTheme = 'role' | 'color' | 'size' | 'mixed';
export type ConcreteGarageTheme = 'role' | 'color' | 'size';
export type GarageSizeKey = 'small' | 'medium' | 'large';

export interface GarageBaySpec {
  bayIndex: number;
  key: string;
  labelId: string;
  labelEn: string;
  icon: string;
  colorHex: string;
  accentHex: string;
  glowHex: string;
  doorHeightScale: number;
  bayX: number;
  bayZ: number;
  headingRad: number;
  entryX: number;
  entryZ: number;
  inspectX: number;
  inspectZ: number;
  parkX: number;
  parkZ: number;
  approachHeadingRad: number;
  ctaKey: GarageCtaKey;
  ctaLabel: string;
  ctaIcon: string;
  ctaBadgeColor: string;
  ctaBadgeAccent: string;
  ctaVoiceId: string;
  ctaVoiceEn: string;
  ctaDisplayId: string;
  ctaDisplayEn: string;
  adSlotIndex: number;
  isCorrect: boolean;
}

export interface GarageVehicleSpec {
  assetId: string;
  labelId: string;
  labelEn: string;
  emoji: string;
  soundClass: EngineSoundClass;
  hasSiren: boolean;
  tintHex: string | null;
  sizeKey: GarageSizeKey;
  scale: number;
}

export interface GarageMatchRound {
  roundIndex: number;
  roundSeed: number;
  theme: ConcreteGarageTheme;
  vehicle: GarageVehicleSpec;
  bays: GarageBaySpec[];
  correctBayIndex: number;
  wrongBayIndex: number | null;
  startX: number;
  startZ: number;
  startHeadingRad: number;
  zoneAngleRad: number;
  praiseId: string;
  praiseEn: string;
  wrongId: string;
  wrongEn: string;
  promptId: string;
  promptEn: string;
  adSlotIndex: number;
}

export interface GarageMatchEpisodePlan {
  seed: number;
  themeSetting: GarageMatchTheme;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  terrainSize: number;
  rounds: GarageMatchRound[];
  anchorX: number;
  anchorZ: number;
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

export function buildGarageMatchEpisodePlan(opts: {
  seed: number;
  theme: GarageMatchTheme;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  roundCount?: number;
  terrainSize?: number;
}): GarageMatchEpisodePlan {
  const rng = mulberry32(opts.seed);
  const terrainSize = Math.max(110, Math.min(420, opts.terrainSize ?? 180));
  const count = Math.max(1, Math.min(6, opts.roundCount ?? (opts.format === 'short_9_16' ? 2 : 4)));
  const mixedCycle: ConcreteGarageTheme[] = ['role', 'color', 'size'];
  const rounds: GarageMatchRound[] = [];
  let prevKey: string | null = null;
  let prevCorrectIdx: number | null = null;

  for (let i = 0; i < count; i++) {
    const theme: ConcreteGarageTheme =
      opts.theme === 'mixed' ? mixedCycle[i % mixedCycle.length] : opts.theme;
    const made = buildGarageRound(i, theme, rng, prevKey, prevCorrectIdx, terrainSize, opts.seed);
    rounds.push(made.round);
    prevKey = made.chosenKey;
    prevCorrectIdx = made.chosenCorrectIdx;
  }

  return {
    seed: opts.seed,
    themeSetting: opts.theme,
    lang: opts.lang,
    format: opts.format,
    terrainSize,
    rounds,
    anchorX: 0,
    anchorZ: 0,
  };
}
