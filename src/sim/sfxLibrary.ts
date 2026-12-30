export const SUPPORTED_SFX_EXTENSIONS = [
  '.wav',
  '.mp3',
  '.ogg',
  '.m4a',
  '.aac',
  '.flac',
  '.webm',
] as const;

export const ALPHABET_UPPER = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
export const NUMBERS_1_TO_20 = Array.from({ length: 20 }, (_, i) => String(i + 1));

export const SFX_SHAPE_KEYS = [
  'triangle',
  'pyramid',
  'cube',
  'sphere',
  'cylinder',
  'cone',
  'diamond',
  'star',
  'donut',
  'heart',
] as const;

export const SFX_COLOR_KEYS = [
  'red',
  'blue',
  'green',
  'yellow',
  'pink',
  'purple',
  'orange',
  'cyan',
] as const;

export const SFX_ANIMAL_KEYS = ['cow', 'dog', 'horse', 'sheep'] as const;

export const SFX_VEHICLE_KEYS = [
  'dump_truck',
  'cargo_truck',
  'city_bus',
  'suv_offroad',
  'sport_car',
  'supercar_svj',
  'suv_g63',
  'pickup_raptor',
  'farm_tractor',
  'heavy_tractor',
  'prop_plane',
  'light_jet',
  'helicopter',
  'robot_unit',
  'satria_bintang',
  'penjaga_lampion',
  'penjelajah_aurora',
  'siluman_rubah',
  'citizen',
] as const;

export const SFX_FRASA_KEYS = [
  'quiz_letter',
  'quiz_number',
  'quiz_shape',
  'quiz_animal',
  'garage_join',
  'rescue_1',
  'rescue_2',
  'rescue_3',
] as const;

/** Canonical folder tree matching doc/LISTVOICE.md & doc/filtur.md (1 jenis = 1 folder). */
export const ALL_SFX_FOLDERS: string[] = [
  // Aksi, Tempur & Roblox
  'aksi/teriakan',
  'aksi/mengeluh',
  'aksi/marah',
  'aksi/kaget',
  'aksi/sorak',
  'aksi/reaksi_ledakan',
  'aksi/mati_ko',
  'aksi/tembakan',
  'aksi/tembakan/mg',
  'aksi/tembakan/sniper',
  'aksi/tembakan/bazooka',
  'aksi/tembakan/cannon',
  'aksi/tembakan/laser',
  'aksi/tembakan/plasma',
  'aksi/tembakan/rocket',
  'aksi/tembakan/emp',
  'aksi/ledakan',
  'aksi/kena_tembak',
  'aksi/alarm_boss',
  'aksi/powerup',

  // Kendaraan, Truk & Tabrakan
  'kendaraan/tabrakan_truk',
  'kendaraan/tabrakan_mobil',
  'kendaraan/benturan',
  'kendaraan/runtuh',
  'kendaraan/rem_ban',
  'kendaraan/klakson_truk',
  'kendaraan/klakson_mobil',
  'kendaraan/sirene',
  'kendaraan/semprot_air',

  // Mekanika Dunia & Cuaca
  'dunia/trampolin',
  'dunia/domino',
  'dunia/cuci_mobil',
  'dunia/gerbang',
  'dunia/petir',
  'dunia/kembang_api',

  // Edukasi & Belajar (Pengganti TTS)
  ...ALPHABET_UPPER.map((ch) => `edu/huruf_id/${ch}`),
  ...ALPHABET_UPPER.map((ch) => `edu/huruf_en/${ch}`),
  ...ALPHABET_UPPER.map((ch) => `edu/phonics_en/${ch}`),
  ...NUMBERS_1_TO_20.map((n) => `edu/angka_id/${n}`),
  ...NUMBERS_1_TO_20.map((n) => `edu/angka_en/${n}`),
  ...SFX_SHAPE_KEYS.map((s) => `edu/bentuk_id/${s}`),
  ...SFX_SHAPE_KEYS.map((s) => `edu/bentuk_en/${s}`),
  ...SFX_COLOR_KEYS.map((c) => `edu/warna_id/${c}`),
  ...SFX_COLOR_KEYS.map((c) => `edu/warna_en/${c}`),
  ...SFX_VEHICLE_KEYS.map((v) => `edu/kendaraan_id/${v}`),
  ...SFX_VEHICLE_KEYS.map((v) => `edu/kendaraan_en/${v}`),
  ...SFX_FRASA_KEYS.map((f) => `edu/frasa_id/${f}`),
  ...SFX_FRASA_KEYS.map((f) => `edu/frasa_en/${f}`),
  ...SFX_ANIMAL_KEYS.map((a) => `edu/hewan/${a}`),
  'edu/pujian_id',
  'edu/pujian_en',
  'edu/salah_id',
  'edu/salah_en',
  'edu/cta_short_id',
  'edu/cta_short_en',
  'edu/ultah_id',
  'edu/ultah_en',
  'edu/ultah_generik_id',
  'edu/ultah_generik_en',
];

export interface SfxManifest {
  version: number;
  totalFiles: number;
  folders: Record<string, string[]>;
}

/** Validates whether a filename is a supported audio clip for public/sfx/. */
export function isSupportedSfxFilename(filename: string): boolean {
  const lower = filename.trim().toLowerCase();
  if (!lower || lower.startsWith('.') || lower === 'manifest.json' || lower === 'readme.md') {
    return false;
  }
  return SUPPORTED_SFX_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/** Normalizes both v2 (`{ folders: {...} }`) and legacy flat (`{ scream: [...] }`) manifests cleanly. */
export function normalizeSfxManifest(raw: unknown): SfxManifest {
  const folders: Record<string, string[]> = {};
  if (!raw || typeof raw !== 'object') {
    return { version: 2, totalFiles: 0, folders };
  }
  const obj = raw as Record<string, unknown>;
  const src =
    obj.folders && typeof obj.folders === 'object' && !Array.isArray(obj.folders)
      ? (obj.folders as Record<string, unknown>)
      : obj;

  let totalFiles = 0;
  for (const [rawKey, value] of Object.entries(src)) {
    if (rawKey === 'version' || rawKey === 'totalFiles' || !Array.isArray(value)) continue;
    const key = normalizeSfxFolderKey(rawKey);
    const urls = value.filter((u): u is string => typeof u === 'string' && u.startsWith('/sfx/'));
    if (urls.length > 0) {
      folders[key] = urls;
      totalFiles += urls.length;
    }
  }
  return { version: 2, totalFiles, folders };
}

export function normalizeSfxFolderKey(rawKey: string): string {
  const cleaned = rawKey.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').trim();
  // Legacy v1 category aliases kept compatible
  const legacy: Record<string, string> = {
    scream: 'aksi/teriakan',
    groan: 'aksi/mengeluh',
    rage: 'aksi/marah',
    yelp: 'aksi/kaget',
    cheer: 'aksi/sorak',
    blast: 'aksi/reaksi_ledakan',
  };
  return legacy[cleaned.toLowerCase()] ?? cleaned;
}

/**
 * Picks a random audio URL from a folder pool while avoiding repeating the exact
 * previous clip whenever the folder has 2+ clips (keeps videos lively & non-repetitive).
 */
export function pickRandomAntiRepeat(
  pool: readonly string[],
  lastPicked: string | null | undefined,
  rng: () => number = Math.random,
): string | null {
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const candidates = lastPicked ? pool.filter((u) => u !== lastPicked) : pool;
  const active = candidates.length > 0 ? candidates : pool;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * active.length);
  return active[idx];
}

/** Same anti-repeat selector for generic AudioBuffer arrays by index. */
export function pickRandomIndexAntiRepeat(
  length: number,
  lastIndex: number,
  rng: () => number = Math.random,
): number {
  if (length <= 0) return -1;
  if (length === 1) return 0;
  const pick = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (length - 1));
  return lastIndex >= 0 && lastIndex < length && pick >= lastIndex ? pick + 1 : pick;
}

export function getWeaponSfxFolderCandidates(weaponKind: string): string[] {
  const k = weaponKind.toLowerCase();
  if (k === 'dual_mg' || k === 'biker_smg') return ['aksi/tembakan/mg', 'aksi/tembakan'];
  if (k === 'sniper_rail' || k === 'harpoon_rail') return ['aksi/tembakan/sniper', 'aksi/tembakan'];
  if (k === 'bazoka_blok') return ['aksi/tembakan/bazooka', 'aksi/tembakan'];
  if (k === 'naval_cannon' || k === 'boulder_cannon' || k === 'crate_mortar' || k === 'seismic_slam') {
    return ['aksi/tembakan/cannon', 'aksi/tembakan'];
  }
  if (k === 'laser_beam') return ['aksi/tembakan/laser', 'aksi/tembakan'];
  if (k === 'twin_plasma' || k === 'energy_bolt') return ['aksi/tembakan/plasma', 'aksi/tembakan'];
  if (k === 'heat_missile' || k === 'air_rocket') return ['aksi/tembakan/rocket', 'aksi/tembakan'];
  if (k === 'emp_burst' || k === 'sonic_pulse') return ['aksi/tembakan/emp', 'aksi/tembakan'];
  return ['aksi/tembakan'];
}

export function buildLetterSfxKey(letter: string, lang: 'en' | 'id'): string {
  const clean = letter.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 1) || 'A';
  return `edu/huruf_${lang}/${clean}`;
}

export function buildNumberSfxKey(n: number, lang: 'en' | 'id'): string {
  const clamped = Math.max(1, Math.min(20, Math.round(n)));
  return `edu/angka_${lang}/${clamped}`;
}

export function buildShapeSfxKey(shapeId: string, lang: 'en' | 'id'): string {
  const clean = shapeId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return `edu/bentuk_${lang}/${clean}`;
}

export function buildColorSfxKey(colorId: string, lang: 'en' | 'id'): string {
  const clean = colorId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return `edu/warna_${lang}/${clean}`;
}

export function buildAnimalSfxKey(animalId: string): string {
  const clean = animalId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return `edu/hewan/${clean}`;
}

export function buildVehicleSfxKey(vehicleId: string, lang: 'en' | 'id'): string {
  const clean = vehicleId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return `edu/kendaraan_${lang}/${clean}`;
}

export function buildFrasaSfxKey(frasaKey: string, lang: 'en' | 'id'): string {
  const clean = frasaKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return `edu/frasa_${lang}/${clean}`;
}

