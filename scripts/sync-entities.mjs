import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const BUCKET_TO_CATEGORY = {
  vehicles: 'vehicle',
  trailers: 'trailer',
  aircraft: 'aircraft',
  animals: 'animal',
  characters: 'character',
};

const AUDIO_SLOTS = ['engine', 'siren', 'voice', 'clue', 'horn', 'step'];
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.webm']);
const ALLOWED_MANIFEST_KEYS = new Set([
  'schemaVersion',
  'id',
  'name',
  'category',
  'interaction',
  'defaultColor',
  'defaultScale',
  'halfExtents',
  'mass',
  'maxSpeed',
  'soundClass',
  'defaultWeapon',
  'audio',
  'tags',
  'description',
]);
const ALLOWED_INTERACTIONS = new Set(['vehicle', 'trailer', 'aircraft', 'animal', 'character']);
const ALLOWED_EXTENT_KEYS = new Set(['x', 'y', 'z']);
const SOUND_CLASSES = new Set(['truck', 'sedan', 'tractor', 'plane', 'heli', 'aircraft', 'foot', 'tank']);
const ENTITY_ID_RE = /^[a-z][a-z0-9_]*$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath)) {
    const prev = fs.readFileSync(filePath, 'utf8');
    if (prev === content) return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function isPositiveFinite(n) {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isSafeRelSfx(raw) {
  if (typeof raw !== 'string') return false;
  if (!raw.startsWith('sfx/')) return false;
  if (raw.includes('..') || raw.includes('\\') || raw.startsWith('/')) return false;
  const sub = raw.slice('sfx/'.length);
  if (!sub || sub.startsWith('/') || sub.endsWith('/')) return false;
  return AUDIO_EXTS.has(path.extname(sub).toLowerCase());
}

function validateManifestStrict(raw, expectedId, expectedCategory, entityDir) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return ['manifest.json must be a plain JSON object'];
  }
  for (const k of Object.keys(raw)) {
    if (!ALLOWED_MANIFEST_KEYS.has(k)) errors.push(`unknown key "${k}"`);
  }
  if (raw.schemaVersion !== 1) errors.push('schemaVersion must equal 1');
  if (typeof raw.id !== 'string' || !ENTITY_ID_RE.test(raw.id)) {
    errors.push(`invalid id "${String(raw.id)}"`);
  } else if (raw.id !== expectedId) {
    errors.push(`manifest id "${raw.id}" != folder "${expectedId}"`);
  }
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) errors.push('name must be non-empty string');
  if (raw.category !== expectedCategory) {
    errors.push(`category "${String(raw.category)}" != bucket category "${expectedCategory}"`);
  }
  if (typeof raw.interaction !== 'string' || !ALLOWED_INTERACTIONS.has(raw.interaction)) {
    errors.push(`invalid interaction "${String(raw.interaction)}"`);
  }
  if (typeof raw.defaultColor !== 'string' || !HEX_COLOR_RE.test(raw.defaultColor)) {
    errors.push(`invalid defaultColor "${String(raw.defaultColor)}"`);
  }
  if (!isPositiveFinite(raw.defaultScale)) errors.push('defaultScale must be > 0');
  if (!raw.halfExtents || typeof raw.halfExtents !== 'object' || Array.isArray(raw.halfExtents)) {
    errors.push('halfExtents must be an object');
  } else {
    for (const k of Object.keys(raw.halfExtents)) {
      if (!ALLOWED_EXTENT_KEYS.has(k)) errors.push(`unknown halfExtents key "${k}"`);
    }
    for (const ax of ['x', 'y', 'z']) {
      if (!isPositiveFinite(raw.halfExtents[ax])) errors.push(`halfExtents.${ax} must be > 0`);
    }
  }
  if (!isPositiveFinite(raw.mass)) errors.push('mass must be > 0');
  if (typeof raw.maxSpeed !== 'number' || !Number.isFinite(raw.maxSpeed) || raw.maxSpeed < 0) {
    errors.push('maxSpeed must be >= 0');
  }
  if (raw.soundClass !== undefined && !SOUND_CLASSES.has(raw.soundClass)) {
    errors.push(`invalid soundClass "${String(raw.soundClass)}"`);
  }
  if (raw.defaultWeapon !== null && (typeof raw.defaultWeapon !== 'string' || !ENTITY_ID_RE.test(raw.defaultWeapon))) {
    errors.push(`invalid defaultWeapon "${String(raw.defaultWeapon)}"`);
  }
  if (!Array.isArray(raw.tags) || raw.tags.some((t) => typeof t !== 'string' || t.trim().length === 0)) {
    errors.push('tags must be array of non-empty strings');
  }
  if (typeof raw.description !== 'string' || raw.description.trim().length === 0) {
    errors.push('description must be non-empty string');
  }

  const referencedRelAudio = new Set();
  if (!raw.audio || typeof raw.audio !== 'object' || Array.isArray(raw.audio)) {
    errors.push('audio must be an object with all 6 slots');
  } else {
    for (const k of Object.keys(raw.audio)) {
      if (!AUDIO_SLOTS.includes(k)) errors.push(`unknown audio slot "${k}"`);
    }
    for (const slot of AUDIO_SLOTS) {
      if (!(slot in raw.audio)) {
        errors.push(`missing audio slot "${slot}"`);
        continue;
      }
      const val = raw.audio[slot];
      if (val === null) continue;
      if (!isSafeRelSfx(val)) {
        errors.push(`audio.${slot} invalid relative path "${String(val)}"`);
        continue;
      }
      const absFile = path.join(entityDir, val);
      if (!fs.existsSync(absFile)) {
        errors.push(`audio.${slot} missing file: ${val}`);
        continue;
      }
      const stat = fs.statSync(absFile);
      if (!stat.isFile() || stat.size <= 0) {
        errors.push(`audio.${slot} is empty or not a file: ${val}`);
        continue;
      }
      referencedRelAudio.add(val.replace(/\\/g, '/'));
    }
  }

  // Ensure model.ts exists in the bundle
  const modelPath = path.join(entityDir, 'model.ts');
  if (!fs.existsSync(modelPath) || !fs.statSync(modelPath).isFile()) {
    errors.push('missing required model.ts');
  }

  // Reject orphan audio files sitting in sfx/ not referenced by manifest.json
  const sfxDir = path.join(entityDir, 'sfx');
  if (fs.existsSync(sfxDir) && fs.statSync(sfxDir).isDirectory()) {
    const walkSfx = (dir, relBase) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.name.startsWith('.')) continue;
        const full = path.join(dir, ent.name);
        const rel = relBase ? `${relBase}/${ent.name}` : `sfx/${ent.name}`;
        if (ent.isDirectory()) {
          walkSfx(full, rel);
        } else if (ent.isFile() && AUDIO_EXTS.has(path.extname(ent.name).toLowerCase())) {
          if (!referencedRelAudio.has(rel)) {
            errors.push(`orphan audio file not referenced in manifest.json: ${rel}`);
          }
        }
      }
    };
    walkSfx(sfxDir, '');
  }

  return errors;
}

function mirrorDirectoryFiles(expectedFiles, publicEntitiesRoot) {
  fs.mkdirSync(publicEntitiesRoot, { recursive: true });
  let copied = 0;

  // Copy/update only changed files
  for (const { src, dest } of expectedFiles) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const srcBuf = fs.readFileSync(src);
    if (fs.existsSync(dest)) {
      const dstBuf = fs.readFileSync(dest);
      if (srcBuf.equals(dstBuf)) continue;
    }
    fs.writeFileSync(dest, srcBuf);
    copied += 1;
  }

  // Remove stale files and empty folders under public/entities/
  const expectedDestSet = new Set(expectedFiles.map((f) => path.resolve(f.dest)));
  const prune = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        prune(full);
        if (fs.readdirSync(full).length === 0) {
          fs.rmdirSync(full);
        }
      } else if (ent.isFile()) {
        if (!expectedDestSet.has(path.resolve(full))) {
          fs.unlinkSync(full);
        }
      }
    }
  };
  prune(publicEntitiesRoot);
  return copied;
}

export function syncEntities(customRootDir = rootDir) {
  const entitiesDir = path.join(customRootDir, 'src/entities');
  const publicEntitiesDir = path.join(customRootDir, 'public/entities');
  const errors = [];
  const bundles = [];
  const seenIds = new Set();

  if (fs.existsSync(entitiesDir)) {
    const bucketNames = Object.keys(BUCKET_TO_CATEGORY).sort();
    for (const bucket of bucketNames) {
      const bucketDir = path.join(entitiesDir, bucket);
      if (!fs.existsSync(bucketDir) || !fs.statSync(bucketDir).isDirectory()) continue;
      const expectedCategory = BUCKET_TO_CATEGORY[bucket];
      const entries = fs
        .readdirSync(bucketDir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
        .sort((a, b) => a.name.localeCompare(b.name));

      for (const ent of entries) {
        const entityId = ent.name;
        const entityDir = path.join(bucketDir, entityId);
        const manifestPath = path.join(entityDir, 'manifest.json');
        if (!fs.existsSync(manifestPath)) {
          errors.push(`[${bucket}/${entityId}] missing manifest.json`);
          continue;
        }
        let raw;
        try {
          raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        } catch (err) {
          errors.push(`[${bucket}/${entityId}] invalid JSON: ${err.message}`);
          continue;
        }
        const manifestErrors = validateManifestStrict(raw, entityId, expectedCategory, entityDir);
        if (manifestErrors.length > 0) {
          for (const e of manifestErrors) {
            errors.push(`[${bucket}/${entityId}] ${e}`);
          }
          continue;
        }
        if (seenIds.has(raw.id)) {
          errors.push(`[${bucket}/${entityId}] duplicate entity id "${raw.id}"`);
          continue;
        }
        seenIds.add(raw.id);
        bundles.push({
          bucket,
          entityId: raw.id,
          entityDir,
          manifest: raw,
        });
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Entity Bundle validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  bundles.sort((a, b) => a.entityId.localeCompare(b.entityId));

  // Prepare mirror list (src/entities/<bucket>/<id>/sfx/<file> -> public/entities/<id>/<file>)
  const mirrorFiles = [];
  const audioUrlMap = {};
  const indexJsonEntries = {};

  for (const b of bundles) {
    const slotUrls = {};
    const mirroredForEntity = new Set();
    for (const slot of AUDIO_SLOTS) {
      const rel = b.manifest.audio[slot];
      if (!rel) {
        slotUrls[slot] = null;
        continue;
      }
      const subFile = rel.slice('sfx/'.length);
      const src = path.join(b.entityDir, rel);
      const dest = path.join(publicEntitiesDir, b.entityId, subFile);
      const url = `/entities/${b.entityId}/${subFile.split('/').map(encodeURIComponent).join('/')}`;
      slotUrls[slot] = url;
      if (!mirroredForEntity.has(dest)) {
        mirroredForEntity.add(dest);
        mirrorFiles.push({ src, dest });
      }
    }
    audioUrlMap[b.entityId] = slotUrls;
    indexJsonEntries[b.entityId] = {
      bucket: b.bucket,
      category: b.manifest.category,
      audio: slotUrls,
    };
  }

  const indexJsonPath = path.join(publicEntitiesDir, 'index.json');
  mirrorFiles.push({
    // Handled separately right after pruning so index.json isn't deleted
    __isIndex: true,
    dest: indexJsonPath,
  });
  const realFiles = mirrorFiles.filter((f) => !f.__isIndex);
  const copied = mirrorDirectoryFiles(realFiles, publicEntitiesDir);

  const indexJsonContent =
    JSON.stringify(
      {
        version: 1,
        totalEntities: bundles.length,
        entities: indexJsonEntries,
      },
      null,
      2,
    ) + '\n';
  const idxChanged = writeIfChanged(indexJsonPath, indexJsonContent);

  // Generate src/entities/registry.generated.ts
  const imports = bundles.map((b, i) => `import model_${i}_${b.entityId} from './${b.bucket}/${b.entityId}/model.ts';`);
  const manifestLines = bundles.map((b) => `  ${JSON.stringify(b.entityId)}: ${JSON.stringify(b.manifest, null, 2).replace(/\n/g, '\n  ')},`);
  const audioLines = bundles.map((b) => `  ${JSON.stringify(b.entityId)}: ${JSON.stringify(audioUrlMap[b.entityId])},`);
  const modelLines = bundles.map((b, i) => `  ${JSON.stringify(b.entityId)}: model_${i}_${b.entityId},`);
  const idList = bundles.map((b) => JSON.stringify(b.entityId)).join(', ');

  const registryContent = `// AUTO-GENERATED by scripts/sync-entities.mjs — DO NOT EDIT MANUALLY.
// Source of truth: src/entities/<bucket>/<id>/{manifest.json,model.ts,sfx/*}
import type { ObjectPlugin } from '../objects/types.ts';
import type { EntityAudioMap, EntityManifest } from './types.ts';
${imports.join('\n')}

export const ENTITY_IDS: readonly string[] = [${idList}];

export const ENTITY_MANIFESTS: Readonly<Record<string, EntityManifest>> = {
${manifestLines.join('\n')}
};

export const ENTITY_AUDIO_URLS: Readonly<Record<string, EntityAudioMap>> = {
${audioLines.join('\n')}
};

export const ENTITY_MODELS: Readonly<Record<string, ObjectPlugin>> = {
${modelLines.join('\n')}
};
`;

  const regChanged = writeIfChanged(path.join(entitiesDir, 'registry.generated.ts'), registryContent);

  return {
    entityCount: bundles.length,
    audioFileCount: realFiles.length,
    copiedAudioFiles: copied,
    changed: regChanged || idxChanged || copied > 0,
  };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  try {
    const res = syncEntities();
    console.log(
      `[sync-entities] ${res.entityCount} entity bundle(s), ${res.audioFileCount} mirrored audio file(s)${res.copiedAudioFiles ? ` (${res.copiedAudioFiles} copied)` : ''}${res.changed ? ' (updated)' : ''}`,
    );
  } catch (err) {
    console.error(`[sync-entities] ERROR: ${err.message}`);
    process.exit(1);
  }
}
