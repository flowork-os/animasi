export function normalizeSfxFolderKey(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/^sfx\//, '');
}

export function normalizeSfxManifest(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!raw || typeof raw !== 'object') return out;
  const obj = raw as Record<string, unknown>;
  const folders = (obj.folders && typeof obj.folders === 'object')
    ? (obj.folders as Record<string, unknown>)
    : (obj.entries && typeof obj.entries === 'object')
      ? (obj.entries as Record<string, unknown>)
      : obj;

  for (const [k, v] of Object.entries(folders)) {
    const key = normalizeSfxFolderKey(k);
    if (!key) continue;
    if (Array.isArray(v)) {
      const files = v
        .map((item) => (typeof item === 'string' ? item : item && typeof item === 'object' ? String((item as Record<string, unknown>).url ?? (item as Record<string, unknown>).file ?? '') : ''))
        .filter(Boolean);
      if (files.length > 0) out[key] = files;
    } else if (v && typeof v === 'object' && Array.isArray((v as Record<string, unknown>).files)) {
      const files = ((v as Record<string, unknown>).files as unknown[]).map(String).filter(Boolean);
      if (files.length > 0) out[key] = files;
    }
  }
  return out;
}

export function pickRandomIndexAntiRepeat(length: number, lastIdx: number | null | undefined): number {
  if (length <= 1) return 0;
  let idx = Math.floor(Math.random() * length);
  if (lastIdx !== null && lastIdx !== undefined && idx === lastIdx) {
    idx = (idx + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return idx;
}

export function buildLetterSfxKey(letter: string, lang: 'id' | 'en' = 'en', phonics = false): string {
  const L = String(letter || 'A').trim().toUpperCase().slice(0, 1);
  if (phonics && lang === 'en') return `edu/phonics_en/${L}`;
  return `edu/huruf_${lang}/${L}`;
}

export function buildNumberSfxKey(num: number | string, lang: 'id' | 'en' = 'en'): string {
  const n = Math.max(1, Math.min(20, Number(num) || 1));
  return `edu/angka_${lang}/${n}`;
}

export function buildShapeSfxKey(shape: string, lang: 'id' | 'en' = 'en'): string {
  const s = String(shape || 'cube').trim().toLowerCase();
  return `edu/bentuk_${lang}/${s}`;
}

export function buildAnimalSfxKey(animal: string, lang: 'id' | 'en' = 'en'): string {
  const a = String(animal || 'cow').trim().toLowerCase();
  return `edu/hewan/${a}/hewan_${lang}_${a}`;
}

export function getWeaponSfxFolderCandidates(weaponId: string, slot: 'fire' | 'explosion' | 'impact' = 'fire'): string[] {
  return [
    `weapons/${weaponId}/${slot}`,
    `senjata/${weaponId}/${slot}`,
    `combat/${slot}`,
    slot,
  ];
}
