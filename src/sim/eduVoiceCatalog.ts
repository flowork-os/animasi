export type EduVoiceMode = 'en' | 'id' | 'bilingual';

export interface EduSequenceStep {
  folder: string;
  key?: string;
  fallbackText?: string;
  pauseMs?: number;
}

export function toClipLang(lang: string | undefined): 'id' | 'en' {
  return lang === 'id' ? 'id' : 'en';
}

export function shouldAllowTtsFallback(safeRecordNoTts: boolean, allowPolicy = true): boolean {
  return !safeRecordNoTts && allowPolicy;
}

export function buildColoredVehicleSequence(
  lang: 'id' | 'en',
  colorKey: string,
  vehicleId: string,
): EduSequenceStep[] {
  return [
    { folder: `warna_${lang}/${colorKey}`, fallbackText: colorKey, pauseMs: 120 },
    { folder: `kendaraan_${lang}/${vehicleId}`, fallbackText: vehicleId, pauseMs: 160 },
  ];
}

export function buildGarageSortSequence(lang: 'id' | 'en'): EduSequenceStep[] {
  return [{ folder: `frasa_${lang}/garage_join`, fallbackText: lang === 'id' ? 'Ayo masuk garasi warna!' : 'Join the color garage!' }];
}

export function buildQuizPromptSequence(
  lang: 'id' | 'en',
  kind: 'letter' | 'number' | 'shape' | 'animal',
  targetKey?: string,
): EduSequenceStep[] {
  const steps: EduSequenceStep[] = [{ folder: `frasa_${lang}/quiz_${kind}`, pauseMs: 150 }];
  if (targetKey) {
    const map = { letter: `huruf_${lang}`, number: `angka_${lang}`, shape: `bentuk_${lang}`, animal: `hewan` };
    steps.push({ folder: `${map[kind]}/${targetKey}`, fallbackText: targetKey });
  }
  return steps;
}

export function buildRescueActFolders(lang: 'id' | 'en', act: 1 | 2 | 3): string[] {
  return [`frasa_${lang}/rescue_${act}`];
}

export function buildBirthdayGenericFolders(lang: 'id' | 'en'): string[] {
  return [`ultah_generik_${lang}`, `pujian_${lang}`];
}
