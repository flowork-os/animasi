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
  return [
    { folder: `warna_${c}/${colorKey}`, fallbackText: colorKey, pauseMs: 120 },
    { folder: `kendaraan_${c}/${vehicleId}`, fallbackText: vehicleId, pauseMs: 160 },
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
