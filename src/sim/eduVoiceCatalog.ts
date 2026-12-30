import { getShapeDef, normalizeAlphabetLetter } from './pluggable.ts';
import { getAnimalEduInfo, normalizeNumberValue } from './edu/catalog.ts';

export type EduVoiceMode = 'en' | 'id' | 'bilingual' | 'clip' | 'hybrid' | 'tts-only';

export interface EduSequenceStep {
  folder?: string;
  folders?: string[];
  key?: string;
  fallbackText?: string;
  pauseMs?: number;
}

export function toClipLang(lang: string | undefined): 'id' | 'en' {
  return lang === 'id' ? 'id' : 'en';
}

export function shouldAllowTtsFallback(
  arg: boolean | { mode?: EduVoiceMode; ttsSuppressed?: boolean; safeRecordNoTts?: boolean },
  allowPolicy = true,
): boolean {
  if (typeof arg === 'object' && arg !== null) {
    if (arg.ttsSuppressed || arg.safeRecordNoTts) return false;
    if (arg.mode === 'clip') return false;
    return allowPolicy;
  }
  return !arg && allowPolicy;
}

export function buildColoredVehicleSequence(
  lang: string,
  colorKey: string,
  vehicleId: string,
): EduSequenceStep[] {
  const c = toClipLang(lang);
  const colorFolder = `edu/warna_${c}/${colorKey}`;
  const vehFolder = `edu/kendaraan_${c}/${vehicleId}`;
  return [
    { folder: colorFolder, folders: [colorFolder], fallbackText: colorKey, pauseMs: 120 },
    { folder: vehFolder, folders: [vehFolder], fallbackText: vehicleId, pauseMs: 160 },
  ];
}

export function buildGarageSortSequence(lang: 'id' | 'en'): EduSequenceStep[] {
  const folder = `edu/frasa_${lang}/garage_join`;
  return [{ folder, folders: [folder], fallbackText: lang === 'id' ? 'Ayo masuk garasi warna!' : 'Join the color garage!' }];
}

export function buildQuizPromptSequence(
  lang: 'id' | 'en',
  kind: 'letter' | 'number' | 'shape' | 'animal',
  targetKey?: string,
): EduSequenceStep[] {
  const promptFolder = `edu/frasa_${lang}/quiz_${kind}`;
  const steps: EduSequenceStep[] = [{ folder: promptFolder, folders: [promptFolder], pauseMs: 150 }];
  if (targetKey) {
    const map = { letter: `edu/huruf_${lang}`, number: `edu/angka_${lang}`, shape: `edu/bentuk_${lang}`, animal: `edu/hewan` };
    const targetFolder = `${map[kind]}/${targetKey}`;
    steps.push({ folder: targetFolder, folders: [targetFolder], fallbackText: targetKey });
  }
  return steps;
}

export interface QuizPraiseInfo {
  text: string;
  popupTag: 'LETTER' | 'NUMBER' | 'SHAPE' | 'ANIMAL';
  popupBig: string;
  popupLabel: string;
  targetFolder: string;
}

export function buildQuizPraiseInfo(
  lang: 'id' | 'en',
  kind: 'letter' | 'number' | 'shape' | 'animal',
  rawTargetKey: string,
): QuizPraiseInfo {
  if (kind === 'letter') {
    const ch = normalizeAlphabetLetter(rawTargetKey);
    const text = lang === 'id' ? `Hebat! Ini adalah huruf ${ch}!` : `Great job! This is the letter ${ch}!`;
    return { text, popupTag: 'LETTER', popupBig: ch, popupLabel: text.toUpperCase(), targetFolder: `edu/huruf_${lang}/${ch}` };
  }
  if (kind === 'number') {
    const n = normalizeNumberValue(rawTargetKey);
    const text = lang === 'id' ? `Hebat! Ini adalah angka ${n}!` : `Great job! This is number ${n}!`;
    return { text, popupTag: 'NUMBER', popupBig: `${n}`, popupLabel: text.toUpperCase(), targetFolder: `edu/angka_${lang}/${n}` };
  }
  if (kind === 'shape') {
    const def = getShapeDef(rawTargetKey);
    const labelId = def.id === 'sphere' ? 'bulat' : def.labelId.toLowerCase();
    const labelEn = def.labelEn.toLowerCase();
    const text = lang === 'id' ? `Hebat! Ini adalah bentuk ${labelId}!` : `Great job! This is a ${labelEn}!`;
    const big = lang === 'id' ? (def.id === 'sphere' ? 'BULAT' : def.labelId.toUpperCase()) : def.labelEn.toUpperCase();
    return { text, popupTag: 'SHAPE', popupBig: big, popupLabel: text.toUpperCase(), targetFolder: `edu/bentuk_${lang}/${def.id}` };
  }
  const key = rawTargetKey.trim().toLowerCase();
  const info = getAnimalEduInfo(key);
  const nameId = (info?.labelId ?? key).toLowerCase();
  const nameEn = (info?.labelEn ?? key).toLowerCase();
  const text = lang === 'id' ? `Hebat! Ini adalah ${nameId}!` : `Great job! This is a ${nameEn}!`;
  const big = (lang === 'id' ? (info?.labelId ?? key) : (info?.labelEn ?? key)).toUpperCase();
  return { text, popupTag: 'ANIMAL', popupBig: big, popupLabel: text.toUpperCase(), targetFolder: `edu/hewan/${info?.assetId ?? key}` };
}

export function buildQuizPraiseSequence(
  lang: 'id' | 'en',
  kind: 'letter' | 'number' | 'shape' | 'animal',
  rawTargetKey: string,
): EduSequenceStep[] {
  const praise = buildQuizPraiseInfo(lang, kind, rawTargetKey);
  return [
    { folder: `edu/pujian_${lang}`, folders: [`edu/pujian_${lang}`, 'edu/pujian_en'], pauseMs: 110 },
    { folder: praise.targetFolder, folders: [praise.targetFolder], fallbackText: praise.popupBig },
  ];
}

export function buildRescueActFolders(lang: 'id' | 'en', act: 1 | 2 | 3): string[] {
  return [`edu/frasa_${lang}/rescue_${act}`];
}

export function buildBirthdayGenericFolders(lang: 'id' | 'en'): string[] {
  return [`edu/ultah_generik_${lang}`, `edu/pujian_${lang}`];
}
