import { filterCustomItemsForMode, type CustomQuizItemMeta } from '../customQuiz/types.ts';
import { SHADOW_QUIZ_POOL } from '../shadowQuiz/catalog.ts';
import type { TourChoiceOption, TourMomentKind, TourMomentSpec } from './defs.ts';

interface ColorPaletteEntry { id: string; hex: string; nameId: string; nameEn: string; }

const SPLASH_COLORS: readonly ColorPaletteEntry[] = [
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
  assetId: string;
  labelId: string;
  labelEn: string;
  emoji: string;
  hintId: string;
  hintEn: string;
  accent: string;
  soundKind: 'siren' | 'creature' | 'engine';
  sirenKind?: 'police_car' | 'fire_truck' | 'ambulance';
}

// Single source of truth: verified catalog models with real entity audio MP3 bundles
const MYSTERY_SUBJECTS: readonly MysterySubject[] = SHADOW_QUIZ_POOL
  .filter((c) => c.assetId in SUBJECT_EMOJI && c.soundKind !== 'hero' && c.soundKind !== 'custom')
  .map((c) => ({
    assetId: c.assetId,
    labelId: c.labelId,
    labelEn: c.labelEn,
    emoji: SUBJECT_EMOJI[c.assetId],
    hintId: c.hintId,
    hintEn: c.hintEn,
    accent: c.accentColor,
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
    const k = Math.floor(rng() * others.length);
    picked.push(others.splice(k, 1)[0]);
  }
  return shuffleArray(picked, rng);
}

export function buildBatch1SceneSpec(
  idSuffix: string,
  kind: Extract<TourMomentKind, 'color_splash' | 'garage_match' | 'shadow_stop' | 'sound_mystery' | 'traffic_light'>,
  base: {
    segmentIndex: number;
    x: number;
    z: number;
    rotY: number;
    distAlongTour: number;
    segmentLength: number;
    adExclusionRadiusM?: number;
  },
  rng: () => number,
  customItems?: readonly CustomQuizItemMeta[],
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'color_splash') {
    const c = SPLASH_COLORS[Math.floor(rng() * SPLASH_COLORS.length)];
    return {
      ...base,
      id: `tm_color_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(safeHalf + 3, 9.5),
      accentColor: c.hex,
      titleId: 'CAT WARNA KILAT',
      titleEn: 'COLOR SPLASH',
      promptId: `Wuuush! Ganti warna jadi ${c.nameId}!`,
      promptEn: `Whoosh! Paint it ${c.nameEn}!`,
      doneId: `Keren! Sekarang warnanya ${c.nameId}!`,
      doneEn: `Awesome! Now it is ${c.nameEn}!`,
      colorHex: c.hex,
      colorNameId: c.nameId,
      colorNameEn: c.nameEn,
    };
  }

  if (kind === 'garage_match') {
    const wIdx = Math.floor(rng() * 4);
    const chosen3 = shufflePick3(SPLASH_COLORS.slice(0, 6), wIdx, rng);
    const winner = SPLASH_COLORS[wIdx];
    const choices: TourChoiceOption[] = chosen3.map((col) => ({
      id: col.id,
      labelId: col.nameId,
      labelEn: col.nameEn,
      colorHex: col.hex,
      isCorrect: col.id === winner.id,
    }));
    return {
      ...base,
      id: `tm_garage_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(10, Math.min(16, base.segmentLength * 0.32)),
      accentColor: winner.hex,
      titleId: 'PILIH GARASI!',
      titleEn: 'MATCH THE GARAGE!',
      promptId: `Masuk ke garasi warna ${winner.nameId}!`,
      promptEn: `Pick the ${winner.nameEn} garage!`,
      doneId: `Betul! Garasi ${winner.nameId}!`,
      doneEn: `Correct! The ${winner.nameEn} garage!`,
      colorHex: winner.hex,
      colorNameId: winner.nameId,
      colorNameEn: winner.nameEn,
      choices,
    };
  }

  if (kind === 'traffic_light') {
    return {
      ...base,
      id: `tm_light_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(9.5, Math.min(14, base.segmentLength * 0.28)),
      accentColor: '#34d399',
      titleId: 'LAMPU LALU LINTAS',
      titleEn: 'TRAFFIC LIGHT',
      promptId: 'LAMPU MERAH! BERHENTI!',
      promptEn: 'RED LIGHT! STOP!',
      doneId: 'HIJAU! MELAJU!',
      doneEn: 'GREEN LIGHT! GO!',
    };
  }

  // shadow_stop or sound_mystery (with optional Bank Soal Kustom IndexedDB support!)
  const eligibleCustom = filterCustomItemsForMode(customItems ?? [], kind === 'shadow_stop' ? 'shadow' : 'sound');
  const useCustom = eligibleCustom.length > 0 && rng() < 0.55;

  if (useCustom) {
    const picked = eligibleCustom[Math.floor(rng() * eligibleCustom.length)];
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
      [
        { id: picked.id, labelId: picked.label, labelEn: picked.label, colorHex: picked.accentColor, emoji: '⭐', isCorrect: true },
        ...distractors,
      ],
      rng,
    );

    return {
      ...base,
      id: `tm_${kind}_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
      accentColor: kind === 'shadow_stop' ? '#a78bfa' : '#fbbf24',
      titleId: kind === 'shadow_stop' ? 'TEBAK BAYANGAN!' : 'TEBAK SUARA!',
      titleEn: kind === 'shadow_stop' ? 'GUESS THE SHADOW!' : 'GUESS THE SOUND!',
      promptId: kind === 'shadow_stop' ? 'TEBAK BAYANGAN APA INI?' : 'SUARA APA INI?',
      promptEn: kind === 'shadow_stop' ? 'WHAT SHADOW IS THIS?' : 'WHAT SOUND IS THIS?',
      doneId: `INI ${picked.label.toUpperCase()}!`,
      doneEn: `IT IS ${picked.label.toUpperCase()}!`,
      targetLabelId: picked.label,
      targetLabelEn: picked.label,
      targetEmoji: '⭐',
      hintId: picked.hint || 'Perhatikan petunjuknya!',
      hintEn: picked.hint || 'Check the clue!',
      soundKind: 'custom',
      customItemId: picked.id,
      choices,
    };
  }

  const wIdx = Math.floor(rng() * MYSTERY_SUBJECTS.length);
  const winner = MYSTERY_SUBJECTS[wIdx];
  const picks3 = shufflePick3(MYSTERY_SUBJECTS, wIdx, rng);
  const choices: TourChoiceOption[] = picks3.map((sub) => ({
    id: sub.assetId,
    labelId: sub.labelId,
    labelEn: sub.labelEn,
    colorHex: sub.accent,
    emoji: sub.emoji,
    isCorrect: sub.assetId === winner.assetId,
  }));

  return {
    ...base,
    id: `tm_${kind}_${idSuffix}`,
    kind,
    triggerRadiusM: safeHalf,
    approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
    accentColor: kind === 'shadow_stop' ? '#a78bfa' : '#fbbf24',
    titleId: kind === 'shadow_stop' ? 'TEBAK BAYANGAN!' : 'TEBAK SUARA!',
    titleEn: kind === 'shadow_stop' ? 'GUESS THE SHADOW!' : 'GUESS THE SOUND!',
    promptId: kind === 'shadow_stop' ? 'TEBAK BAYANGAN APA INI?' : 'SUARA APA INI?',
    promptEn: kind === 'shadow_stop' ? 'WHAT SHADOW IS THIS?' : 'WHAT SOUND IS THIS?',
    doneId: `INI ${winner.labelId.toUpperCase()}!`,
    doneEn: `IT IS ${winner.labelEn.toUpperCase()}!`,
    targetAssetId: winner.assetId,
    targetLabelId: winner.labelId,
    targetLabelEn: winner.labelEn,
    targetEmoji: winner.emoji,
    hintId: winner.hintId,
    hintEn: winner.hintEn,
    soundKind: winner.soundKind,
    sirenKind: winner.sirenKind,
    choices,
  };
}
