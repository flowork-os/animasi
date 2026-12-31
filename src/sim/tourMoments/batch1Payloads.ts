import { filterCustomItemsForMode, type CustomQuizItemMeta } from '../customQuiz/types.ts';
import { SHADOW_QUIZ_POOL } from '../shadowQuiz/catalog.ts';
import type { TourChoiceOption, TourMomentKind, TourMomentSpec } from './defs.ts';
import { pickWithoutRepeat, type TourVarietyBag } from './variety.ts';

interface ColorPaletteEntry { id: string; hex: string; nameId: string; nameEn: string; }

export const SPLASH_COLORS: readonly ColorPaletteEntry[] = [
  { id: 'red', hex: '#ef4444', nameId: 'Merah', nameEn: 'Red' },
  { id: 'blue', hex: '#3b82f6', nameId: 'Biru', nameEn: 'Blue' },
  { id: 'yellow', hex: '#facc15', nameId: 'Kuning', nameEn: 'Yellow' },
  { id: 'green', hex: '#22c55e', nameId: 'Hijau', nameEn: 'Green' },
  { id: 'purple', hex: '#a855f7', nameId: 'Ungu', nameEn: 'Purple' },
  { id: 'orange', hex: '#f97316', nameId: 'Oranye', nameEn: 'Orange' },
  { id: 'pink', hex: '#ec4899', nameId: 'Pink', nameEn: 'Pink' },
  { id: 'cyan', hex: '#06b6d4', nameId: 'Biru Muda', nameEn: 'Cyan' },
];

const SUBJECT_EMOJI: Record<string, string> = {
  police_car: '🚓', fire_truck: '🚒', ambulance: '🚑', helicopter: '🚁', tank_abrams: '🪖', city_bus: '🚌',
  cow: '🐮', lion: '🦁', elephant: '🐘', duck: '🦆', dog: '🐶', cat: '🐱', horse: '🐴', sheep: '🐑', rooster: '🐓',
};

interface MysterySubject {
  assetId: string; labelId: string; labelEn: string; emoji: string;
  hintId: string; hintEn: string; accent: string;
  soundKind: 'siren' | 'creature' | 'engine';
  sirenKind?: 'police_car' | 'fire_truck' | 'ambulance';
}

// Single source of truth: verified catalog models with real entity audio MP3 bundles
const MYSTERY_SUBJECTS: readonly MysterySubject[] = SHADOW_QUIZ_POOL
  .filter((c) => c.assetId in SUBJECT_EMOJI && c.soundKind !== 'hero' && c.soundKind !== 'custom')
  .map((c) => ({
    assetId: c.assetId, labelId: c.labelId, labelEn: c.labelEn, emoji: SUBJECT_EMOJI[c.assetId],
    hintId: c.hintId, hintEn: c.hintEn, accent: c.accentColor,
    soundKind: c.soundKind === 'siren' ? 'siren' : c.soundKind === 'creature' ? 'creature' : 'engine',
    sirenKind: c.sirenKind,
  }));

function shuffleArray<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shufflePick3<T>(pool: readonly T[], winnerIdx: number, rng: () => number): T[] {
  const others = pool.filter((_, idx) => idx !== winnerIdx);
  const picked: T[] = [pool[winnerIdx]];
  while (picked.length < 3 && others.length > 0) {
    picked.push(others.splice(Math.floor(rng() * others.length), 1)[0]);
  }
  return shuffleArray(picked, rng);
}

export function pickSplashColor(rng: () => number, variety?: TourVarietyBag, avoidCurrentHex = false): { color: ColorPaletteEntry; index: number } {
  if (!variety) {
    const index = Math.floor(rng() * SPLASH_COLORS.length);
    return { color: SPLASH_COLORS[index], index };
  }
  const hardAvoid = new Set<string>();
  if (variety.lastColorId) hardAvoid.add(variety.lastColorId.toLowerCase());
  const pool = avoidCurrentHex && variety.avoidColorHexes.size > 0
    ? SPLASH_COLORS.filter((c) => !variety.avoidColorHexes.has(c.hex.toLowerCase()))
    : SPLASH_COLORS;
  const activePool = pool.length > 0 ? pool : SPLASH_COLORS;
  const res = pickWithoutRepeat(activePool, (c) => c.id, variety.usedColorIds, hardAvoid, rng);
  const fullIndex = SPLASH_COLORS.findIndex((c) => c.id === res.item.id);
  variety.usedColorIds.add(res.item.id);
  variety.lastColorId = res.item.id;
  if (avoidCurrentHex) {
    variety.avoidColorHexes = new Set([res.item.hex.toLowerCase()]);
    variety.lastColorHex = res.item.hex.toLowerCase();
  }
  return { color: res.item, index: fullIndex >= 0 ? fullIndex : res.index };
}

export function buildBatch1SceneSpec(
  idSuffix: string,
  kind: Extract<TourMomentKind, 'color_splash' | 'garage_match' | 'shadow_stop' | 'sound_mystery' | 'traffic_light'>,
  base: {
    segmentIndex: number; x: number; z: number; rotY: number;
    distAlongTour: number; segmentLength: number; adExclusionRadiusM?: number;
  },
  rng: () => number,
  customItems?: readonly CustomQuizItemMeta[],
  variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'color_splash') {
    const { color: c } = pickSplashColor(rng, variety, true);
    return {
      ...base, id: `tm_color_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(safeHalf + 3, 9.5), accentColor: c.hex,
      titleId: 'CAT WARNA KILAT', titleEn: 'COLOR SPLASH',
      promptId: `Wuuush! Ganti warna jadi ${c.nameId}!`, promptEn: `Whoosh! Paint it ${c.nameEn}!`,
      doneId: `Keren! Sekarang warnanya ${c.nameId}!`, doneEn: `Awesome! Now it is ${c.nameEn}!`,
      colorHex: c.hex, colorNameId: c.nameId, colorNameEn: c.nameEn,
    };
  }

  if (kind === 'garage_match') {
    const { color: winner, index: wIdx } = pickSplashColor(rng, variety, false);
    const chosen3 = shufflePick3(SPLASH_COLORS, wIdx, rng);
    const choices: TourChoiceOption[] = chosen3.map((col) => ({
      id: col.id, labelId: col.nameId, labelEn: col.nameEn, colorHex: col.hex, isCorrect: col.id === winner.id,
    }));
    return {
      ...base, id: `tm_garage_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(16, base.segmentLength * 0.32)),
      accentColor: winner.hex, titleId: 'PILIH GARASI!', titleEn: 'MATCH THE GARAGE!',
      promptId: `Masuk ke garasi warna ${winner.nameId}!`, promptEn: `Pick the ${winner.nameEn} garage!`,
      doneId: `Betul! Garasi ${winner.nameId}!`, doneEn: `Correct! The ${winner.nameEn} garage!`,
      colorHex: winner.hex, colorNameId: winner.nameId, colorNameEn: winner.nameEn, choices,
    };
  }

  if (kind === 'traffic_light') {
    return {
      ...base, id: `tm_light_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(9.5, Math.min(14, base.segmentLength * 0.28)),
      accentColor: '#34d399', titleId: 'LAMPU LALU LINTAS', titleEn: 'TRAFFIC LIGHT',
      promptId: 'LAMPU MERAH! BERHENTI!', promptEn: 'RED LIGHT! STOP!',
      doneId: 'HIJAU! MELAJU!', doneEn: 'GREEN LIGHT! GO!',
    };
  }

  // shadow_stop or sound_mystery (with anti-repeat Bank Soal Kustom support)
  const isShadow = kind === 'shadow_stop';
  const eligibleCustom = filterCustomItemsForMode(customItems ?? [], isShadow ? 'shadow' : 'sound');
  const freshCustom = variety
    ? eligibleCustom.filter((x) => !variety.usedCustomIds.has(x.id.toLowerCase()) && x.id.toLowerCase() !== variety.lastCustomId?.toLowerCase())
    : eligibleCustom;
  const useCustom = freshCustom.length > 0 && rng() < 0.55;
  const sharedQuizMeta = {
    ...base, id: `tm_${kind}_${idSuffix}`, kind,
    triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
    accentColor: isShadow ? '#a78bfa' : '#fbbf24',
    titleId: isShadow ? 'TEBAK BAYANGAN!' : 'TEBAK SUARA!',
    titleEn: isShadow ? 'GUESS THE SHADOW!' : 'GUESS THE SOUND!',
    promptId: isShadow ? 'TEBAK BAYANGAN APA INI?' : 'SUARA APA INI?',
    promptEn: isShadow ? 'WHAT SHADOW IS THIS?' : 'WHAT SOUND IS THIS?',
  };

  if (useCustom) {
    const picked = freshCustom[Math.floor(rng() * freshCustom.length)];
    if (variety) { variety.usedCustomIds.add(picked.id.toLowerCase()); variety.lastCustomId = picked.id.toLowerCase(); }
    const otherNames = eligibleCustom.filter((x) => x.id !== picked.id);
    const distractors: TourChoiceOption[] = [];
    for (let i = 0; i < 2; i += 1) {
      const fb = otherNames[i]
        ? { id: otherNames[i].id, label: otherNames[i].label, color: otherNames[i].accentColor, emoji: '✨' }
        : {
            id: MYSTERY_SUBJECTS[(i + 2) % MYSTERY_SUBJECTS.length].assetId,
            label: MYSTERY_SUBJECTS[(i + 2) % MYSTERY_SUBJECTS.length].labelId,
            color: MYSTERY_SUBJECTS[(i + 2) % MYSTERY_SUBJECTS.length].accent,
            emoji: MYSTERY_SUBJECTS[(i + 2) % MYSTERY_SUBJECTS.length].emoji,
          };
      distractors.push({ id: fb.id, labelId: fb.label, labelEn: fb.label, colorHex: fb.color, emoji: fb.emoji, isCorrect: false });
    }
    const choices = shuffleArray(
      [{ id: picked.id, labelId: picked.label, labelEn: picked.label, colorHex: picked.accentColor, emoji: '⭐', isCorrect: true }, ...distractors],
      rng,
    );
    return {
      ...sharedQuizMeta,
      doneId: `INI ${picked.label.toUpperCase()}!`, doneEn: `IT IS ${picked.label.toUpperCase()}!`,
      targetLabelId: picked.label, targetLabelEn: picked.label, targetEmoji: '⭐',
      hintId: picked.hint || 'Perhatikan petunjuknya!', hintEn: picked.hint || 'Check the clue!',
      soundKind: 'custom', customItemId: picked.id, choices,
    };
  }

  let wIdx: number;
  let winner: MysterySubject;
  if (variety) {
    const hardAvoid = new Set<string>(variety.lastMysteryAsset ? [variety.lastMysteryAsset.toLowerCase()] : []);
    const picked = pickWithoutRepeat(MYSTERY_SUBJECTS, (s) => s.assetId, variety.usedMysteryAssets, hardAvoid, rng);
    winner = picked.item; wIdx = picked.index;
    variety.usedMysteryAssets.add(winner.assetId.toLowerCase());
    variety.lastMysteryAsset = winner.assetId.toLowerCase();
  } else {
    wIdx = Math.floor(rng() * MYSTERY_SUBJECTS.length);
    winner = MYSTERY_SUBJECTS[wIdx];
  }
  const picks3 = shufflePick3(MYSTERY_SUBJECTS, wIdx, rng);
  const choices: TourChoiceOption[] = picks3.map((sub) => ({
    id: sub.assetId, labelId: sub.labelId, labelEn: sub.labelEn, colorHex: sub.accent,
    emoji: sub.emoji, isCorrect: sub.assetId === winner.assetId,
  }));
  return {
    ...sharedQuizMeta,
    doneId: `INI ${winner.labelId.toUpperCase()}!`, doneEn: `IT IS ${winner.labelEn.toUpperCase()}!`,
    targetAssetId: winner.assetId, targetLabelId: winner.labelId, targetLabelEn: winner.labelEn,
    targetEmoji: winner.emoji, hintId: winner.hintId, hintEn: winner.hintEn,
    soundKind: winner.soundKind, sirenKind: winner.sirenKind, choices,
  };
}
