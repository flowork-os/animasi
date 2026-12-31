import type { EpisodeFormatPreset, EpisodeLang } from '../eduAutoDirector.ts';
import type { EngineSoundClass } from '../types/primitives.ts';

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
  entryX: number;
  entryZ: number;
  parkX: number;
  parkZ: number;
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
  theme: ConcreteGarageTheme;
  vehicle: GarageVehicleSpec;
  bays: GarageBaySpec[];
  correctBayIndex: number;
  wrongBayIndex: number | null;
  startX: number;
  startZ: number;
  startHeadingRad: number;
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
  rounds: GarageMatchRound[];
  anchorX: number;
  anchorZ: number;
}

import { COLOR_DEFS, COLOR_VEHICLES, ROLE_DEFS, SIZE_DEFS } from './defs.ts';

export const GARAGE_BAY_SPACING = 9.4;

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

function pickShuffled<T>(items: readonly T[], count: number, rng: () => number): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function buildBays(
  specs: Array<{ key: string; labelId: string; labelEn: string; icon: string; colorHex: string; accentHex: string; glowHex: string; doorHeightScale: number; isCorrect: boolean }>,
): GarageBaySpec[] {
  const mid = (specs.length - 1) * 0.5;
  return specs.map((s, idx) => {
    const bayX = (idx - mid) * GARAGE_BAY_SPACING;
    return {
      bayIndex: idx,
      ...s,
      bayX,
      bayZ: -10.5,
      entryX: bayX,
      entryZ: 1.8,
      parkX: bayX,
      parkZ: -9.8,
    };
  });
}

function makeRound(
  roundIndex: number,
  theme: ConcreteGarageTheme,
  rng: () => number,
  prevKey: string | null,
): { round: GarageMatchRound; chosenKey: string } {
  const tryWrongFirst = roundIndex > 0 ? rng() < 0.72 : true;
  const startX = (rng() - 0.5) * 4.2;
  const startZ = 8.8;
  const startHeadingRad = 0;

  if (theme === 'role') {
    const candidates = ROLE_DEFS.filter((r) => r.key !== prevKey);
    const target = candidates[Math.floor(rng() * candidates.length)] ?? ROLE_DEFS[0];
    const distractors = pickShuffled(ROLE_DEFS.filter((r) => r.key !== target.key), 2, rng);
    const ordered = pickShuffled([target, ...distractors], 3, rng);
    const bays = buildBays(ordered.map((o) => ({
      key: o.key,
      labelId: o.bayId,
      labelEn: o.bayEn,
      icon: o.bayIcon,
      colorHex: o.colorHex,
      accentHex: o.accentHex,
      glowHex: o.glowHex,
      doorHeightScale: o.sizeKey === 'large' ? 1.15 : 0.96,
      isCorrect: o.key === target.key,
    })));
    const correctBayIndex = bays.findIndex((b) => b.isCorrect);
    const wrongChoices = bays.filter((b) => !b.isCorrect).map((b) => b.bayIndex);
    const wrongBayIndex = tryWrongFirst ? wrongChoices[Math.floor(rng() * wrongChoices.length)] : null;
    return {
      chosenKey: target.key,
      round: {
        roundIndex, theme,
        vehicle: { assetId: target.assetId, labelId: target.vehId, labelEn: target.vehEn, emoji: target.vehEmoji, soundClass: target.soundClass, hasSiren: target.hasSiren, tintHex: null, sizeKey: target.sizeKey, scale: 1.08 },
        bays, correctBayIndex, wrongBayIndex, startX, startZ, startHeadingRad,
        promptId: `Di mana ${target.vehId} harus parkir?`,
        promptEn: `Where should the ${target.vehEn} park?`,
        wrongId: `Ups! Itu bukan ${target.bayId}!`,
        wrongEn: `Oops! That's not the ${target.bayEn}!`,
        praiseId: `Hebat! ${target.vehId} parkir di ${target.bayId}!`,
        praiseEn: `Great job! ${target.vehEn} parked at the ${target.bayEn}!`,
        adSlotIndex: roundIndex,
      },
    };
  }

  if (theme === 'color') {
    const candidates = COLOR_DEFS.filter((c) => c.key !== prevKey);
    const target = candidates[Math.floor(rng() * candidates.length)] ?? COLOR_DEFS[0];
    const distractors = pickShuffled(COLOR_DEFS.filter((c) => c.key !== target.key), 2, rng);
    const ordered = pickShuffled([target, ...distractors], 3, rng);
    const veh = COLOR_VEHICLES[Math.floor(rng() * COLOR_VEHICLES.length)];
    const bays = buildBays(ordered.map((o) => ({
      key: o.key, labelId: o.id, labelEn: o.en, icon: o.icon,
      colorHex: o.hex, accentHex: o.accent, glowHex: o.glow, doorHeightScale: 0.96, isCorrect: o.key === target.key,
    })));
    const correctBayIndex = bays.findIndex((b) => b.isCorrect);
    const wrongChoices = bays.filter((b) => !b.isCorrect).map((b) => b.bayIndex);
    const wrongBayIndex = tryWrongFirst ? wrongChoices[Math.floor(rng() * wrongChoices.length)] : null;
    return {
      chosenKey: target.key,
      round: {
        roundIndex, theme,
        vehicle: { assetId: veh.assetId, labelId: `${veh.id} ${target.id}`, labelEn: `${target.en} ${veh.en}`, emoji: veh.emoji, soundClass: veh.soundClass, hasSiren: veh.hasSiren, tintHex: target.hex, sizeKey: 'medium', scale: veh.scale },
        bays, correctBayIndex, wrongBayIndex, startX, startZ, startHeadingRad,
        promptId: `Cari garasi warna ${target.id}!`,
        promptEn: `Find the ${target.en} garage!`,
        wrongId: `Ups! Warnanya belum sama!`,
        wrongEn: `Oops! Wrong color!`,
        praiseId: `Hebat! ${veh.id} ${target.id} masuk garasi ${target.id}!`,
        praiseEn: `Awesome! ${target.en} ${veh.en} parked in ${target.en}!`,
        adSlotIndex: roundIndex,
      },
    };
  }

  const candidates = SIZE_DEFS.filter((s) => s.key !== prevKey);
  const target = candidates[Math.floor(rng() * candidates.length)] ?? SIZE_DEFS[0];
  const ordered = pickShuffled(SIZE_DEFS, 3, rng);
  const bays = buildBays(ordered.map((o) => ({
    key: o.key, labelId: o.id, labelEn: o.en, icon: o.icon,
    colorHex: o.hex, accentHex: o.accent, glowHex: o.glow, doorHeightScale: o.doorHeightScale, isCorrect: o.key === target.key,
  })));
  const correctBayIndex = bays.findIndex((b) => b.isCorrect);
  const wrongChoices = bays.filter((b) => !b.isCorrect).map((b) => b.bayIndex);
  const wrongBayIndex = tryWrongFirst ? wrongChoices[Math.floor(rng() * wrongChoices.length)] : null;
  return {
    chosenKey: target.key,
    round: {
      roundIndex, theme,
      vehicle: { assetId: target.veh.assetId, labelId: target.veh.id, labelEn: target.veh.en, emoji: target.veh.emoji, soundClass: target.veh.soundClass, hasSiren: target.veh.hasSiren, tintHex: target.hex, sizeKey: target.key, scale: target.veh.scale },
      bays, correctBayIndex, wrongBayIndex, startX, startZ, startHeadingRad,
      promptId: `Cari pintu garasi ${target.id}!`,
      promptEn: `Find the ${target.en} garage door!`,
      wrongId: `Ups! Ukurannya tidak pas!`,
      wrongEn: `Oops! Wrong size!`,
      praiseId: `Pintar! ${target.veh.id} pas di garasi ${target.id}!`,
      praiseEn: `Nice! ${target.veh.en} fits the ${target.en} garage!`,
      adSlotIndex: roundIndex,
    },
  };
}

export function buildGarageMatchEpisodePlan(opts: {
  seed: number;
  theme: GarageMatchTheme;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  roundCount?: number;
}): GarageMatchEpisodePlan {
  const rng = mulberry32(opts.seed);
  const count = Math.max(2, Math.min(8, opts.roundCount ?? (opts.format === 'short_9_16' ? 4 : 6)));
  const mixedCycle: ConcreteGarageTheme[] = ['role', 'color', 'size'];
  const rounds: GarageMatchRound[] = [];
  let prevKey: string | null = null;

  for (let i = 0; i < count; i++) {
    const theme: ConcreteGarageTheme =
      opts.theme === 'mixed' ? mixedCycle[i % mixedCycle.length] : opts.theme;
    const made = makeRound(i, theme, rng, prevKey);
    rounds.push(made.round);
    prevKey = made.chosenKey;
  }

  return {
    seed: opts.seed,
    themeSetting: opts.theme,
    lang: opts.lang,
    format: opts.format,
    rounds,
    anchorX: 0,
    anchorZ: 0,
  };
}
