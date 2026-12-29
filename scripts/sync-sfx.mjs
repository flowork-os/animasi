import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultRoot = path.resolve(__dirname, '..');

const SUPPORTED_EXTS = new Set(['.wav', '.mp3', '.ogg', '.m4a', '.aac', '.flac', '.webm']);
const ALPHABET = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
const NUMBERS = Array.from({ length: 20 }, (_, i) => String(i + 1));
const SHAPES = ['triangle', 'pyramid', 'cube', 'sphere', 'cylinder', 'cone', 'diamond', 'star', 'donut', 'heart'];
const COLORS = ['red', 'blue', 'green', 'yellow', 'pink', 'purple', 'orange', 'cyan'];
const VEHICLES = [
  'dump_truck', 'cargo_truck', 'city_bus', 'suv_offroad', 'sport_car', 'supercar_svj', 'suv_g63',
  'pickup_raptor', 'farm_tractor', 'heavy_tractor', 'prop_plane', 'light_jet', 'helicopter',
  'robot_unit', 'satria_bintang', 'penjaga_lampion', 'penjelajah_aurora', 'siluman_rubah', 'citizen',
];
const FRASA = ['quiz_letter', 'quiz_number', 'quiz_shape', 'quiz_animal', 'garage_join', 'rescue_1', 'rescue_2', 'rescue_3'];
const ANIMALS = ['cow', 'dog', 'horse', 'sheep'];

export const SFX_DEFAULT_FOLDERS = [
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
  'kendaraan/tabrakan_truk',
  'kendaraan/tabrakan_mobil',
  'kendaraan/benturan',
  'kendaraan/runtuh',
  'kendaraan/rem_ban',
  'kendaraan/klakson_truk',
  'kendaraan/klakson_mobil',
  'kendaraan/sirene',
  'kendaraan/semprot_air',
  'dunia/trampolin',
  'dunia/domino',
  'dunia/cuci_mobil',
  'dunia/gerbang',
  'dunia/petir',
  'dunia/kembang_api',
  ...ALPHABET.map((c) => `edu/huruf_id/${c}`),
  ...ALPHABET.map((c) => `edu/huruf_en/${c}`),
  ...ALPHABET.map((c) => `edu/phonics_en/${c}`),
  ...NUMBERS.map((n) => `edu/angka_id/${n}`),
  ...NUMBERS.map((n) => `edu/angka_en/${n}`),
  ...SHAPES.map((s) => `edu/bentuk_id/${s}`),
  ...SHAPES.map((s) => `edu/bentuk_en/${s}`),
  ...COLORS.map((c) => `edu/warna_id/${c}`),
  ...COLORS.map((c) => `edu/warna_en/${c}`),
  ...VEHICLES.map((v) => `edu/kendaraan_id/${v}`),
  ...VEHICLES.map((v) => `edu/kendaraan_en/${v}`),
  ...FRASA.map((f) => `edu/frasa_id/${f}`),
  ...FRASA.map((f) => `edu/frasa_en/${f}`),
  ...ANIMALS.map((a) => `edu/hewan/${a}`),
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

function isAudioFile(name) {
  if (!name || name.startsWith('.')) return false;
  const lower = name.toLowerCase();
  if (lower === 'manifest.json' || lower === 'readme.md') return false;
  return SUPPORTED_EXTS.has(path.extname(lower));
}

function encodeSfxUrl(relPosix) {
  return '/sfx/' + relPosix.split('/').map(encodeURIComponent).join('/');
}

export function ensureSfxFolders(rootDir = defaultRoot) {
  const sfxDir = path.join(rootDir, 'public/sfx');
  fs.mkdirSync(sfxDir, { recursive: true });
  for (const rel of SFX_DEFAULT_FOLDERS) {
    fs.mkdirSync(path.join(sfxDir, rel), { recursive: true });
  }
  return sfxDir;
}

/**
 * Recursively scans public/sfx/** for audio files and writes public/sfx/manifest.json
 * keyed by folder path (e.g. "aksi/teriakan": ["/sfx/aksi/teriakan/scream_01.wav", ...]).
 */
export function syncSfx(rootDir = defaultRoot, opts = {}) {
  const sfxDir = opts.ensureFolders ? ensureSfxFolders(rootDir) : path.join(rootDir, 'public/sfx');
  fs.mkdirSync(sfxDir, { recursive: true });

  const folders = {};
  let totalFiles = 0;

  function walk(absDir, relPosix) {
    let entries;
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue;
      const full = path.join(absDir, ent.name);
      const nextRel = relPosix ? `${relPosix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) {
        walk(full, nextRel);
      } else if (ent.isFile() && isAudioFile(ent.name)) {
        const folderKey = relPosix || '_root';
        if (!folders[folderKey]) folders[folderKey] = [];
        folders[folderKey].push(encodeSfxUrl(nextRel));
        totalFiles += 1;
      }
    }
  }

  walk(sfxDir, '');

  const manifest = {
    version: 2,
    totalFiles,
    folders,
  };
  const manifestPath = path.join(sfxDir, 'manifest.json');
  const nextJson = JSON.stringify(manifest, null, 2) + '\n';
  const prevJson = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, 'utf8') : '';
  if (prevJson !== nextJson) {
    fs.writeFileSync(manifestPath, nextJson);
  }
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ensure = process.argv.includes('--init');
  const m = syncSfx(defaultRoot, { ensureFolders: ensure });
  console.log(`[sfx] manifest.json synced: ${m.totalFiles} audio file(s) across ${Object.keys(m.folders).length} folder(s).`);
}
