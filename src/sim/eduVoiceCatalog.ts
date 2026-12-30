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

export function buildRescueActFolders(lang: 'id' | 'en', act: 1 | 2 | 3): string[] {
  return [`edu/frasa_${lang}/rescue_${act}`];
}

export function buildBirthdayGenericFolders(lang: 'id' | 'en'): string[] {
  return [`edu/ultah_generik_${lang}`, `edu/pujian_${lang}`];
}
