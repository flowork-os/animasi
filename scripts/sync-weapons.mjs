import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIO_SLOTS, validateWeaponStrict } from './sync-weapons/validator.mjs';
import {
  buildWeaponIndexJson,
  buildWeaponRegistryTs,
  mirrorFiles,
  writeIfChanged,
} from './sync-weapons/writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export function syncWeapons(customRootDir = rootDir) {
  const weaponsDir = path.join(customRootDir, 'src/weapons');
  const publicWeaponsDir = path.join(customRootDir, 'public/weapons');
  const errors = [];
  const bundles = [];
  const seenIds = new Set();

  if (fs.existsSync(weaponsDir)) {
    const entries = fs
      .readdirSync(weaponsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const ent of entries) {
      const id = ent.name;
      const weaponDir = path.join(weaponsDir, id);
      const manifestPath = path.join(weaponDir, 'manifest.json');
      if (!fs.existsSync(manifestPath)) {
        errors.push(`[${id}] missing manifest.json`);
        continue;
      }
      let raw;
      try {
        raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      } catch (err) {
        errors.push(`[${id}] invalid JSON: ${err.message}`);
        continue;
      }
      const wErrors = validateWeaponStrict(raw, id, weaponDir);
      if (wErrors.length > 0) {
        for (const e of wErrors) errors.push(`[${id}] ${e}`);
        continue;
      }
      if (seenIds.has(raw.id)) {
        errors.push(`[${id}] duplicate weapon id "${raw.id}"`);
        continue;
      }
      seenIds.add(raw.id);
      bundles.push({ id: raw.id, weaponDir, manifest: raw });
    }
  }

  if (errors.length > 0) {
    throw new Error(`Weapon Bundle validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  bundles.sort((a, b) => a.id.localeCompare(b.id));

  const mirrorList = [];
  const audioUrlMap = {};
  for (const b of bundles) {
    const urls = { fire: null, explosion: null, impact: null, volume: b.manifest.audio.volume };
    const seenDest = new Set();
    for (const slot of AUDIO_SLOTS) {
      const rel = b.manifest.audio[slot];
      if (!rel) continue;
      const subFile = rel.slice('sfx/'.length);
      const src = path.join(b.weaponDir, rel);
      const dest = path.join(publicWeaponsDir, b.id, subFile);
      urls[slot] = `/weapons/${b.id}/${subFile.split('/').map(encodeURIComponent).join('/')}`;
      if (!seenDest.has(dest)) {
        seenDest.add(dest);
        mirrorList.push({ src, dest });
      }
    }
    audioUrlMap[b.id] = urls;
  }

  const copied = mirrorFiles(mirrorList, publicWeaponsDir);
  const idxChanged = writeIfChanged(
    path.join(publicWeaponsDir, 'index.json'),
    buildWeaponIndexJson(bundles, audioUrlMap),
  );
  const regChanged = writeIfChanged(
    path.join(weaponsDir, 'registry.generated.ts'),
    buildWeaponRegistryTs(bundles, audioUrlMap),
  );

  return {
    weaponCount: bundles.length,
    audioFileCount: mirrorList.length,
    copiedAudioFiles: copied,
    changed: regChanged || idxChanged || copied > 0,
  };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  try {
    const res = syncWeapons();
    console.log(
      `[sync-weapons] ${res.weaponCount} weapon bundle(s), ${res.audioFileCount} mirrored audio file(s)${res.copiedAudioFiles ? ` (${res.copiedAudioFiles} copied)` : ''}${res.changed ? ' (updated)' : ''}`,
    );
  } catch (err) {
    console.error(`[sync-weapons] ERROR: ${err.message}`);
    process.exit(1);
  }
}
