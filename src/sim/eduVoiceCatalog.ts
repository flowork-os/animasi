import { GLOBAL_LANGUAGES, PHONICS_MAP, type GlobalLangCode } from './studioPro.ts';
import {
  ANIMAL_EDU_DEFS,
  NUMBER_WORDS_EN,
  NUMBER_WORDS_ID,
  normalizeNumberValue,
} from './edu.ts';
import { SHAPE_DEFS, detectColorNames, normalizeAlphabetLetter, normalizeShapeKind } from './pluggable.ts';
import {
  ALPHABET_UPPER,
  NUMBERS_1_TO_20,
  SFX_COLOR_KEYS,
  SFX_FRASA_KEYS,
  SFX_VEHICLE_KEYS,
  buildAnimalSfxKey,
  buildColorSfxKey,
  buildFrasaSfxKey,
  buildLetterSfxKey,
  buildNumberSfxKey,
  buildShapeSfxKey,
  buildVehicleSfxKey,
} from './sfxLibrary.ts';

export type EduVoiceMode = 'clip' | 'hybrid' | 'tts-only';
export type EduVoiceGroup =
  | 'huruf'
  | 'phonics'
  | 'angka'
  | 'bentuk'
  | 'warna'
  | 'kendaraan'
  | 'hewan'
  | 'frasa'
  | 'pujian'
  | 'cta'
  | 'ultah';

export type EduVoiceLang = 'en' | 'id';

export interface EduVoiceEntry {
  id: string;
  group: EduVoiceGroup;
  folder: string;
  lang: EduVoiceLang;
  bcp47: 'en-US' | 'id-ID';
  voice: string;
  text: string;
  style: string;
  mode: EduVoiceMode;
}

export interface EduSequenceStep {
  /** Candidate SFX folder keys in priority order. */
  folders: string[];
  /** Optional fallback text if this individual cue falls back to TTS. */
  fallbackText?: string;
}

export const VEHICLE_VOICE_LABELS_EN: Record<(typeof SFX_VEHICLE_KEYS)[number], string> = {
  dump_truck: 'Dump Truck',
  cargo_truck: 'Cargo Truck',
  city_bus: 'Bus',
  suv_offroad: 'SUV',
  sport_car: 'Race Car',
  supercar_svj: 'Aventador SVJ',
  suv_g63: 'G-Class 63 AMG',
  pickup_raptor: 'F-150 Raptor R',
  farm_tractor: 'Tractor',
  heavy_tractor: 'Heavy Tractor',
  prop_plane: 'Airplane',
  light_jet: 'Jet',
  helicopter: 'Helicopter',
  robot_unit: 'Robot',
  satria_bintang: 'Star Hero',
  penjaga_lampion: 'Lantern Keeper',
  penjelajah_aurora: 'Aurora Explorer',
  siluman_rubah: 'Light Kitsune',
  citizen: 'Friend',
};

export const VEHICLE_VOICE_LABELS_ID: Record<(typeof SFX_VEHICLE_KEYS)[number], string> = {
  dump_truck: 'Truk Dump',
  cargo_truck: 'Truk Kargo',
  city_bus: 'Bus',
  suv_offroad: 'SUV',
  sport_car: 'Mobil Balap',
  supercar_svj: 'Aventador SVJ',
  suv_g63: 'G-Class 63 AMG',
  pickup_raptor: 'F-150 Raptor R',
  farm_tractor: 'Traktor',
  heavy_tractor: 'Traktor Berat',
  prop_plane: 'Pesawat',
  light_jet: 'Jet',
  helicopter: 'Helikopter',
  robot_unit: 'Robot',
  satria_bintang: 'Satria Bintang',
  penjaga_lampion: 'Penjaga Lampion',
  penjelajah_aurora: 'Penjelajah Aurora',
  siluman_rubah: 'Kitsune Cahaya',
  citizen: 'Warga',
};

export const FRASA_VOICE_TEXT: Record<EduVoiceLang, Record<(typeof SFX_FRASA_KEYS)[number], string>> = {
  en: {
    quiz_letter: 'Find letter',
    quiz_number: 'Find number',
    quiz_shape: 'Where is the',
    quiz_animal: 'Find the',
    garage_join: 'goes to the garage!',
    rescue_1: GLOBAL_LANGUAGES.en.rescueActs[0],
    rescue_2: GLOBAL_LANGUAGES.en.rescueActs[1],
    rescue_3: GLOBAL_LANGUAGES.en.rescueActs[2],
  },
  id: {
    quiz_letter: 'Cari huruf',
    quiz_number: 'Cari angka',
    quiz_shape: 'Mana',
    quiz_animal: 'Cari',
    garage_join: 'masuk ke garasi!',
    rescue_1: GLOBAL_LANGUAGES.id.rescueActs[0],
    rescue_2: GLOBAL_LANGUAGES.id.rescueActs[1],
    rescue_3: GLOBAL_LANGUAGES.id.rescueActs[2],
  },
};

const EN_STYLE = 'Cheerful, crystal clear, friendly kids educational narrator, short and crisp pronunciation';
const ID_STYLE = 'Narator edukasi anak yang ceria, artikulasi sangat jelas, ramah, pendek dan tegas';
const EN_VOICE = 'Kore';
const ID_VOICE = 'Zephyr';

/** Single source of truth for all static/hybrid educational voice clips in public/sfx/edu/. */
export function buildEduVoiceCatalog(): EduVoiceEntry[] {
  const entries: EduVoiceEntry[] = [];

  // 1. Letters A–Z (EN & ID)
  for (const ch of ALPHABET_UPPER) {
    entries.push({
      id: `huruf_en_${ch}`,
      group: 'huruf',
      folder: buildLetterSfxKey(ch, 'en'),
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: `${ch}!`,
      style: `${EN_STYLE}, pronouncing only the single English alphabet letter clearly`,
      mode: 'clip',
    });
    entries.push({
      id: `huruf_id_${ch}`,
      group: 'huruf',
      folder: buildLetterSfxKey(ch, 'id'),
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: `${ch}!`,
      style: `${ID_STYLE}, ucapkan hanya satu huruf alfabet Bahasa Indonesia dengan jelas`,
      mode: 'clip',
    });
  }

  // 2. Phonics A–Z (EN)
  for (const ch of ALPHABET_UPPER) {
    const ph = PHONICS_MAP[ch];
    if (!ph) continue;
    entries.push({
      id: `phonics_en_${ch}`,
      group: 'phonics',
      folder: `edu/phonics_en/${ch}`,
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: `${ph.letter} is for ${ph.word}!`,
      style: `${EN_STYLE}, upbeat phonics lesson tone`,
      mode: 'clip',
    });
  }

  // 3. Numbers 1–20 (EN & ID)
  for (const numStr of NUMBERS_1_TO_20) {
    const n = Number(numStr);
    entries.push({
      id: `angka_en_${n}`,
      group: 'angka',
      folder: buildNumberSfxKey(n, 'en'),
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: `${NUMBER_WORDS_EN[n]}!`,
      style: EN_STYLE,
      mode: 'clip',
    });
    entries.push({
      id: `angka_id_${n}`,
      group: 'angka',
      folder: buildNumberSfxKey(n, 'id'),
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: `${NUMBER_WORDS_ID[n]}!`,
      style: ID_STYLE,
      mode: 'clip',
    });
  }

  // 4. Shapes (10 shapes, EN & ID)
  for (const def of SHAPE_DEFS) {
    entries.push({
      id: `bentuk_en_${def.id}`,
      group: 'bentuk',
      folder: buildShapeSfxKey(def.id, 'en'),
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: `${def.labelEn}!`,
      style: EN_STYLE,
      mode: 'clip',
    });
    entries.push({
      id: `bentuk_id_${def.id}`,
      group: 'bentuk',
      folder: buildShapeSfxKey(def.id, 'id'),
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: `${def.labelId}!`,
      style: ID_STYLE,
      mode: 'clip',
    });
  }

  // 5. Colors (8 colors, EN & ID) — used for audio stitching
  for (const cKey of SFX_COLOR_KEYS) {
    entries.push({
      id: `warna_en_${cKey}`,
      group: 'warna',
      folder: buildColorSfxKey(cKey, 'en'),
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: `${GLOBAL_LANGUAGES.en.colorNames[cKey]}`,
      style: `${EN_STYLE}, single word only`,
      mode: 'clip',
    });
    entries.push({
      id: `warna_id_${cKey}`,
      group: 'warna',
      folder: buildColorSfxKey(cKey, 'id'),
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: `${GLOBAL_LANGUAGES.id.colorNames[cKey]}`,
      style: `${ID_STYLE}, satu kata saja`,
      mode: 'clip',
    });
  }

  // 6. Vehicle / Character names (19 types, EN & ID) — used for audio stitching
  for (const vKey of SFX_VEHICLE_KEYS) {
    entries.push({
      id: `kendaraan_en_${vKey}`,
      group: 'kendaraan',
      folder: buildVehicleSfxKey(vKey, 'en'),
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: `${VEHICLE_VOICE_LABELS_EN[vKey]}!`,
      style: EN_STYLE,
      mode: 'clip',
    });
    entries.push({
      id: `kendaraan_id_${vKey}`,
      group: 'kendaraan',
      folder: buildVehicleSfxKey(vKey, 'id'),
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: `${VEHICLE_VOICE_LABELS_ID[vKey]}!`,
      style: ID_STYLE,
      mode: 'clip',
    });
  }

  // 7. Animals (4 animals, EN & ID stored in shared edu/hewan/<id> folder or language-aware naming)
  for (const ani of Object.values(ANIMAL_EDU_DEFS)) {
    entries.push({
      id: `hewan_en_${ani.assetId}`,
      group: 'hewan',
      folder: buildAnimalSfxKey(ani.assetId),
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: ani.voiceLineEn,
      style: `${EN_STYLE}, playful animal imitation sound`,
      mode: 'clip',
    });
    entries.push({
      id: `hewan_id_${ani.assetId}`,
      group: 'hewan',
      folder: buildAnimalSfxKey(ani.assetId),
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: ani.voiceLineId,
      style: `${ID_STYLE}, tirukan suara hewan dengan ceria`,
      mode: 'clip',
    });
  }

  // 8. Connecting phrases (Quiz prompts, Garage sorting, Rescue 3 acts)
  for (const fKey of SFX_FRASA_KEYS) {
    entries.push({
      id: `frasa_en_${fKey}`,
      group: 'frasa',
      folder: buildFrasaSfxKey(fKey, 'en'),
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: FRASA_VOICE_TEXT.en[fKey],
      style: fKey.startsWith('rescue_')
        ? 'Animated dramatic kids rescue cartoon narrator, expressive and short'
        : EN_STYLE,
      mode: 'clip',
    });
    entries.push({
      id: `frasa_id_${fKey}`,
      group: 'frasa',
      folder: buildFrasaSfxKey(fKey, 'id'),
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: FRASA_VOICE_TEXT.id[fKey],
      style: fKey.startsWith('rescue_')
        ? 'Narator kartun penyelamatan anak yang heboh dan ekspresif, pendek'
        : ID_STYLE,
      mode: 'clip',
    });
  }

  // 9. Praise, Shorts CTA & generic Birthday greeting (hybrid)
  entries.push(
    {
      id: 'pujian_en_01',
      group: 'pujian',
      folder: 'edu/pujian_en',
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: 'Great job!',
      style: 'Excited celebratory kids quiz praise, joyful and energetic',
      mode: 'clip',
    },
    {
      id: 'pujian_id_01',
      group: 'pujian',
      folder: 'edu/pujian_id',
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: 'Hebat! Benar!',
      style: 'Pujian kuis anak yang sangat ceria dan penuh semangat',
      mode: 'clip',
    },
    {
      id: 'cta_short_en_01',
      group: 'cta',
      folder: 'edu/cta_short_en',
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: GLOBAL_LANGUAGES.en.ctaNameRequest,
      style: 'Friendly upbeat YouTube Kids host outro call-to-action, warm and clear',
      mode: 'clip',
    },
    {
      id: 'cta_short_id_01',
      group: 'cta',
      folder: 'edu/cta_short_id',
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: GLOBAL_LANGUAGES.id.ctaNameRequest,
      style: 'Host YouTube Kids ramah dan ceria mengajak subscribe dan komentar nama',
      mode: 'clip',
    },
    {
      id: 'ultah_generik_en_01',
      group: 'ultah',
      folder: 'edu/ultah_generik_en',
      lang: 'en',
      bcp47: 'en-US',
      voice: EN_VOICE,
      text: 'Happy Birthday!',
      style: 'Joyful festive birthday greeting for a child, bright and warm',
      mode: 'hybrid',
    },
    {
      id: 'ultah_generik_id_01',
      group: 'ultah',
      folder: 'edu/ultah_generik_id',
      lang: 'id',
      bcp47: 'id-ID',
      voice: ID_VOICE,
      text: 'Selamat Ulang Tahun!',
      style: 'Ucapan selamat ulang tahun anak yang ceria, hangat, dan meriah',
      mode: 'hybrid',
    },
  );

  return entries;
}

export const EDU_VOICE_CATALOG: readonly EduVoiceEntry[] = buildEduVoiceCatalog();

/**
 * Resolves a color hex or color key to one of the 8 canonical SFX color keys.
 */
export function resolveSfxColorKey(colorHexOrKey: string): (typeof SFX_COLOR_KEYS)[number] {
  const lower = colorHexOrKey.trim().toLowerCase();
  if ((SFX_COLOR_KEYS as readonly string[]).includes(lower)) {
    return lower as (typeof SFX_COLOR_KEYS)[number];
  }
  const detected = detectColorNames(colorHexOrKey).en.toLowerCase();
  if ((SFX_COLOR_KEYS as readonly string[]).includes(detected)) {
    return detected as (typeof SFX_COLOR_KEYS)[number];
  }
  const alias: Record<string, (typeof SFX_COLOR_KEYS)[number]> = {
    gray: 'blue',
    grey: 'blue',
    white: 'cyan',
    black: 'purple',
    brown: 'orange',
    gold: 'yellow',
    lime: 'green',
    teal: 'cyan',
  };
  return alias[detected] ?? 'blue';
}

/**
 * Normalizes a scene object assetId to a canonical vehicle SFX folder key (if mapped).
 */
export function resolveSfxVehicleKey(assetId: string): (typeof SFX_VEHICLE_KEYS)[number] | null {
  const lower = assetId.trim().toLowerCase();
  if ((SFX_VEHICLE_KEYS as readonly string[]).includes(lower)) {
    return lower as (typeof SFX_VEHICLE_KEYS)[number];
  }
  return null;
}

/** Maps a global language code to the audio-clip lang currently supported by stitched folders. */
export function toClipLang(lang: GlobalLangCode | 'en' | 'id' | undefined): EduVoiceLang {
  return lang === 'id' ? 'id' : 'en';
}

/**
 * Builds stitched audio steps for Color Tunnel & Live Focus Card:
 * EN: [color] + [vehicle] ("Blue" + "Dump Truck!")
 * ID: [vehicle] + [color] ("Truk Dump" + "Biru!")
 */
export function buildColoredVehicleSequence(
  assetId: string,
  colorHexOrKey: string,
  lang: GlobalLangCode | 'en' | 'id' = 'en',
): EduSequenceStep[] {
  const clipLang = toClipLang(lang);
  const colorKey = resolveSfxColorKey(colorHexOrKey);
  const vehicleKey = resolveSfxVehicleKey(assetId);
  const colorStep: EduSequenceStep = {
    folders: [buildColorSfxKey(colorKey, clipLang), buildColorSfxKey(colorKey, 'en')],
    fallbackText: GLOBAL_LANGUAGES[clipLang].colorNames[colorKey],
  };
  if (!vehicleKey) {
    return [colorStep];
  }
  const vehicleStep: EduSequenceStep = {
    folders: [buildVehicleSfxKey(vehicleKey, clipLang), buildVehicleSfxKey(vehicleKey, 'en')],
    fallbackText: clipLang === 'id' ? VEHICLE_VOICE_LABELS_ID[vehicleKey] : VEHICLE_VOICE_LABELS_EN[vehicleKey],
  };
  return clipLang === 'id' ? [vehicleStep, colorStep] : [colorStep, vehicleStep];
}

/**
 * Builds stitched audio steps for Color Sorting Garage:
 * Matched: [color] + ["goes to the garage!" / "masuk ke garasi!"]
 * Unmatched: [color]
 */
export function buildGarageSortSequence(
  colorHexOrKey: string,
  matched: boolean,
  lang: GlobalLangCode | 'en' | 'id' = 'en',
): EduSequenceStep[] {
  const clipLang = toClipLang(lang);
  const colorKey = resolveSfxColorKey(colorHexOrKey);
  const colorStep: EduSequenceStep = {
    folders: [buildColorSfxKey(colorKey, clipLang), buildColorSfxKey(colorKey, 'en')],
    fallbackText: GLOBAL_LANGUAGES[clipLang].colorNames[colorKey],
  };
  if (!matched) return [colorStep];
  return [
    colorStep,
    {
      folders: [buildFrasaSfxKey('garage_join', clipLang), buildFrasaSfxKey('garage_join', 'en')],
      fallbackText: FRASA_VOICE_TEXT[clipLang].garage_join,
    },
  ];
}

/**
 * Builds stitched audio steps for "Find It!" quiz prompts:
 * [prompt phrase] + [existing letter/number/shape/animal clip]
 */
export function buildQuizPromptSequence(
  kind: 'letter' | 'number' | 'shape' | 'animal',
  targetLabelOrAssetId: string,
  lang: GlobalLangCode | 'en' | 'id' = 'en',
): EduSequenceStep[] {
  const clipLang = toClipLang(lang);
  if (kind === 'letter') {
    const ch = normalizeAlphabetLetter(targetLabelOrAssetId);
    return [
      { folders: [buildFrasaSfxKey('quiz_letter', clipLang), buildFrasaSfxKey('quiz_letter', 'en')] },
      { folders: [buildLetterSfxKey(ch, clipLang), buildLetterSfxKey(ch, 'en')] },
    ];
  }
  if (kind === 'number') {
    const n = normalizeNumberValue(targetLabelOrAssetId);
    return [
      { folders: [buildFrasaSfxKey('quiz_number', clipLang), buildFrasaSfxKey('quiz_number', 'en')] },
      { folders: [buildNumberSfxKey(n, clipLang), buildNumberSfxKey(n, 'en')] },
    ];
  }
  if (kind === 'shape') {
    const shapeId = normalizeShapeKind(targetLabelOrAssetId);
    return [
      { folders: [buildFrasaSfxKey('quiz_shape', clipLang), buildFrasaSfxKey('quiz_shape', 'en')] },
      { folders: [buildShapeSfxKey(shapeId, clipLang), buildShapeSfxKey(shapeId, 'en')] },
    ];
  }
  const animalKey = targetLabelOrAssetId.trim().toLowerCase();
  const knownAnimal = ANIMAL_EDU_DEFS[animalKey]?.assetId ?? animalKey;
  return [
    { folders: [buildFrasaSfxKey('quiz_animal', clipLang), buildFrasaSfxKey('quiz_animal', 'en')] },
    { folders: [buildAnimalSfxKey(knownAnimal)] },
  ];
}

/**
 * Resolves the folder candidate list for Rescue Mode 3-act mini-story narration.
 */
export function buildRescueActFolders(
  actIndex: number,
  lang: GlobalLangCode | 'en' | 'id' = 'en',
): string[] {
  const clipLang = toClipLang(lang);
  const clamped = Math.max(0, Math.min(2, Math.floor(actIndex)));
  const key = (`rescue_${clamped + 1}`) as 'rescue_1' | 'rescue_2' | 'rescue_3';
  return [buildFrasaSfxKey(key, clipLang), buildFrasaSfxKey(key, 'en')];
}

/**
 * Resolves folder candidates for generic Birthday greeting (hybrid clip + optional TTS name).
 */
export function buildBirthdayGenericFolders(
  lang: GlobalLangCode | 'en' | 'id' = 'en',
): string[] {
  const clipLang = toClipLang(lang);
  return [`edu/ultah_generik_${clipLang}`, `edu/ultah_${clipLang}`, 'edu/ultah_generik_en', 'edu/ultah_en'];
}

/**
 * Central TTS fallback policy:
 * - Always blocked when `ttsSuppressed` is true (e.g. Mode Tempur).
 * - Always blocked when `safeRecordNoTts` is true (Safe Record mode guarantees no unrecorded TTS ducking).
 * - Otherwise allowed for `clip`, `hybrid`, and `tts-only`.
 */
export function shouldAllowTtsFallback(opts: {
  mode: EduVoiceMode;
  ttsSuppressed: boolean;
  safeRecordNoTts: boolean;
}): boolean {
  if (opts.ttsSuppressed) return false;
  if (opts.safeRecordNoTts) return false;
  return true;
}
