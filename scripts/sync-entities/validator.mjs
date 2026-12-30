import fs from 'node:fs';
import path from 'node:path';

export const BUCKET_TO_CATEGORY = {
  vehicles: 'vehicle',
  trailers: 'trailer',
  aircraft: 'aircraft',
  animals: 'animal',
  characters: 'character',
};

export const AUDIO_SLOTS = ['engine', 'siren', 'voice', 'clue', 'horn', 'step'];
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

export function validateManifestStrict(raw, expectedId, expectedCategory, entityDir) {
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

  const modelPath = path.join(entityDir, 'model.ts');
  if (!fs.existsSync(modelPath) || !fs.statSync(modelPath).isFile()) {
    errors.push('missing required model.ts');
  }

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
