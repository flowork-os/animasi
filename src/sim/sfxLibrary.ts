export interface NormalizedSfxManifest {
  version: 2;
  totalFiles: number;
  folders: Record<string, string[]>;
}

const LEGACY_FOLDER_ALIASES: Record<string, string> = {
  scream: 'aksi/teriakan',
  groan: 'aksi/mengeluh',
  yelp: 'aksi/kaget',
  rage: 'aksi/marah',
  cheer: 'aksi/sorak',
};

const SUPPORTED_EXT_RE = /\.(wav|mp3|ogg|m4a|flac|webm)$/i;

const LETTER_FOLDERS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
const NUMBER_FOLDERS = Array.from({ length: 20 }, (_, i) => String(i + 1));
const SHAPE_FOLDERS = ['cone', 'cube', 'cylinder', 'diamond', 'donut', 'heart', 'pyramid', 'sphere', 'star', 'triangle'];
const COLOR_FOLDERS = ['blue', 'cyan', 'green', 'orange', 'pink', 'purple', 'red', 'yellow'];
const ANIMAL_FOLDERS = ['cow', 'dog', 'horse', 'sheep'];

export const ALL_SFX_FOLDERS: readonly string[] = [
  'aksi/teriakan',
  'aksi/mengeluh',
  'aksi/kaget',
  'aksi/marah',
  'aksi/sorak',
  'aksi/tembakan',
  'aksi/tembakan/bazooka',
  'aksi/tembakan/sniper',
  'aksi/tembakan/mg',
  'kendaraan/tabrakan_truk',
  ...LETTER_FOLDERS.map((L) => `edu/huruf_id/${L}`),
  ...LETTER_FOLDERS.map((L) => `edu/huruf_en/${L}`),
  ...LETTER_FOLDERS.map((L) => `edu/phonics_en/${L}`),
  ...NUMBER_FOLDERS.map((n) => `edu/angka_id/${n}`),
  ...NUMBER_FOLDERS.map((n) => `edu/angka_en/${n}`),
  ...SHAPE_FOLDERS.map((s) => `edu/bentuk_id/${s}`),
  ...SHAPE_FOLDERS.map((s) => `edu/bentuk_en/${s}`),
  ...COLOR_FOLDERS.map((c) => `edu/warna_id/${c}`),
  ...COLOR_FOLDERS.map((c) => `edu/warna_en/${c}`),
  ...ANIMAL_FOLDERS.map((a) => `edu/hewan/${a}`),
  'edu/pujian_id',
  'edu/pujian_en',
  'edu/cta_short_id',
  'edu/cta_short_en',
  'edu/ultah_generik_id',
  'edu/ultah_generik_en',
];

export function isSupportedSfxFilename(filename: string): boolean {
  const clean = String(filename || '').trim();
  if (!clean || clean.startsWith('.')) return false;
  return SUPPORTED_EXT_RE.test(clean);
}

export function normalizeSfxFolderKey(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/^sfx\//, '');
  if (!cleaned) return '';
  return LEGACY_FOLDER_ALIASES[cleaned.toLowerCase()] ?? cleaned;
}

export function normalizeSfxManifest(raw: unknown): NormalizedSfxManifest {
  const foldersOut: Record<string, string[]> = {};
  if (!raw || typeof raw !== 'object') {
    return { version: 2, totalFiles: 0, folders: foldersOut };
  }
  const obj = raw as Record<string, unknown>;
  const source =
    obj.folders && typeof obj.folders === 'object'
      ? (obj.folders as Record<string, unknown>)
      : obj.entries && typeof obj.entries === 'object'
        ? (obj.entries as Record<string, unknown>)
        : obj;

  let totalFiles = 0;
  for (const [k, v] of Object.entries(source)) {
    const key = normalizeSfxFolderKey(k);
    if (!key) continue;
    let rawList: unknown[] = [];
    if (Array.isArray(v)) {
      rawList = v;
    } else if (v && typeof v === 'object' && Array.isArray((v as Record<string, unknown>).files)) {
      rawList = (v as Record<string, unknown>).files as unknown[];
    }
    const files = rawList
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          return String(rec.url ?? rec.file ?? '').trim();
        }
        return '';
      })
      .filter(Boolean);
    if (files.length === 0) continue;
    const prev = foldersOut[key];
    if (prev) {
      for (const f of files) {
        if (!prev.includes(f)) {
          prev.push(f);
          totalFiles += 1;
        }
      }
    } else {
      foldersOut[key] = files;
      totalFiles += files.length;
    }
  }
  return { version: 2, totalFiles, folders: foldersOut };
}

export function pickRandomIndexAntiRepeat(
  length: number,
  lastIdx: number | null | undefined,
  rng: () => number = Math.random,
): number {
  if (length <= 0) return -1;
  if (length === 1) return 0;
  const r = Math.max(0, Math.min(0.999999, rng()));
  let idx = Math.floor(r * length);
  if (lastIdx !== null && lastIdx !== undefined && idx === lastIdx) {
    idx = (idx + 1 + Math.floor(Math.max(0, Math.min(0.999999, rng())) * (length - 1))) % length;
  }
  return idx;
}

export function pickRandomAntiRepeat<T>(
  pool: readonly T[],
  lastItem: T | null | undefined,
  rng: () => number = Math.random,
): T | null {
  if (!pool || pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const lastIdx = lastItem !== null && lastItem !== undefined ? pool.indexOf(lastItem) : -1;
  const idx = pickRandomIndexAntiRepeat(pool.length, lastIdx, rng);
  return idx >= 0 ? pool[idx] : pool[0];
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

export function buildColorSfxKey(color: string, lang: 'id' | 'en' = 'en'): string {
  const c = String(color || 'red').trim().toLowerCase();
  return `edu/warna_${lang}/${c}`;
}

export function buildAnimalSfxKey(animal: string): string {
  const a = String(animal || 'cow').trim().toLowerCase();
  return `edu/hewan/${a}`;
}

export function getWeaponSfxFolderCandidates(weaponId: string): string[] {
  const id = String(weaponId || '').toLowerCase();
  if (id.includes('sniper') || id.includes('rail')) return ['aksi/tembakan/sniper', 'aksi/tembakan'];
  if (id.includes('mg') || id.includes('minigun') || id.includes('gattling')) return ['aksi/tembakan/mg', 'aksi/tembakan'];
  if (id.includes('bazooka') || id.includes('bazoka') || id.includes('rpg') || id.includes('rocket')) {
    return ['aksi/tembakan/bazooka', 'aksi/tembakan'];
  }
  return ['aksi/tembakan'];
}
