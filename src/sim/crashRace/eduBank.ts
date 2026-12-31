import type { EngageAction } from '../showEngagement.ts';
import type {
  CrashEduCategory,
  CrashEduGateOption,
  CrashEduQuestion,
  CrashEduSpecificCategory,
} from './eduTypes.ts';

interface EduEntry {
  value: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
}

export const EDU_LANE_XS: readonly [number, number, number] = [-7.0, 0, 7.0];
const LANE_ACTIONS: readonly [EngageAction, EngageAction, EngageAction] = ['comment', 'like', 'subscribe'];

const NUMBER_WORDS_ID = [
  'SATU', 'DUA', 'TIGA', 'EMPAT', 'LIMA', 'ENAM', 'TUJUH', 'DELAPAN', 'SEMBILAN', 'SEPULUH',
  'SEBELAS', 'DUA BELAS', 'TIGA BELAS', 'EMPAT BELAS', 'LIMA BELAS',
  'ENAM BELAS', 'TUJUH BELAS', 'DELAPAN BELAS', 'SEMBILAN BELAS', 'DUA PULUH',
];
const NUMBER_WORDS_EN = [
  'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
  'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN',
  'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN', 'TWENTY',
];
const PALETTE = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899', '#f97316'];

const NUMBER_BANK: EduEntry[] = Array.from({ length: 20 }, (_, i) => ({
  value: String(i + 1),
  labelId: String(i + 1),
  labelEn: String(i + 1),
  colorHex: PALETTE[i % PALETTE.length],
}));

const LETTER_BANK: EduEntry[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch, i) => ({
  value: ch,
  labelId: ch,
  labelEn: ch,
  colorHex: PALETTE[i % PALETTE.length],
}));

const COLOR_BANK: EduEntry[] = [
  { value: 'red', labelId: 'MERAH', labelEn: 'RED', colorHex: '#ef4444' },
  { value: 'blue', labelId: 'BIRU', labelEn: 'BLUE', colorHex: '#3b82f6' },
  { value: 'green', labelId: 'HIJAU', labelEn: 'GREEN', colorHex: '#22c55e' },
  { value: 'yellow', labelId: 'KUNING', labelEn: 'YELLOW', colorHex: '#facc15' },
  { value: 'pink', labelId: 'PINK', labelEn: 'PINK', colorHex: '#ec4899' },
  { value: 'purple', labelId: 'UNGU', labelEn: 'PURPLE', colorHex: '#a855f7' },
  { value: 'orange', labelId: 'ORANYE', labelEn: 'ORANGE', colorHex: '#f97316' },
  { value: 'cyan', labelId: 'TOSKA', labelEn: 'CYAN', colorHex: '#06b6d4' },
];

const SHAPE_BANK: EduEntry[] = [
  { value: 'star', labelId: 'BINTANG', labelEn: 'STAR', colorHex: '#facc15' },
  { value: 'heart', labelId: 'HATI', labelEn: 'HEART', colorHex: '#f43f5e' },
  { value: 'cube', labelId: 'KUBUS', labelEn: 'CUBE', colorHex: '#3b82f6' },
  { value: 'sphere', labelId: 'BOLA', labelEn: 'SPHERE', colorHex: '#22c55e' },
  { value: 'triangle', labelId: 'SEGITIGA', labelEn: 'TRIANGLE', colorHex: '#f97316' },
  { value: 'diamond', labelId: 'BELAH KETUPAT', labelEn: 'DIAMOND', colorHex: '#06b6d4' },
  { value: 'pyramid', labelId: 'PIRAMIDA', labelEn: 'PYRAMID', colorHex: '#a855f7' },
  { value: 'cylinder', labelId: 'TABUNG', labelEn: 'CYLINDER', colorHex: '#10b981' },
  { value: 'cone', labelId: 'KERUCUT', labelEn: 'CONE', colorHex: '#ef4444' },
  { value: 'donut', labelId: 'DONAT', labelEn: 'DONUT', colorHex: '#ec4899' },
];

const CATEGORY_ORDER: readonly CrashEduSpecificCategory[] = ['number', 'color', 'letter', 'shape'];

export function resolveEduValueAudioUrl(
  category: CrashEduSpecificCategory,
  value: string,
  lang: 'id' | 'en',
): string {
  if (category === 'number') return `/sfx/edu/angka_${lang}/${value}/angka_${lang}_${value}.mp3`;
  if (category === 'letter') {
    const ch = value.toUpperCase();
    return `/sfx/edu/huruf_${lang}/${ch}/huruf_${lang}_${ch}.mp3`;
  }
  if (category === 'color') return `/sfx/edu/warna_${lang}/${value}/warna_${lang}_${value}.mp3`;
  return `/sfx/edu/bentuk_${lang}/${value}/bentuk_${lang}_${value}.mp3`;
}

export function resolveEduPhraseAudioUrl(
  category: CrashEduSpecificCategory,
  lang: 'id' | 'en',
): string {
  const key =
    category === 'number'
      ? 'quiz_number'
      : category === 'letter'
        ? 'quiz_letter'
        : category === 'shape'
          ? 'quiz_shape'
          : 'quiz_animal';
  return `/sfx/edu/frasa_${lang}/${key}/frasa_${lang}_${key}.mp3`;
}

export function resolveEduPraiseAudioUrl(lang: 'id' | 'en'): string {
  return `/sfx/edu/pujian_${lang}/pujian_${lang}_01.mp3`;
}

export function resolveEduCtaAudioUrl(lang: 'id' | 'en'): string {
  return `/sfx/edu/cta_short_${lang}/cta_short_${lang}_01.mp3`;
}

function getBankForCategory(cat: CrashEduSpecificCategory): readonly EduEntry[] {
  if (cat === 'number') return NUMBER_BANK;
  if (cat === 'letter') return LETTER_BANK;
  if (cat === 'color') return COLOR_BANK;
  return SHAPE_BANK;
}

function getPropIdForCategory(cat: CrashEduSpecificCategory): CrashEduGateOption['propId'] {
  if (cat === 'number') return 'number_block';
  if (cat === 'letter') return 'letter_block';
  if (cat === 'color') return 'color_tunnel';
  return 'shape_block';
}

function buildQuestionPrompt(
  cat: CrashEduSpecificCategory,
  target: EduEntry,
  lang: 'id' | 'en',
): { full: string; short: string } {
  if (cat === 'number') {
    const idx = Math.max(0, Math.min(19, Number(target.value) - 1));
    const word = lang === 'id' ? NUMBER_WORDS_ID[idx] : NUMBER_WORDS_EN[idx];
    return lang === 'id'
      ? { full: `TABRAK ANGKA ${target.value} (${word})!`, short: `ANGKA ${target.value}` }
      : { full: `HIT NUMBER ${target.value} (${word})!`, short: `NUMBER ${target.value}` };
  }
  if (cat === 'letter') {
    return lang === 'id'
      ? { full: `TABRAK HURUF "${target.labelId}"!`, short: `HURUF ${target.labelId}` }
      : { full: `HIT LETTER "${target.labelEn}"!`, short: `LETTER ${target.labelEn}` };
  }
  if (cat === 'color') {
    return lang === 'id'
      ? { full: `LEWATI WARNA ${target.labelId}!`, short: `WARNA ${target.labelId}` }
      : { full: `DRIVE THROUGH ${target.labelEn}!`, short: target.labelEn };
  }
  return lang === 'id'
    ? { full: `TABRAK BENTUK ${target.labelId}!`, short: target.labelId }
    : { full: `HIT THE ${target.labelEn}!`, short: target.labelEn };
}

export function buildCrashEduCheckpoints(
  category: CrashEduCategory,
  finishZ: number,
  rng: () => number,
): CrashEduQuestion[] {
  const count = finishZ >= 580 ? 4 : 3;
  const startZ = 98;
  const usableSpan = Math.max(210, finishZ - startZ - 64);
  const stepZ = usableSpan / count;
  const questions: CrashEduQuestion[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < count; i++) {
    const cat: CrashEduSpecificCategory =
      category === 'mixed' ? CATEGORY_ORDER[i % CATEGORY_ORDER.length] : category;
    const bank = getBankForCategory(cat);
    let target = bank[Math.floor(rng() * bank.length)];
    for (let tries = 0; tries < 12; tries++) {
      const key = `${cat}:${target.value}`;
      if (!usedKeys.has(key)) break;
      target = bank[Math.floor(rng() * bank.length)];
    }
    usedKeys.add(`${cat}:${target.value}`);

    const distractors = bank.filter((e) => e.value !== target.value);
    for (let k = distractors.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [distractors[k], distractors[j]] = [distractors[j], distractors[k]];
    }
    const threeEntries = [target, distractors[0], distractors[1]];
    for (let k = threeEntries.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [threeEntries[k], threeEntries[j]] = [threeEntries[j], threeEntries[k]];
    }

    const propId = getPropIdForCategory(cat);
    const gates = threeEntries.map((entry, idx) => {
      const laneIndex = idx as 0 | 1 | 2;
      return {
        laneIndex,
        laneX: EDU_LANE_XS[laneIndex],
        value: entry.value,
        labelId: entry.labelId,
        labelEn: entry.labelEn,
        colorHex: entry.colorHex,
        propId,
        variantId: cat === 'color' ? undefined : entry.value,
        isCorrect: entry.value === target.value,
        action: LANE_ACTIONS[laneIndex],
        audioUrlId: resolveEduValueAudioUrl(cat, entry.value, 'id'),
        audioUrlEn: resolveEduValueAudioUrl(cat, entry.value, 'en'),
      };
    }) as [CrashEduGateOption, CrashEduGateOption, CrashEduGateOption];

    const pId = buildQuestionPrompt(cat, target, 'id');
    const pEn = buildQuestionPrompt(cat, target, 'en');
    questions.push({
      index: i,
      z: Math.round(startZ + i * stepZ),
      category: cat,
      targetValue: target.value,
      promptId: pId.full,
      promptEn: pEn.full,
      shortPromptId: pId.short,
      shortPromptEn: pEn.short,
      targetColorHex: target.colorHex,
      targetAudioUrlId: resolveEduValueAudioUrl(cat, target.value, 'id'),
      targetAudioUrlEn: resolveEduValueAudioUrl(cat, target.value, 'en'),
      introAudioUrlId: resolveEduPhraseAudioUrl(cat, 'id'),
      introAudioUrlEn: resolveEduPhraseAudioUrl(cat, 'en'),
      gates,
    });
  }

  return questions;
}
