import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIO_SLOTS, BUCKET_TO_CATEGORY, validateManifestStrict } from './sync-entities/validator.mjs';
import { buildEntityRegistryTs, mirrorDirectoryFiles, writeIfChanged } from './sync-entities/writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export function syncEntities(customRootDir = rootDir) {
  const entitiesDir = path.join(customRootDir, 'src/entities');
  const publicEntitiesDir = path.join(customRootDir, 'public/entities');
  const errors = [];
  const bundles = [];
  const seenIds = new Set();

  if (fs.existsSync(entitiesDir)) {
    for (const bucket of Object.keys(BUCKET_TO_CATEGORY).sort()) {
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
          for (const e of manifestErrors) errors.push(`[${bucket}/${entityId}] ${e}`);
          continue;
        }
        if (seenIds.has(raw.id)) {
          errors.push(`[${bucket}/${entityId}] duplicate entity id "${raw.id}"`);
          continue;
        }
        seenIds.add(raw.id);
        bundles.push({ bucket, entityId: raw.id, entityDir, manifest: raw });
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Entity Bundle validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  bundles.sort((a, b) => a.entityId.localeCompare(b.entityId));

  const realFiles = [];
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
      slotUrls[slot] = `/entities/${b.entityId}/${subFile.split('/').map(encodeURIComponent).join('/')}`;
      if (!mirroredForEntity.has(dest)) {
        mirroredForEntity.add(dest);
        realFiles.push({ src, dest });
      }
    }
    audioUrlMap[b.entityId] = slotUrls;
    indexJsonEntries[b.entityId] = { bucket: b.bucket, category: b.manifest.category, audio: slotUrls };
  }

  const copied = mirrorDirectoryFiles(realFiles, publicEntitiesDir);
  const indexJsonPath = path.join(publicEntitiesDir, 'index.json');
  const indexJsonContent = JSON.stringify({ version: 1, totalEntities: bundles.length, entities: indexJsonEntries }, null, 2) + '\n';
  const idxChanged = writeIfChanged(indexJsonPath, indexJsonContent);
  const regChanged = writeIfChanged(path.join(entitiesDir, 'registry.generated.ts'), buildEntityRegistryTs(bundles, audioUrlMap));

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
