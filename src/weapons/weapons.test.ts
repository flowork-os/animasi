import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  EXPLOSION_PRESETS,
  validateWeaponCollection,
  validateWeaponManifest,
  type WeaponManifest,
} from './types.ts';
import {
  getWeaponAudioUrls,
  getWeaponExplosionConfig,
  getWeaponFireProfileFromBundle,
  getWeaponManifest,
  getWeaponSpecFromBundle,
  hasWeaponBundle,
  listWeaponIds,
} from './loader.ts';
import { syncWeapons } from '../../scripts/sync-weapons.mjs';
import { getEntityManifest, listMigratedEntityIds } from '../entities/loader.ts';
import { getAllWeaponChoices } from '../sim/weapons.ts';

function sampleWeapon(overrides: Partial<WeaponManifest> = {}): WeaponManifest {
  return {
    schemaVersion: 1,
    id: 'abrams_apfsds',
    defaultOwner: 'tank_abrams',
    vehicleName: 'Tank Abrams',
    name: 'Meriam 120mm APFSDS',
    shortDesc: 'Meriam uji.',
    hotkey: 'E',
    color: '#ffaa00',
    muzzleOffsetY: 2,
    muzzleOffsetForward: 4,
    mode: 'projectile',
    effectKind: 'kinetic',
    stats: {
      cooldownSec: 0.9,
      speed: 80,
      gravity: 4,
      damage: 0.8,
      knockback: 40,
      blastRadius: 8,
      ttlSec: 3,
    },
    visual: {
      visualKind: 'fire_shell',
      isFireball: false,
      coreColor: '#fff7cc',
      flameColor: '#f97316',
      emberColor: '#fbbf24',
      smokeColor: '#27272a',
      scale: 1.2,
      tailLength: 2.5,
      glowSize: 3.0,
      muzzleFlameIntensity: 1.4,
      muzzleFlameSpread: 1.0,
      muzzleSparkCount: 20,
      trailFlameChance: 0.8,
      trailFlameIntensity: 0.8,
      trailSmokeChance: 0.6,
      trailEmberChance: 0.5,
    },
    explosion: {
      preset: 'heavy_shell_plume',
      heavyExplosion: true,
      impactFlameScale: 1.8,
      impactSparkCount: 28,
      waveColor: '#f97316',
      waveInnerColor: '#fef08a',
      screenShake: 0.7,
      scorchMark: true,
      durationSec: 0.95,
    },
    audio: {
      fire: null,
      explosion: null,
      impact: null,
      volume: 0.9,
    },
    ...overrides,
  };
}

describe('Weapon Bundle validator', () => {
  it('accepts a valid closed v1 weapon manifest', () => {
    const res = validateWeaponManifest(sampleWeapon(), { expectedFolderId: 'abrams_apfsds' });
    assert.equal(res.ok, true);
    assert.deepEqual(res.errors, []);
  });

  it('rejects unknown keys, invalid preset, traversal audio path, and folder mismatch', () => {
    const bad = {
      ...sampleWeapon(),
      extra: true,
      explosion: { ...sampleWeapon().explosion, preset: 'nuclear_banana' },
      audio: { fire: 'sfx/../hack.mp3', explosion: null, volume: 1.5 },
    };
    const res = validateWeaponManifest(bad, { expectedFolderId: 'other_gun' });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('unknown manifest key')));
    assert.ok(res.errors.some((e) => e.includes('does not match folder')));
    assert.ok(res.errors.some((e) => e.includes('explosion.preset')));
    assert.ok(res.errors.some((e) => e.includes('audio.fire')));
    assert.ok(res.errors.some((e) => e.includes('missing required audio slot: "impact"')));
    assert.ok(res.errors.some((e) => e.includes('audio.volume')));
  });

  it('detects duplicate weapon ids', () => {
    const res = validateWeaponCollection([sampleWeapon(), sampleWeapon()]);
    assert.equal(res.ok, false);
    assert.ok(res.errors[0].includes('duplicate weapon id'));
  });

  it('rejects orphan audio files inside weapon sfx/', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weapon-orphan-test-'));
    try {
      const dir = path.join(tmp, 'src/weapons/abrams_apfsds');
      fs.mkdirSync(path.join(dir, 'sfx'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'sfx/unused.mp3'), Buffer.alloc(512, 1));
      fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(sampleWeapon(), null, 2));
      assert.throws(() => syncWeapons(tmp), /orphan audio file/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('All 35 Isolated Weapon Bundles', () => {
  it('registers all 35 weapons, covers all 10 explosion presets, and matches runtime choices', () => {
    const ids = listWeaponIds();
    assert.equal(ids.length, 35, `expected 35 weapons, got ${ids.length}`);
    assert.equal(getAllWeaponChoices().length, 35);

    const usedPresets = new Set<string>();
    for (const id of ids) {
      assert.equal(hasWeaponBundle(id), true);
      const m = getWeaponManifest(id)!;
      const v = validateWeaponManifest(m, { expectedFolderId: id });
      assert.equal(v.ok, true, `${id} failed validation: ${v.errors.join('; ')}`);
      usedPresets.add(m.explosion.preset);

      assert.ok(getWeaponSpecFromBundle(id));
      assert.ok(getWeaponFireProfileFromBundle(id));
      assert.ok(getWeaponExplosionConfig(id));

      // Every weapon now has real downloaded fire, explosion, and impact MP3s (zero null!)
      const audio = getWeaponAudioUrls(id)!;
      for (const slot of ['fire', 'explosion', 'impact'] as const) {
        const url = audio[slot];
        assert.ok(url && url.startsWith(`/weapons/${id}/`), `Missing ${slot} MP3 for ${id}`);
        const diskPath = path.join(process.cwd(), 'public', url.replace(/^\//, ''));
        assert.equal(fs.existsSync(diskPath), true, `Mirrored weapon MP3 missing: ${diskPath}`);
        assert.ok(fs.statSync(diskPath).size > 2500, `Weapon MP3 too small: ${diskPath}`);
      }
    }

    assert.deepEqual([...usedPresets].sort(), [...EXPLOSION_PRESETS].sort());
  });

  it('enforces cross-pillar referential integrity: every entity.defaultWeapon exists in src/weapons/', () => {
    for (const entityId of listMigratedEntityIds()) {
      const m = getEntityManifest(entityId)!;
      if (m.defaultWeapon === null) continue;
      assert.equal(
        hasWeaponBundle(m.defaultWeapon),
        true,
        `Entity "${entityId}" references missing weapon "${m.defaultWeapon}"`,
      );
    }
  });

  it('returns null safely for unknown weapon ids', () => {
    assert.equal(hasWeaponBundle('unknown_laser_xyz'), false);
    assert.equal(getWeaponManifest('unknown_laser_xyz'), null);
    assert.equal(getWeaponAudioUrls('unknown_laser_xyz'), null);
  });
});
