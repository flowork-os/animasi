import type { GarageBaySpec, GarageMatchRound, ConcreteGarageTheme } from './catalog.ts';
import {
  COLOR_DEFS,
  COLOR_VEHICLES,
  GARAGE_CTA_DEFS,
  ROLE_DEFS,
  SIZE_DEFS,
} from './defs.ts';
import { buildGarageRoundRoute } from './routeLayout.ts';

function pickShuffled<T>(items: readonly T[], count: number, rng: () => number): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function avoidPrevCorrectIdx<T extends { key: string }>(
  ordered: T[],
  targetKey: string,
  prevCorrectIdx: number | null,
): void {
  const idx = ordered.findIndex((o) => o.key === targetKey);
  if (prevCorrectIdx !== null && idx === prevCorrectIdx) {
    const swapIdx = (prevCorrectIdx + 1) % ordered.length;
    [ordered[prevCorrectIdx], ordered[swapIdx]] = [ordered[swapIdx], ordered[prevCorrectIdx]];
  }
}

function attachRouteAndCtas(
  specs: Array<{
    key: string;
    labelId: string;
    labelEn: string;
    icon: string;
    colorHex: string;
    accentHex: string;
    glowHex: string;
    doorHeightScale: number;
    isCorrect: boolean;
  }>,
  roundIndex: number,
  roundSeed: number,
  terrainSize: number,
  rng: () => number,
): { bays: GarageBaySpec[]; route: ReturnType<typeof buildGarageRoundRoute> } {
  const baseAdSlotIndex = roundIndex * 3;
  const route = buildGarageRoundRoute({
    roundIndex,
    seed: roundSeed,
    terrainSize,
    rng,
  });

  const bays: GarageBaySpec[] = specs.map((s, idx) => {
    const stop = route.stops[idx];
    const cta = GARAGE_CTA_DEFS[idx % GARAGE_CTA_DEFS.length];
    return {
      bayIndex: idx,
      ...s,
      ...stop,
      ctaKey: cta.key,
      ctaLabel: cta.labelId,
      ctaIcon: cta.icon,
      ctaBadgeColor: cta.badgeColor,
      ctaBadgeAccent: cta.badgeAccent,
      ctaVoiceId: cta.voicePromptId,
      ctaVoiceEn: cta.voicePromptEn,
      ctaDisplayId: cta.displayPromptId,
      ctaDisplayEn: cta.displayPromptEn,
      adSlotIndex: baseAdSlotIndex + idx,
    };
  });

  return { bays, route };
}

export function buildGarageRound(
  roundIndex: number,
  theme: ConcreteGarageTheme,
  rng: () => number,
  prevKey: string | null,
  prevCorrectIdx: number | null,
  terrainSize: number,
  baseSeed: number,
): { round: GarageMatchRound; chosenKey: string; chosenCorrectIdx: number } {
  const roundSeed = (baseSeed + roundIndex * 7919) >>> 0;

  if (theme === 'role') {
    const candidates = ROLE_DEFS.filter((r) => r.key !== prevKey);
    const target = candidates[Math.floor(rng() * candidates.length)] ?? ROLE_DEFS[0];
    const distractors = pickShuffled(ROLE_DEFS.filter((r) => r.key !== target.key), 2, rng);
    const ordered = pickShuffled([target, ...distractors], 3, rng);
    avoidPrevCorrectIdx(ordered, target.key, prevCorrectIdx);
    const { bays, route } = attachRouteAndCtas(
      ordered.map((o) => ({
        key: o.key, labelId: o.bayId, labelEn: o.bayEn, icon: o.bayIcon,
        colorHex: o.colorHex, accentHex: o.accentHex, glowHex: o.glowHex,
        doorHeightScale: o.sizeKey === 'large' ? 1.15 : 0.96, isCorrect: o.key === target.key,
      })),
      roundIndex, roundSeed, terrainSize, rng,
    );
    const correctBayIndex = bays.findIndex((b) => b.isCorrect);
    return {
      chosenKey: target.key,
      chosenCorrectIdx: correctBayIndex,
      round: {
        roundIndex, roundSeed, theme,
        vehicle: { assetId: target.assetId, labelId: target.vehId, labelEn: target.vehEn, emoji: target.vehEmoji, soundClass: target.soundClass, hasSiren: target.hasSiren, tintHex: null, sizeKey: target.sizeKey, scale: 1.08 },
        bays, correctBayIndex, wrongBayIndex: bays.find((b) => !b.isCorrect)?.bayIndex ?? null,
        startX: route.startX, startZ: route.startZ, startHeadingRad: route.startHeadingRad, zoneAngleRad: route.zoneAngleRad,
        promptId: `Di manakah garasi ${target.vehId}?`,
        promptEn: `Where is the ${target.vehEn} garage?`,
        wrongId: `Ups! Itu bukan garasi ${target.vehId}!`,
        wrongEn: `Oops! That's not the ${target.bayEn}!`,
        praiseId: `Hebat! ${target.vehId} parkir di ${target.bayId}!`,
        praiseEn: `Great job! ${target.vehEn} parked at the ${target.bayEn}!`,
        adSlotIndex: roundIndex * 3,
      },
    };
  }

  if (theme === 'color') {
    const candidates = COLOR_DEFS.filter((c) => c.key !== prevKey);
    const target = candidates[Math.floor(rng() * candidates.length)] ?? COLOR_DEFS[0];
    const distractors = pickShuffled(COLOR_DEFS.filter((c) => c.key !== target.key), 2, rng);
    const ordered = pickShuffled([target, ...distractors], 3, rng);
    avoidPrevCorrectIdx(ordered, target.key, prevCorrectIdx);
    const veh = COLOR_VEHICLES[Math.floor(rng() * COLOR_VEHICLES.length)];
    const { bays, route } = attachRouteAndCtas(
      ordered.map((o) => ({
        key: o.key, labelId: o.id, labelEn: o.en, icon: o.icon,
        colorHex: o.hex, accentHex: o.accent, glowHex: o.glow, doorHeightScale: 0.96, isCorrect: o.key === target.key,
      })),
      roundIndex, roundSeed, terrainSize, rng,
    );
    const correctBayIndex = bays.findIndex((b) => b.isCorrect);
    return {
      chosenKey: target.key,
      chosenCorrectIdx: correctBayIndex,
      round: {
        roundIndex, roundSeed, theme,
        vehicle: { assetId: veh.assetId, labelId: `${veh.id} ${target.id}`, labelEn: `${target.en} ${veh.en}`, emoji: veh.emoji, soundClass: veh.soundClass, hasSiren: veh.hasSiren, tintHex: target.hex, sizeKey: 'medium', scale: veh.scale },
        bays, correctBayIndex, wrongBayIndex: bays.find((b) => !b.isCorrect)?.bayIndex ?? null,
        startX: route.startX, startZ: route.startZ, startHeadingRad: route.startHeadingRad, zoneAngleRad: route.zoneAngleRad,
        promptId: `Di manakah garasi warna ${target.id}?`,
        promptEn: `Where is the ${target.en} garage?`,
        wrongId: `Ups! Warnanya belum sama!`,
        wrongEn: `Oops! Wrong color!`,
        praiseId: `Hebat! ${veh.id} ${target.id} masuk garasi ${target.id}!`,
        praiseEn: `Awesome! ${target.en} ${veh.en} parked in ${target.en}!`,
        adSlotIndex: roundIndex * 3,
      },
    };
  }

  const candidates = SIZE_DEFS.filter((s) => s.key !== prevKey);
  const target = candidates[Math.floor(rng() * candidates.length)] ?? SIZE_DEFS[0];
  const ordered = pickShuffled(SIZE_DEFS, 3, rng);
  avoidPrevCorrectIdx(ordered, target.key, prevCorrectIdx);
  const { bays, route } = attachRouteAndCtas(
    ordered.map((o) => ({
      key: o.key, labelId: o.id, labelEn: o.en, icon: o.icon,
      colorHex: o.hex, accentHex: o.accent, glowHex: o.glow, doorHeightScale: o.doorHeightScale, isCorrect: o.key === target.key,
    })),
    roundIndex, roundSeed, terrainSize, rng,
  );
  const correctBayIndex = bays.findIndex((b) => b.isCorrect);
  return {
    chosenKey: target.key,
    chosenCorrectIdx: correctBayIndex,
    round: {
      roundIndex, roundSeed, theme,
      vehicle: { assetId: target.veh.assetId, labelId: target.veh.id, labelEn: target.veh.en, emoji: target.veh.emoji, soundClass: target.veh.soundClass, hasSiren: target.veh.hasSiren, tintHex: target.hex, sizeKey: target.key, scale: target.veh.scale },
      bays, correctBayIndex, wrongBayIndex: bays.find((b) => !b.isCorrect)?.bayIndex ?? null,
      startX: route.startX, startZ: route.startZ, startHeadingRad: route.startHeadingRad, zoneAngleRad: route.zoneAngleRad,
      promptId: `Di manakah pintu garasi ${target.id}?`,
      promptEn: `Where is the ${target.en} garage door?`,
      wrongId: `Ups! Ukurannya tidak pas!`,
      wrongEn: `Oops! Wrong size!`,
      praiseId: `Pintar! ${target.veh.id} pas di garasi ${target.id}!`,
      praiseEn: `Nice! ${target.veh.en} fits the ${target.en} garage!`,
      adSlotIndex: roundIndex * 3,
    },
  };
}
