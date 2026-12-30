import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const VALID_CATEGORIES = new Set(['core', 'play', 'action', 'edu', 'challenge']);
const VALID_STATUS = new Set(['active', 'planned']);
const VALID_DIRECTORS = new Set([
  'manual',
  'auto_run',
  'battle_shorts',
  'spelling_auto',
  'edu_seek',
  'stage_auto',
]);
const VALID_MOVERS = new Set(['keep', 'corridor_clean', 'freeze_hide', 'hide', 'stage_only']);
const ALLOWED_TOP_KEYS = new Set([
  'schemaVersion',
  'id',
  'label',
  'category',
  'status',
  'description',
  'world',
  'player',
  'audio',
  'camera',
  'hud',
  'ads',
  'recording',
  'antiDuplicate',
]);
const SECTION_KEYS = {
  world: [
    'autoTraffic', 'backgroundMovers', 'staticDecor', 'destructibles', 'weatherParticles',
    'treeTopple', 'carDent', 'fireAndDamage', 'playgroundTriggers', 'carWashTriggers', 'rescueDispatch',
  ],
  player: ['manualControl', 'allowVehicleSwitch', 'allowTrailerHitch', 'weaponsEnabled'],
  audio: [
    'engine', 'siren', 'vocalReaction', 'worldSfx', 'movementStep',
    'eduQuiz', 'ambientWind', 'music', 'ui', 'allowTtsFallback',
  ],
  camera: ['director', 'lockPreset', 'allowUserOrbit'],
  hud: ['showDriveHud', 'showBattleHud', 'showEduBanner', 'showSafeFrame9x16'],
  ads: ['enabled', 'protectedMode', 'policyKey'],
  recording: ['autoStartStop', 'noTtsSafe', 'defaultAspect'],
  antiDuplicate: ['enabled', 'historyWindow', 'minDiversityDimensions'],
};
const ID_RE = /^[a-z][a-z0-9_]*$/;

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

export function syncModes(customRootDir = rootDir) {
  const modesDir = path.join(customRootDir, 'src/modes');
  const errors = [];
  const bundles = [];
  const seenIds = new Set();

  if (fs.existsSync(modesDir)) {
    const entries = fs
      .readdirSync(modesDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const ent of entries) {
      const id = ent.name;
      const dir = path.join(modesDir, id);
      const manifestPath = path.join(dir, 'manifest.json');
      const indexPath = path.join(dir, 'index.ts');

      if (!ID_RE.test(id)) errors.push(`[${id}] invalid folder id`);
      if (!fs.existsSync(manifestPath)) errors.push(`[${id}] missing manifest.json`);
      if (!fs.existsSync(indexPath)) errors.push(`[${id}] missing index.ts`);
      if (!fs.existsSync(manifestPath) || !fs.existsSync(indexPath)) continue;

      let raw;
      try {
        raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      } catch (err) {
        errors.push(`[${id}] invalid JSON: ${err.message}`);
        continue;
      }

      for (const k of Object.keys(raw)) {
        if (!ALLOWED_TOP_KEYS.has(k)) errors.push(`[${id}] unknown top-level key "${k}"`);
      }
      if (raw.schemaVersion !== 1) errors.push(`[${id}] schemaVersion must equal 1`);
      if (raw.id !== id) errors.push(`[${id}] manifest id "${String(raw.id)}" != folder "${id}"`);
      if (typeof raw.label !== 'string' || !raw.label.trim()) errors.push(`[${id}] label must be non-empty string`);
      if (!VALID_CATEGORIES.has(raw.category)) errors.push(`[${id}] invalid category "${String(raw.category)}"`);
      if (!VALID_STATUS.has(raw.status)) errors.push(`[${id}] invalid status "${String(raw.status)}"`);
      if (typeof raw.description !== 'string' || !raw.description.trim()) {
        errors.push(`[${id}] description must be non-empty string`);
      }

      for (const [sec, allowed] of Object.entries(SECTION_KEYS)) {
        if (!raw[sec]) continue;
        if (typeof raw[sec] !== 'object' || Array.isArray(raw[sec])) {
          errors.push(`[${id}] section "${sec}" must be object`);
          continue;
        }
        for (const k of Object.keys(raw[sec])) {
          if (!allowed.includes(k)) errors.push(`[${id}] unknown key ${sec}.${k}`);
        }
      }
      if (raw.world?.backgroundMovers && !VALID_MOVERS.has(raw.world.backgroundMovers)) {
        errors.push(`[${id}] invalid world.backgroundMovers "${raw.world.backgroundMovers}"`);
      }
      if (raw.camera?.director && !VALID_DIRECTORS.has(raw.camera.director)) {
        errors.push(`[${id}] invalid camera.director "${raw.camera.director}"`);
      }
      if (seenIds.has(id)) {
        errors.push(`[${id}] duplicate mode id`);
        continue;
      }
      seenIds.add(id);
      bundles.push({ id, manifest: raw });
    }
  }

  if (errors.length > 0) {
    throw new Error(`Mode Bundle validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  bundles.sort((a, b) => a.id.localeCompare(b.id));

  const imports = bundles.map((b, i) => `import modePlugin_${i}_${b.id} from './${b.id}/index.ts';`);
  const idsLiteral = bundles.map((b) => JSON.stringify(b.id)).join(', ');
  const manifestLines = bundles.map(
    (b) => `  ${JSON.stringify(b.id)}: ${JSON.stringify(b.manifest, null, 2).replace(/\n/g, '\n  ')},`,
  );
  const pluginLines = bundles.map((b, i) => `  modePlugin_${i}_${b.id},`);

  const content = `// AUTO-GENERATED by scripts/sync-modes.mjs — DO NOT EDIT MANUALLY.
// Source of truth: src/modes/<id>/{manifest.json,index.ts}
import type { ModeFolderManifest, ModePlugin } from './types.ts';
${imports.join('\n')}

export const MODE_FOLDER_IDS: readonly string[] = [${idsLiteral}];

export const MODE_FOLDER_MANIFESTS: Readonly<Record<string, ModeFolderManifest>> = {
${manifestLines.join('\n')}
};

export const MODE_FOLDER_PLUGINS: readonly ModePlugin[] = [
${pluginLines.join('\n')}
];
`;

  const changed = writeIfChanged(path.join(modesDir, 'registry.generated.ts'), content);
  return { modeCount: bundles.length, changed };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  try {
    const res = syncModes();
    console.log(`[sync-modes] ${res.modeCount} mode bundle(s)${res.changed ? ' (updated)' : ''}`);
  } catch (err) {
    console.error(`[sync-modes] ERROR: ${err.message}`);
    process.exit(1);
  }
}
