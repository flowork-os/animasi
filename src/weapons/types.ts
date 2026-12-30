import type { WeaponArchetype, WeaponSpec } from '../sim/weapons.ts';
import type { WeaponFireVisualKind } from '../sim/weaponVisuals.ts';

export const WEAPON_MODES = [
  'projectile',
  'dual_projectile',
  'homing',
  'radial_wave',
  'beam',
  'water_stream',
  'melee_slash',
] as const;
export type WeaponMode = (typeof WEAPON_MODES)[number];

export const WEAPON_EFFECT_KINDS = [
  'fire',
  'electric',
  'water',
  'heal',
  'kinetic',
  'sonic',
  'laser',
] as const;
export type WeaponEffectKind = (typeof WEAPON_EFFECT_KINDS)[number];

export const WEAPON_VISUAL_KINDS: readonly WeaponFireVisualKind[] = [
  'fireball',
  'inferno_rocket',
  'fire_shell',
  'fire_crate',
  'fire_harpoon',
  'fire_bolt',
  'fire_wave',
  'fire_beam',
  'fire_slash',
  'fire_stream',
] as const;

export const EXPLOSION_PRESETS = [
  'heavy_shell_plume',
  'magma_inferno',
  'missile_blast',
  'shockwave_ring',
  'electric_burst',
  'slash_flare',
  'laser_burn',
  'water_splash',
  'heal_aura',
  'small_spark',
] as const;
export type ExplosionPreset = (typeof EXPLOSION_PRESETS)[number];

export interface WeaponStats {
  cooldownSec: number;
  speed: number;
  gravity: number;
  damage: number;
  knockback: number;
  blastRadius: number;
  ttlSec: number;
}

export interface WeaponVisualConfig {
  visualKind: WeaponFireVisualKind;
  isFireball: boolean;
  coreColor: string;
  flameColor: string;
  emberColor: string;
  smokeColor: string;
  scale: number;
  tailLength: number;
  glowSize: number;
  muzzleFlameIntensity: number;
  muzzleFlameSpread: number;
  muzzleSparkCount: number;
  trailFlameChance: number;
  trailFlameIntensity: number;
  trailSmokeChance: number;
  trailEmberChance: number;
}

export interface WeaponExplosionConfig {
  preset: ExplosionPreset;
  heavyExplosion: boolean;
  impactFlameScale: number;
  impactSparkCount: number;
  waveColor: string;
  waveInnerColor: string;
  screenShake: number;
  scorchMark: boolean;
  durationSec: number;
}

export interface WeaponAudioConfig {
  fire: string | null;
  explosion: string | null;
  impact: string | null;
  volume: number;
}

export interface WeaponAudioUrls {
  fire: string | null;
  explosion: string | null;
  impact: string | null;
  volume: number;
}

/**
 * Single source of truth for a self-contained Weapon Bundle:
 * `src/weapons/<weaponId>/manifest.json`
 */
export interface WeaponManifest {
  schemaVersion: 1;
  id: WeaponArchetype;
  defaultOwner: string;
  vehicleName: string;
  name: string;
  shortDesc: string;
  hotkey: string;
  color: string;
  muzzleOffsetY: number;
  muzzleOffsetForward: number;
  mode: WeaponMode;
  effectKind: WeaponEffectKind;
  stats: WeaponStats;
  visual: WeaponVisualConfig;
  explosion: WeaponExplosionConfig;
  audio: WeaponAudioConfig;
}

export interface WeaponValidationResult<T = WeaponManifest> {
  ok: boolean;
  errors: string[];
  value?: T;
}

const ALLOWED_TOP_KEYS = new Set([
  'schemaVersion', 'id', 'defaultOwner', 'vehicleName', 'name', 'shortDesc',
  'hotkey', 'color', 'muzzleOffsetY', 'muzzleOffsetForward', 'mode', 'effectKind',
  'stats', 'visual', 'explosion', 'audio',
]);
const ALLOWED_STAT_KEYS = new Set(['cooldownSec', 'speed', 'gravity', 'damage', 'knockback', 'blastRadius', 'ttlSec']);
const ALLOWED_VISUAL_KEYS = new Set([
  'visualKind', 'isFireball', 'coreColor', 'flameColor', 'emberColor', 'smokeColor',
  'scale', 'tailLength', 'glowSize', 'muzzleFlameIntensity', 'muzzleFlameSpread',
  'muzzleSparkCount', 'trailFlameChance', 'trailFlameIntensity', 'trailSmokeChance', 'trailEmberChance',
]);
const ALLOWED_EXPLOSION_KEYS = new Set([
  'preset', 'heavyExplosion', 'impactFlameScale', 'impactSparkCount',
  'waveColor', 'waveInnerColor', 'screenShake', 'scorchMark', 'durationSec',
]);
const ALLOWED_AUDIO_KEYS = new Set(['fire', 'explosion', 'impact', 'volume']);

const ID_RE = /^[a-z][a-z0-9_]*$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i;

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isSafeRelSfx(raw: string): boolean {
  if (!raw.startsWith('sfx/')) return false;
  if (raw.includes('..') || raw.includes('\\') || raw.startsWith('/')) return false;
  const sub = raw.slice('sfx/'.length);
  return Boolean(sub) && !sub.startsWith('/') && !sub.endsWith('/') && AUDIO_EXT_RE.test(sub);
}

function checkClosedKeys(obj: Record<string, unknown>, allowed: Set<string>, label: string, errors: string[]): void {
  for (const k of Object.keys(obj)) {
    if (!allowed.has(k)) errors.push(`unknown ${label} key: "${k}"`);
  }
}

export function validateWeaponManifest(
  raw: unknown,
  opts?: { expectedFolderId?: string },
): WeaponValidationResult<WeaponManifest> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['manifest must be a plain JSON object'] };
  }
  const obj = raw as Record<string, unknown>;
  checkClosedKeys(obj, ALLOWED_TOP_KEYS, 'manifest', errors);

  if (obj.schemaVersion !== 1) errors.push('schemaVersion must equal 1');
  if (typeof obj.id !== 'string' || !ID_RE.test(obj.id)) {
    errors.push(`invalid id "${String(obj.id)}"`);
  } else if (opts?.expectedFolderId && obj.id !== opts.expectedFolderId) {
    errors.push(`manifest id "${obj.id}" does not match folder "${opts.expectedFolderId}"`);
  }
  if (typeof obj.defaultOwner !== 'string' || !ID_RE.test(obj.defaultOwner)) {
    errors.push(`invalid defaultOwner "${String(obj.defaultOwner)}"`);
  }
  if (typeof obj.vehicleName !== 'string' || !obj.vehicleName.trim()) errors.push('vehicleName must be non-empty string');
  if (typeof obj.name !== 'string' || !obj.name.trim()) errors.push('name must be non-empty string');
  if (typeof obj.shortDesc !== 'string' || !obj.shortDesc.trim()) errors.push('shortDesc must be non-empty string');
  if (typeof obj.hotkey !== 'string' || !obj.hotkey.trim()) errors.push('hotkey must be non-empty string');
  if (typeof obj.color !== 'string' || !HEX_RE.test(obj.color)) errors.push(`invalid color "${String(obj.color)}"`);
  if (!isFiniteNum(obj.muzzleOffsetY)) errors.push('muzzleOffsetY must be finite number');
  if (!isFiniteNum(obj.muzzleOffsetForward)) errors.push('muzzleOffsetForward must be finite number');
  if (typeof obj.mode !== 'string' || !(WEAPON_MODES as readonly string[]).includes(obj.mode)) {
    errors.push(`invalid mode "${String(obj.mode)}"`);
  }
  if (typeof obj.effectKind !== 'string' || !(WEAPON_EFFECT_KINDS as readonly string[]).includes(obj.effectKind)) {
    errors.push(`invalid effectKind "${String(obj.effectKind)}"`);
  }

  if (!obj.stats || typeof obj.stats !== 'object' || Array.isArray(obj.stats)) {
    errors.push('stats must be an object');
  } else {
    const s = obj.stats as Record<string, unknown>;
    checkClosedKeys(s, ALLOWED_STAT_KEYS, 'stats', errors);
    for (const k of ALLOWED_STAT_KEYS) {
      if (!isFiniteNum(s[k])) errors.push(`stats.${k} must be a finite number`);
    }
    if (isFiniteNum(s.cooldownSec) && s.cooldownSec <= 0) errors.push('stats.cooldownSec must be > 0');
    if (isFiniteNum(s.ttlSec) && s.ttlSec <= 0) errors.push('stats.ttlSec must be > 0');
    if (isFiniteNum(s.blastRadius) && s.blastRadius < 0) errors.push('stats.blastRadius must be >= 0');
  }

  if (!obj.visual || typeof obj.visual !== 'object' || Array.isArray(obj.visual)) {
    errors.push('visual must be an object');
  } else {
    const v = obj.visual as Record<string, unknown>;
    checkClosedKeys(v, ALLOWED_VISUAL_KEYS, 'visual', errors);
    if (typeof v.visualKind !== 'string' || !(WEAPON_VISUAL_KINDS as readonly string[]).includes(v.visualKind)) {
      errors.push(`invalid visual.visualKind "${String(v.visualKind)}"`);
    }
    if (typeof v.isFireball !== 'boolean') errors.push('visual.isFireball must be boolean');
    for (const ck of ['coreColor', 'flameColor', 'emberColor', 'smokeColor'] as const) {
      if (typeof v[ck] !== 'string' || !HEX_RE.test(v[ck] as string)) {
        errors.push(`invalid visual.${ck} "${String(v[ck])}"`);
      }
    }
    for (const nk of [
      'scale', 'tailLength', 'glowSize', 'muzzleFlameIntensity', 'muzzleFlameSpread',
      'muzzleSparkCount', 'trailFlameChance', 'trailFlameIntensity', 'trailSmokeChance', 'trailEmberChance',
    ] as const) {
      if (!isFiniteNum(v[nk]) || (v[nk] as number) < 0) {
        errors.push(`visual.${nk} must be a non-negative finite number`);
      }
    }
  }

  if (!obj.explosion || typeof obj.explosion !== 'object' || Array.isArray(obj.explosion)) {
    errors.push('explosion must be an object');
  } else {
    const e = obj.explosion as Record<string, unknown>;
    checkClosedKeys(e, ALLOWED_EXPLOSION_KEYS, 'explosion', errors);
    if (typeof e.preset !== 'string' || !(EXPLOSION_PRESETS as readonly string[]).includes(e.preset)) {
      errors.push(`invalid explosion.preset "${String(e.preset)}"`);
    }
    if (typeof e.heavyExplosion !== 'boolean') errors.push('explosion.heavyExplosion must be boolean');
    if (typeof e.scorchMark !== 'boolean') errors.push('explosion.scorchMark must be boolean');
    for (const ck of ['waveColor', 'waveInnerColor'] as const) {
      if (typeof e[ck] !== 'string' || !HEX_RE.test(e[ck] as string)) {
        errors.push(`invalid explosion.${ck} "${String(e[ck])}"`);
      }
    }
    for (const nk of ['impactFlameScale', 'impactSparkCount', 'screenShake', 'durationSec'] as const) {
      if (!isFiniteNum(e[nk]) || (e[nk] as number) < 0) {
        errors.push(`explosion.${nk} must be a non-negative finite number`);
      }
    }
    if (isFiniteNum(e.durationSec) && e.durationSec <= 0) errors.push('explosion.durationSec must be > 0');
  }

  if (!obj.audio || typeof obj.audio !== 'object' || Array.isArray(obj.audio)) {
    errors.push('audio must be an object');
  } else {
    const a = obj.audio as Record<string, unknown>;
    checkClosedKeys(a, ALLOWED_AUDIO_KEYS, 'audio', errors);
    for (const slot of ['fire', 'explosion', 'impact'] as const) {
      if (!(slot in a)) {
        errors.push(`missing required audio slot: "${slot}"`);
        continue;
      }
      const val = a[slot];
      if (val === null) continue;
      if (typeof val !== 'string' || !isSafeRelSfx(val)) {
        errors.push(`audio.${slot} must be null or a safe relative "sfx/<file>.(mp3|wav|ogg|...)" path`);
      }
    }
    if (!isFiniteNum(a.volume) || a.volume < 0 || a.volume > 1) {
      errors.push('audio.volume must be between 0 and 1');
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, errors: [], value: obj as unknown as WeaponManifest };
}

export function validateWeaponCollection(manifests: readonly WeaponManifest[]): WeaponValidationResult<readonly WeaponManifest[]> {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const m of manifests) {
    if (seen.has(m.id)) errors.push(`duplicate weapon id "${m.id}"`);
    seen.add(m.id);
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, errors: [], value: manifests };
}

export function weaponManifestToSpec(m: WeaponManifest): WeaponSpec {
  return {
    assetId: m.defaultOwner,
    vehicleName: m.vehicleName,
    weaponId: m.id,
    weaponName: m.name,
    shortDesc: m.shortDesc,
    hotkey: m.hotkey,
    cooldownSec: m.stats.cooldownSec,
    speed: m.stats.speed,
    gravity: m.stats.gravity,
    damage: m.stats.damage,
    knockback: m.stats.knockback,
    blastRadius: m.stats.blastRadius,
    ttlSec: m.stats.ttlSec,
    color: m.color,
    muzzleOffsetY: m.muzzleOffsetY,
    muzzleOffsetForward: m.muzzleOffsetForward,
    mode: m.mode,
    effectKind: m.effectKind,
  };
}
