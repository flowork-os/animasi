import type { EngineSoundClass } from '../sim/types.ts';
import type { ObjectPlugin } from '../objects/types.ts';

export const ENTITY_CATEGORIES = ['vehicle', 'trailer', 'aircraft', 'animal', 'character'] as const;
export type EntityCategory = (typeof ENTITY_CATEGORIES)[number];

export const ENTITY_INTERACTIONS = ['vehicle', 'trailer', 'aircraft', 'animal', 'character'] as const;
export type EntityInteraction = (typeof ENTITY_INTERACTIONS)[number];

export const ENTITY_AUDIO_SLOTS = ['engine', 'siren', 'voice', 'clue', 'horn', 'step'] as const;
export type EntityAudioSlot = (typeof ENTITY_AUDIO_SLOTS)[number];

export const ENTITY_BUCKET_TO_CATEGORY: Readonly<Record<string, EntityCategory>> = {
  vehicles: 'vehicle',
  trailers: 'trailer',
  aircraft: 'aircraft',
  animals: 'animal',
  characters: 'character',
};

export const CATEGORY_TO_ENTITY_BUCKET: Readonly<Record<EntityCategory, string>> = {
  vehicle: 'vehicles',
  trailer: 'trailers',
  aircraft: 'aircraft',
  animal: 'animals',
  character: 'characters',
};

export type EntityAudioMap = Record<EntityAudioSlot, string | null>;

export interface EntityHalfExtents {
  x: number;
  y: number;
  z: number;
}

/**
 * Single source of truth for a self-contained moving entity bundle:
 * `src/entities/<bucket>/<id>/manifest.json`
 */
export interface EntityManifest {
  schemaVersion: 1;
  id: string;
  name: string;
  category: EntityCategory;
  interaction: EntityInteraction;
  defaultColor: string;
  defaultScale: number;
  halfExtents: EntityHalfExtents;
  mass: number;
  maxSpeed: number;
  soundClass?: EngineSoundClass;
  defaultWeapon: string | null;
  audio: EntityAudioMap;
  tags: string[];
  description: string;
}

export interface EntityBundleRecord {
  manifest: EntityManifest;
  audioUrls: EntityAudioMap;
  model: ObjectPlugin;
}

export interface ValidationResult<T = EntityManifest> {
  ok: boolean;
  errors: string[];
  value?: T;
}

const ALLOWED_MANIFEST_KEYS = new Set<string>([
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

const ALLOWED_AUDIO_KEYS = new Set<string>(ENTITY_AUDIO_SLOTS);
const ALLOWED_EXTENT_KEYS = new Set<string>(['x', 'y', 'z']);
const ENTITY_ID_RE = /^[a-z][a-z0-9_]*$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i;
const SOUND_CLASSES = new Set<string>(['truck', 'sedan', 'tractor', 'plane', 'heli', 'aircraft', 'foot', 'tank']);

function isFinitePositive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isRelativeSfxPath(raw: string): boolean {
  if (!raw.startsWith('sfx/')) return false;
  if (raw.includes('..') || raw.includes('\\') || raw.startsWith('/')) return false;
  const sub = raw.slice('sfx/'.length);
  if (!sub || sub.startsWith('/') || sub.endsWith('/')) return false;
  return AUDIO_EXT_RE.test(sub);
}

/**
 * Validates a raw JSON object against the strict closed EntityManifest v1 schema.
 * Rejects unknown keys, traversal paths, invalid types, and folder/id mismatches.
 */
export function validateEntityManifest(
  raw: unknown,
  opts?: { expectedFolderId?: string; expectedCategory?: EntityCategory },
): ValidationResult<EntityManifest> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['manifest must be a plain JSON object'] };
  }
  const obj = raw as Record<string, unknown>;

  for (const key of Object.keys(obj)) {
    if (!ALLOWED_MANIFEST_KEYS.has(key)) {
      errors.push(`unknown manifest key: "${key}"`);
    }
  }

  if (obj.schemaVersion !== 1) {
    errors.push('schemaVersion must equal 1');
  }

  const id = obj.id;
  if (typeof id !== 'string' || !ENTITY_ID_RE.test(id)) {
    errors.push(`invalid id "${String(id)}" (expected lowercase snake_case)`);
  } else if (opts?.expectedFolderId && id !== opts.expectedFolderId) {
    errors.push(`manifest id "${id}" does not match folder name "${opts.expectedFolderId}"`);
  }

  if (typeof obj.name !== 'string' || obj.name.trim().length === 0) {
    errors.push('name must be a non-empty string');
  }

  if (typeof obj.category !== 'string' || !(ENTITY_CATEGORIES as readonly string[]).includes(obj.category)) {
    errors.push(`invalid category "${String(obj.category)}"`);
  } else if (opts?.expectedCategory && obj.category !== opts.expectedCategory) {
    errors.push(`manifest category "${obj.category}" does not match bucket category "${opts.expectedCategory}"`);
  }

  if (typeof obj.interaction !== 'string' || !(ENTITY_INTERACTIONS as readonly string[]).includes(obj.interaction)) {
    errors.push(`invalid interaction "${String(obj.interaction)}"`);
  }

  if (typeof obj.defaultColor !== 'string' || !HEX_COLOR_RE.test(obj.defaultColor)) {
    errors.push(`invalid defaultColor "${String(obj.defaultColor)}" (expected #RRGGBB)`);
  }

  if (!isFinitePositive(obj.defaultScale)) {
    errors.push('defaultScale must be a positive finite number');
  }

  if (!obj.halfExtents || typeof obj.halfExtents !== 'object' || Array.isArray(obj.halfExtents)) {
    errors.push('halfExtents must be an object with positive x, y, z');
  } else {
    const ext = obj.halfExtents as Record<string, unknown>;
    for (const k of Object.keys(ext)) {
      if (!ALLOWED_EXTENT_KEYS.has(k)) {
        errors.push(`unknown halfExtents key: "${k}"`);
      }
    }
    for (const axis of ['x', 'y', 'z'] as const) {
      if (!isFinitePositive(ext[axis])) {
        errors.push(`halfExtents.${axis} must be a positive finite number`);
      }
    }
  }

  if (!isFinitePositive(obj.mass)) {
    errors.push('mass must be a positive finite number');
  }

  if (typeof obj.maxSpeed !== 'number' || !Number.isFinite(obj.maxSpeed) || obj.maxSpeed < 0) {
    errors.push('maxSpeed must be a non-negative finite number');
  }

  if (obj.soundClass !== undefined && (typeof obj.soundClass !== 'string' || !SOUND_CLASSES.has(obj.soundClass))) {
    errors.push(`invalid soundClass "${String(obj.soundClass)}"`);
  }

  if (obj.defaultWeapon !== null && (typeof obj.defaultWeapon !== 'string' || !ENTITY_ID_RE.test(obj.defaultWeapon))) {
    errors.push(`invalid defaultWeapon "${String(obj.defaultWeapon)}" (expected null or snake_case id)`);
  }

  if (!obj.audio || typeof obj.audio !== 'object' || Array.isArray(obj.audio)) {
    errors.push('audio must be an object containing all 6 audio slots');
  } else {
    const audio = obj.audio as Record<string, unknown>;
    for (const k of Object.keys(audio)) {
      if (!ALLOWED_AUDIO_KEYS.has(k)) {
        errors.push(`unknown audio slot: "${k}"`);
      }
    }
    for (const slot of ENTITY_AUDIO_SLOTS) {
      if (!(slot in audio)) {
        errors.push(`missing required audio slot: "${slot}"`);
        continue;
      }
      const val = audio[slot];
      if (val === null) continue;
      if (typeof val !== 'string' || !isRelativeSfxPath(val)) {
        errors.push(`audio.${slot} must be null or a safe relative "sfx/<file>.(mp3|wav|ogg|...)" path`);
      }
    }
  }

  if (!Array.isArray(obj.tags) || obj.tags.some((t) => typeof t !== 'string' || t.trim().length === 0)) {
    errors.push('tags must be an array of non-empty strings');
  }

  if (typeof obj.description !== 'string' || obj.description.trim().length === 0) {
    errors.push('description must be a non-empty string');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, errors: [], value: obj as unknown as EntityManifest };
}

/**
 * Validates a collection of entity manifests to guarantee global ID uniqueness.
 */
export function validateEntityCollection(manifests: readonly EntityManifest[]): ValidationResult<readonly EntityManifest[]> {
  const errors: string[] = [];
  const seen = new Map<string, number>();
  for (let i = 0; i < manifests.length; i++) {
    const m = manifests[i];
    if (seen.has(m.id)) {
      errors.push(`duplicate entity id "${m.id}" found at indices ${seen.get(m.id)} and ${i}`);
    } else {
      seen.set(m.id, i);
    }
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, errors: [], value: manifests };
}

/**
 * Strictly returns the relative audio path declared in this entity's manifest for `slot`.
 * Never falls back to another slot or another entity.
 */
export function resolveStrictAudioPath(manifest: EntityManifest, slot: EntityAudioSlot): string | null {
  const val = manifest.audio[slot];
  return typeof val === 'string' && val.length > 0 ? val : null;
}
