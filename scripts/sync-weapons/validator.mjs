import fs from 'node:fs';
import path from 'node:path';

export const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.webm']);
export const AUDIO_SLOTS = ['fire', 'explosion', 'impact'];

const ALLOWED_MODES = new Set(['projectile', 'dual_projectile', 'homing', 'radial_wave', 'beam', 'water_stream', 'melee_slash']);
const ALLOWED_EFFECTS = new Set(['fire', 'electric', 'water', 'heal', 'kinetic', 'sonic', 'laser']);
const ALLOWED_VISUAL_KINDS = new Set([
  'fireball', 'inferno_rocket', 'fire_shell', 'fire_crate', 'fire_harpoon',
  'fire_bolt', 'fire_wave', 'fire_beam', 'fire_slash', 'fire_stream',
]);
const ALLOWED_EXPLOSION_PRESETS = new Set([
  'heavy_shell_plume', 'magma_inferno', 'missile_blast', 'shockwave_ring', 'electric_burst',
  'slash_flare', 'laser_burn', 'water_splash', 'heal_aura', 'small_spark',
]);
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

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function isSafeRelSfx(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('sfx/')) return false;
  if (raw.includes('..') || raw.includes('\\') || raw.startsWith('/')) return false;
  const sub = raw.slice('sfx/'.length);
  return Boolean(sub) && !sub.startsWith('/') && !sub.endsWith('/') && AUDIO_EXTS.has(path.extname(sub).toLowerCase());
}

function checkKeys(obj, allowed, label, errors) {
  for (const k of Object.keys(obj)) {
    if (!allowed.has(k)) errors.push(`unknown ${label} key "${k}"`);
  }
}

export function validateWeaponStrict(raw, expectedId, weaponDir) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return ['manifest.json must be a plain JSON object'];
  }
  checkKeys(raw, ALLOWED_TOP_KEYS, 'manifest', errors);
  if (raw.schemaVersion !== 1) errors.push('schemaVersion must equal 1');
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) errors.push(`invalid id "${String(raw.id)}"`);
  else if (raw.id !== expectedId) errors.push(`manifest id "${raw.id}" != folder "${expectedId}"`);
  if (typeof raw.defaultOwner !== 'string' || !ID_RE.test(raw.defaultOwner)) errors.push(`invalid defaultOwner "${String(raw.defaultOwner)}"`);
  if (typeof raw.vehicleName !== 'string' || !raw.vehicleName.trim()) errors.push('vehicleName must be non-empty string');
  if (typeof raw.name !== 'string' || !raw.name.trim()) errors.push('name must be non-empty string');
  if (typeof raw.shortDesc !== 'string' || !raw.shortDesc.trim()) errors.push('shortDesc must be non-empty string');
  if (typeof raw.hotkey !== 'string' || !raw.hotkey.trim()) errors.push('hotkey must be non-empty string');
  if (typeof raw.color !== 'string' || !HEX_RE.test(raw.color)) errors.push(`invalid color "${String(raw.color)}"`);
  if (!isFiniteNum(raw.muzzleOffsetY)) errors.push('muzzleOffsetY must be finite');
  if (!isFiniteNum(raw.muzzleOffsetForward)) errors.push('muzzleOffsetForward must be finite');
  if (!ALLOWED_MODES.has(raw.mode)) errors.push(`invalid mode "${String(raw.mode)}"`);
  if (!ALLOWED_EFFECTS.has(raw.effectKind)) errors.push(`invalid effectKind "${String(raw.effectKind)}"`);

  if (!raw.stats || typeof raw.stats !== 'object' || Array.isArray(raw.stats)) {
    errors.push('stats must be an object');
  } else {
    checkKeys(raw.stats, ALLOWED_STAT_KEYS, 'stats', errors);
    for (const k of ALLOWED_STAT_KEYS) {
      if (!isFiniteNum(raw.stats[k])) errors.push(`stats.${k} must be finite`);
    }
    if (isFiniteNum(raw.stats.cooldownSec) && raw.stats.cooldownSec <= 0) errors.push('stats.cooldownSec must be > 0');
    if (isFiniteNum(raw.stats.ttlSec) && raw.stats.ttlSec <= 0) errors.push('stats.ttlSec must be > 0');
    if (isFiniteNum(raw.stats.blastRadius) && raw.stats.blastRadius < 0) errors.push('stats.blastRadius must be >= 0');
  }

  if (!raw.visual || typeof raw.visual !== 'object' || Array.isArray(raw.visual)) {
    errors.push('visual must be an object');
  } else {
    checkKeys(raw.visual, ALLOWED_VISUAL_KEYS, 'visual', errors);
    if (!ALLOWED_VISUAL_KINDS.has(raw.visual.visualKind)) errors.push(`invalid visual.visualKind "${String(raw.visual.visualKind)}"`);
    if (typeof raw.visual.isFireball !== 'boolean') errors.push('visual.isFireball must be boolean');
    for (const ck of ['coreColor', 'flameColor', 'emberColor', 'smokeColor']) {
      if (typeof raw.visual[ck] !== 'string' || !HEX_RE.test(raw.visual[ck])) errors.push(`invalid visual.${ck}`);
    }
  }

  if (!raw.explosion || typeof raw.explosion !== 'object' || Array.isArray(raw.explosion)) {
    errors.push('explosion must be an object');
  } else {
    checkKeys(raw.explosion, ALLOWED_EXPLOSION_KEYS, 'explosion', errors);
    if (!ALLOWED_EXPLOSION_PRESETS.has(raw.explosion.preset)) errors.push(`invalid explosion.preset "${String(raw.explosion.preset)}"`);
    if (typeof raw.explosion.heavyExplosion !== 'boolean') errors.push('explosion.heavyExplosion must be boolean');
    if (typeof raw.explosion.scorchMark !== 'boolean') errors.push('explosion.scorchMark must be boolean');
    for (const ck of ['waveColor', 'waveInnerColor']) {
      if (typeof raw.explosion[ck] !== 'string' || !HEX_RE.test(raw.explosion[ck])) errors.push(`invalid explosion.${ck}`);
    }
    if (!isFiniteNum(raw.explosion.durationSec) || raw.explosion.durationSec <= 0) errors.push('explosion.durationSec must be > 0');
  }

  const referencedAudio = new Set();
  if (!raw.audio || typeof raw.audio !== 'object' || Array.isArray(raw.audio)) {
    errors.push('audio must be an object');
  } else {
    checkKeys(raw.audio, ALLOWED_AUDIO_KEYS, 'audio', errors);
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
      const absFile = path.join(weaponDir, val);
      if (!fs.existsSync(absFile) || fs.statSync(absFile).size <= 0) {
        errors.push(`audio.${slot} missing or empty file: ${val}`);
        continue;
      }
      referencedAudio.add(val.replace(/\\/g, '/'));
    }
    if (!isFiniteNum(raw.audio.volume) || raw.audio.volume < 0 || raw.audio.volume > 1) {
      errors.push('audio.volume must be 0..1');
    }
  }

  const sfxDir = path.join(weaponDir, 'sfx');
  if (fs.existsSync(sfxDir) && fs.statSync(sfxDir).isDirectory()) {
    for (const ent of fs.readdirSync(sfxDir, { withFileTypes: true })) {
      if (ent.name.startsWith('.') || !ent.isFile()) continue;
      if (AUDIO_EXTS.has(path.extname(ent.name).toLowerCase())) {
        const rel = `sfx/${ent.name}`;
        if (!referencedAudio.has(rel)) {
          errors.push(`orphan audio file not referenced in manifest.json: ${rel}`);
        }
      }
    }
  }

  return errors;
}
