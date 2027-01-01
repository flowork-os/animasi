import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const CATEGORIES = [
  'characters',
  'outfits',
  'hats',
  'shoes',
  'props',
  'vehicles',
  'actions',
  'stages',
  'weather',
  'cameras',
];

const ID_RE = /^[a-z][a-z0-9_]*$/;

const COMMON_KEYS = ['schemaVersion', 'category', 'id', 'label', 'description'];
const EXTRA_ALLOWED_KEYS = {
  characters: ['gender', 'heightScale'],
  outfits: ['defaultColor', 'defaultAccentColor', 'supportsGenders'],
  hats: ['defaultColor', 'hidesTopHair'],
  shoes: ['defaultColor', 'soleHeight'],
  props: ['socket', 'defaultColor'],
  vehicles: ['defaultColor', 'lengthM', 'wheelRadiusM'],
  actions: [
    'usesVehicle',
    'isSitting',
    'isMoving',
    'moveSpeed',
    'duoOnly',
    'role',
    'emotions',
    'energy',
    'idealDur',
    'maxPerSong',
    'allowedMaps',
    'setpiece',
    'followUp',
  ],
  stages: [
    'theme',
    'defaultSkyTop',
    'defaultSkyMid',
    'defaultGround',
    'foliageColor',
    'hasCityTowers',
    'hasNatureTrees',
    'hasLanterns',
    'hasAurora',
    'hasWater',
  ],
  weather: ['particleKind'],
  cameras: ['vehicleCompatible'],
};

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

export function syncVClip(customRootDir = rootDir) {
  const baseDir = path.join(customRootDir, 'src/vclip');
  const errors = [];
  const registry = {};

  for (const cat of CATEGORIES) {
    const catDir = path.join(baseDir, cat);
    const allowed = new Set([...COMMON_KEYS, ...EXTRA_ALLOWED_KEYS[cat]]);
    const items = [];

    if (fs.existsSync(catDir)) {
      const dirs = fs
        .readdirSync(catDir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
        .sort((a, b) => a.name.localeCompare(b.name));

      for (const ent of dirs) {
        const id = ent.name;
        const manifestPath = path.join(catDir, id, 'manifest.json');
        if (!ID_RE.test(id)) {
          errors.push(`[${cat}/${id}] invalid plugin folder id`);
          continue;
        }
        if (!fs.existsSync(manifestPath)) {
          errors.push(`[${cat}/${id}] missing manifest.json`);
          continue;
        }
        let raw;
        try {
          raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        } catch (err) {
          errors.push(`[${cat}/${id}] invalid JSON: ${err.message}`);
          continue;
        }
        for (const k of Object.keys(raw)) {
          if (!allowed.has(k)) errors.push(`[${cat}/${id}] unknown key "${k}"`);
        }
        if (raw.schemaVersion !== 1) errors.push(`[${cat}/${id}] schemaVersion must be 1`);
        if (raw.category !== cat) errors.push(`[${cat}/${id}] category "${raw.category}" != "${cat}"`);
        if (raw.id !== id) errors.push(`[${cat}/${id}] id "${raw.id}" != folder "${id}"`);
        if (typeof raw.label !== 'string' || raw.label.trim().length === 0) {
          errors.push(`[${cat}/${id}] label must be non-empty string`);
        }
        if (cat === 'actions') {
          const validRoles = ['anchor', 'memory_solo', 'memory_duo', 'emotion_burst'];
          const validDurs = ['short', 'medium', 'long'];
          if (raw.role !== undefined && !validRoles.includes(raw.role)) {
            errors.push(`[${cat}/${id}] role must be one of ${validRoles.join('|')}`);
          }
          if (raw.idealDur !== undefined && !validDurs.includes(raw.idealDur)) {
            errors.push(`[${cat}/${id}] idealDur must be one of ${validDurs.join('|')}`);
          }
          if (raw.energy !== undefined && (!Number.isInteger(raw.energy) || raw.energy < 1 || raw.energy > 5)) {
            errors.push(`[${cat}/${id}] energy must be integer 1..5`);
          }
          if (raw.maxPerSong !== undefined && (!Number.isInteger(raw.maxPerSong) || raw.maxPerSong < 1)) {
            errors.push(`[${cat}/${id}] maxPerSong must be integer >= 1`);
          }
          for (const arrKey of ['emotions', 'allowedMaps', 'followUp']) {
            if (raw[arrKey] !== undefined && (!Array.isArray(raw[arrKey]) || !raw[arrKey].every((v) => typeof v === 'string' && v.trim().length > 0))) {
              errors.push(`[${cat}/${id}] ${arrKey} must be an array of non-empty strings`);
            }
          }
          if (raw.setpiece !== undefined && (typeof raw.setpiece !== 'string' || raw.setpiece.trim().length === 0)) {
            errors.push(`[${cat}/${id}] setpiece must be non-empty string`);
          }
        }
        items.push(raw);
      }
    }
    registry[cat] = items;
  }

  if (errors.length > 0) {
    throw new Error(`VClip Plugin validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  const lines = [
    '// AUTO-GENERATED by scripts/sync-vclip.mjs — DO NOT EDIT MANUALLY.',
    '// Source of truth: src/vclip/<category>/<id>/manifest.json',
    'import type {',
    '  VClipActionManifest,',
    '  VClipCameraManifest,',
    '  VClipCharacterManifest,',
    '  VClipHatManifest,',
    '  VClipOutfitManifest,',
    '  VClipPropManifest,',
    '  VClipShoeManifest,',
    '  VClipStageManifest,',
    '  VClipVehicleManifest,',
    '  VClipWeatherManifest,',
    "} from '../sim/vclip/pluginTypes.ts';",
    '',
  ];

  const typeMap = {
    characters: 'VClipCharacterManifest',
    outfits: 'VClipOutfitManifest',
    hats: 'VClipHatManifest',
    shoes: 'VClipShoeManifest',
    props: 'VClipPropManifest',
    vehicles: 'VClipVehicleManifest',
    actions: 'VClipActionManifest',
    stages: 'VClipStageManifest',
    weather: 'VClipWeatherManifest',
    cameras: 'VClipCameraManifest',
  };

  for (const cat of CATEGORIES) {
    const upper = cat.toUpperCase();
    const list = registry[cat];
    lines.push(
      `export const VCLIP_${upper}_PLUGINS: readonly ${typeMap[cat]}[] = ${JSON.stringify(list, null, 2)};`,
    );
    lines.push(
      `export const VCLIP_${upper}_IDS: readonly string[] = VCLIP_${upper}_PLUGINS.map((p) => p.id);`,
    );
    lines.push('');
  }

  const total = Object.values(registry).reduce((sum, arr) => sum + arr.length, 0);
  const changed = writeIfChanged(path.join(baseDir, 'registry.generated.ts'), lines.join('\n'));
  return { total, counts: Object.fromEntries(CATEGORIES.map((c) => [c, registry[c].length])), changed };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  try {
    const res = syncVClip();
    console.log(`[sync-vclip] ${res.total} plugin(s)${res.changed ? ' (updated)' : ''}`);
  } catch (err) {
    console.error(`[sync-vclip] ERROR: ${err.message}`);
    process.exit(1);
  }
}
