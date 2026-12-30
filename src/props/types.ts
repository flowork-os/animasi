import type { ObjectPlugin } from '../objects/types.ts';

export const PROP_GROUPS = ['edu', 'nature', 'buildings', 'surfaces', 'interactive', 'facilities'] as const;
export type PropGroup = (typeof PROP_GROUPS)[number];

export const PROP_INTERACTIONS = ['decor', 'static', 'surface', 'destructible', 'dynamic'] as const;
export type PropInteraction = (typeof PROP_INTERACTIONS)[number];

export interface PropManifest {
  schemaVersion: 1;
  id: string;
  name: string;
  group: PropGroup;
  interaction: PropInteraction;
  defaultColor: string;
  defaultScale: number;
  halfExtents: { x: number; y: number; z: number };
  mass: number;
  maxSpeed: number;
  variantCount: number;
  tags: string[];
  description: string;
}

export interface PropVariantManifest {
  schemaVersion: 1;
  id: string;
  parentId: string;
  labelId: string;
  labelEn: string;
  color: string;
  audioId: string | null;
  audioEn: string | null;
  audioPhonics: string | null;
}

export interface PropValidationResult<T = PropManifest> {
  ok: boolean;
  errors: string[];
  value?: T;
}

const ALLOWED_PROP_KEYS = new Set([
  'schemaVersion', 'id', 'name', 'group', 'interaction', 'defaultColor',
  'defaultScale', 'halfExtents', 'mass', 'maxSpeed', 'variantCount', 'tags', 'description',
]);
const ALLOWED_VARIANT_KEYS = new Set([
  'schemaVersion', 'id', 'parentId', 'labelId', 'labelEn', 'color', 'audioId', 'audioEn', 'audioPhonics',
]);
const ID_RE = /^[a-z][a-z0-9_]*$/;
const VARIANT_ID_RE = /^[A-Za-z0-9_]+$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function isPosFinite(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

export function validatePropManifest(
  raw: unknown,
  opts?: { expectedFolderId?: string; expectedGroup?: PropGroup },
): PropValidationResult<PropManifest> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['manifest must be a plain JSON object'] };
  }
  const obj = raw as Record<string, unknown>;
  for (const k of Object.keys(obj)) {
    if (!ALLOWED_PROP_KEYS.has(k)) errors.push(`unknown manifest key: "${k}"`);
  }
  if (obj.schemaVersion !== 1) errors.push('schemaVersion must equal 1');
  if (typeof obj.id !== 'string' || !ID_RE.test(obj.id)) {
    errors.push(`invalid id "${String(obj.id)}"`);
  } else if (opts?.expectedFolderId && obj.id !== opts.expectedFolderId) {
    errors.push(`manifest id "${obj.id}" does not match folder "${opts.expectedFolderId}"`);
  }
  if (typeof obj.name !== 'string' || !obj.name.trim()) errors.push('name must be non-empty string');
  if (typeof obj.group !== 'string' || !(PROP_GROUPS as readonly string[]).includes(obj.group)) {
    errors.push(`invalid group "${String(obj.group)}"`);
  } else if (opts?.expectedGroup && obj.group !== opts.expectedGroup) {
    errors.push(`manifest group "${obj.group}" does not match bucket "${opts.expectedGroup}"`);
  }
  if (typeof obj.interaction !== 'string' || !(PROP_INTERACTIONS as readonly string[]).includes(obj.interaction)) {
    errors.push(`invalid interaction "${String(obj.interaction)}"`);
  }
  if (typeof obj.defaultColor !== 'string' || !HEX_RE.test(obj.defaultColor)) {
    errors.push(`invalid defaultColor "${String(obj.defaultColor)}"`);
  }
  if (!isPosFinite(obj.defaultScale)) errors.push('defaultScale must be > 0');
  if (!obj.halfExtents || typeof obj.halfExtents !== 'object' || Array.isArray(obj.halfExtents)) {
    errors.push('halfExtents must be object with positive x, y, z');
  } else {
    const e = obj.halfExtents as Record<string, unknown>;
    for (const ax of ['x', 'y', 'z'] as const) {
      if (!isPosFinite(e[ax])) errors.push(`halfExtents.${ax} must be > 0`);
    }
  }
  if (typeof obj.mass !== 'number' || !Number.isFinite(obj.mass) || obj.mass < 0) errors.push('mass must be >= 0');
  if (typeof obj.maxSpeed !== 'number' || !Number.isFinite(obj.maxSpeed) || obj.maxSpeed < 0) errors.push('maxSpeed must be >= 0');
  if (typeof obj.variantCount !== 'number' || !Number.isInteger(obj.variantCount) || obj.variantCount < 0) {
    errors.push('variantCount must be a non-negative integer');
  }
  if (!Array.isArray(obj.tags) || obj.tags.some((t) => typeof t !== 'string' || !t.trim())) {
    errors.push('tags must be array of non-empty strings');
  }
  if (typeof obj.description !== 'string' || !obj.description.trim()) errors.push('description must be non-empty string');

  return errors.length > 0 ? { ok: false, errors } : { ok: true, errors: [], value: obj as unknown as PropManifest };
}

export function validatePropVariantManifest(
  raw: unknown,
  opts?: { expectedParentId?: string; expectedVariantId?: string },
): PropValidationResult<PropVariantManifest> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['variant manifest must be a plain JSON object'] };
  }
  const obj = raw as Record<string, unknown>;
  for (const k of Object.keys(obj)) {
    if (!ALLOWED_VARIANT_KEYS.has(k)) errors.push(`unknown variant key: "${k}"`);
  }
  if (obj.schemaVersion !== 1) errors.push('schemaVersion must equal 1');
  if (typeof obj.id !== 'string' || !VARIANT_ID_RE.test(obj.id)) {
    errors.push(`invalid variant id "${String(obj.id)}"`);
  } else if (opts?.expectedVariantId && obj.id !== opts.expectedVariantId) {
    errors.push(`variant id "${obj.id}" does not match filename "${opts.expectedVariantId}"`);
  }
  if (typeof obj.parentId !== 'string' || !ID_RE.test(obj.parentId)) {
    errors.push(`invalid parentId "${String(obj.parentId)}"`);
  } else if (opts?.expectedParentId && obj.parentId !== opts.expectedParentId) {
    errors.push(`variant parentId "${obj.parentId}" does not match parent "${opts.expectedParentId}"`);
  }
  if (typeof obj.labelId !== 'string' || !obj.labelId.trim()) errors.push('labelId must be non-empty string');
  if (typeof obj.labelEn !== 'string' || !obj.labelEn.trim()) errors.push('labelEn must be non-empty string');
  if (typeof obj.color !== 'string' || !HEX_RE.test(obj.color)) errors.push(`invalid color "${String(obj.color)}"`);
  for (const k of ['audioId', 'audioEn', 'audioPhonics'] as const) {
    const val = obj[k];
    if (val === null) continue;
    if (typeof val !== 'string' || !val.startsWith('edu/') || val.includes('..') || val.includes('\\')) {
      errors.push(`${k} must be null or a safe "edu/..." SFX folder key`);
    }
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, errors: [], value: obj as unknown as PropVariantManifest };
}

export interface PropBundleEntry {
  manifest: PropManifest;
  model: ObjectPlugin;
  variants: readonly PropVariantManifest[];
}
