import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  resolveStrictAudioPath,
  validateEntityCollection,
  validateEntityManifest,
  type EntityManifest,
} from './types.ts';
import {
  getEntityAudioUrl,
  getEntityManifest,
  getEntityModelPlugin,
  getUniqueEntityAudioUrlsToPreload,
  hasEntityBundle,
  listMigratedEntityIds,
} from './loader.ts';
import { syncEntities } from '../../scripts/sync-entities.mjs';

function makeValidManifest(overrides: Partial<EntityManifest> = {}): EntityManifest {
  return {
    schemaVersion: 1,
    id: 'test_car',
    name: 'Mobil Uji',
    category: 'vehicle',
    interaction: 'vehicle',
    defaultColor: '#ff0000',
    defaultScale: 1,
    halfExtents: { x: 1, y: 1, z: 2 },
    mass: 1000,
    maxSpeed: 20,
    soundClass: 'sedan',
    defaultWeapon: null,
    audio: {
      engine: 'sfx/engine.mp3',
      siren: null,
      voice: null,
      clue: 'sfx/engine.mp3',
      horn: null,
      step: null,
    },
    tags: ['uji'],
    description: 'Entitas uji untuk validasi skema.',
    ...overrides,
  };
}

describe('Entity Bundle validator', () => {
  it('accepts a valid closed v1 manifest', () => {
    const res = validateEntityManifest(makeValidManifest(), {
      expectedFolderId: 'test_car',
      expectedCategory: 'vehicle',
    });
    assert.equal(res.ok, true);
    assert.deepEqual(res.errors, []);
  });

  it('rejects unknown keys, traversal paths, bad hex, and mismatched folder id', () => {
    const bad = {
      ...makeValidManifest(),
      extraField: 'oops',
      defaultColor: 'red',
      audio: {
        engine: 'sfx/../secret.mp3',
        siren: null,
        voice: null,
        clue: null,
        horn: null,
      },
    };
    const res = validateEntityManifest(bad, {
      expectedFolderId: 'other_car',
      expectedCategory: 'animal',
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('unknown manifest key')));
    assert.ok(res.errors.some((e) => e.includes('defaultColor')));
    assert.ok(res.errors.some((e) => e.includes('does not match folder')));
    assert.ok(res.errors.some((e) => e.includes('bucket category')));
    assert.ok(res.errors.some((e) => e.includes('audio.engine')));
    assert.ok(res.errors.some((e) => e.includes('missing required audio slot: "step"')));
  });

  it('detects duplicate ids across a collection', () => {
    const res = validateEntityCollection([
      makeValidManifest({ id: 'dup_id' }),
      makeValidManifest({ id: 'dup_id' }),
    ]);
    assert.equal(res.ok, false);
    assert.ok(res.errors[0].includes('duplicate entity id "dup_id"'));
  });

  it('rejects orphan audio files during syncEntities', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'entity-orphan-test-'));
    try {
      const dir = path.join(tmp, 'src/entities/animals/demo_cat');
      fs.mkdirSync(path.join(dir, 'sfx'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'model.ts'), 'export default {};\n');
      fs.writeFileSync(path.join(dir, 'sfx/voice.mp3'), Buffer.alloc(1024, 1));
      fs.writeFileSync(path.join(dir, 'sfx/unused.mp3'), Buffer.alloc(1024, 2));
      fs.writeFileSync(
        path.join(dir, 'manifest.json'),
        JSON.stringify(
          makeValidManifest({
            id: 'demo_cat',
            name: 'Kucing Demo',
            category: 'animal',
            interaction: 'animal',
            soundClass: undefined,
            audio: {
              engine: null,
              siren: null,
              voice: 'sfx/voice.mp3',
              clue: 'sfx/voice.mp3',
              horn: null,
              step: null,
            },
          }),
          null,
          2,
        ),
      );
      assert.throws(() => syncEntities(tmp), /orphan audio file/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('All 51 Migrated Entity Bundles', () => {
  it('registers all 51 moving entities across 5 categories with 43 unique MP3 preload URLs', () => {
    const ids = listMigratedEntityIds();
    assert.equal(ids.length, 51, `expected 51 migrated entity bundles, got ${ids.length}`);

    const counts: Record<string, number> = { vehicle: 0, trailer: 0, aircraft: 0, animal: 0, character: 0 };
    for (const id of ids) {
      const m = getEntityManifest(id)!;
      counts[m.category] = (counts[m.category] ?? 0) + 1;
    }
    assert.deepEqual(counts, {
      vehicle: 21,
      trailer: 2,
      aircraft: 3,
      animal: 16,
      character: 9,
    });

    const preload = getUniqueEntityAudioUrlsToPreload();
    assert.equal(preload.length, new Set(preload).size, 'preload URLs must be deduplicated');
    assert.equal(preload.length, 43, `expected 43 unique real MP3 URLs, got ${preload.length}`);
  });

  it('mirrors real >4KB MP3 files to public/entities/<id>/ and passes strict schema validation for every bundle', () => {
    for (const id of listMigratedEntityIds()) {
      assert.equal(hasEntityBundle(id), true);
      const manifest = getEntityManifest(id);
      assert.ok(manifest, `missing manifest for ${id}`);
      const validation = validateEntityManifest(manifest, { expectedFolderId: id });
      assert.equal(validation.ok, true, `${id} failed validation: ${validation.errors.join('; ')}`);

      for (const slot of ['engine', 'siren', 'voice', 'clue', 'horn', 'step'] as const) {
        const url = getEntityAudioUrl(id, slot);
        if (url === null) continue;
        const diskPath = path.join(process.cwd(), 'public', url.replace(/^\//, ''));
        assert.equal(fs.existsSync(diskPath), true, `mirrored file missing: ${diskPath}`);
        assert.ok(fs.statSync(diskPath).size > 4096, `MP3 too small: ${diskPath}`);
      }
    }
  });

  it('enforces zero cross-fallback on null audio slots across every entity class', () => {
    // Emergency vehicles: siren + clue only, engine & voice strictly null
    for (const emergency of ['ambulance', 'police_car', 'fire_truck']) {
      assert.equal(getEntityAudioUrl(emergency, 'siren'), `/entities/${emergency}/siren.mp3`);
      assert.equal(getEntityAudioUrl(emergency, 'clue'), `/entities/${emergency}/siren.mp3`);
      assert.equal(getEntityAudioUrl(emergency, 'engine'), null);
      assert.equal(getEntityAudioUrl(emergency, 'voice'), null);
    }

    // Ground vehicles, trailers & aircraft: engine + clue only, siren & voice strictly null
    for (const veh of ['dump_truck', 'supercar_svj', 'tank_abrams', 'kapal_laut', 'cargo_trailer', 'farm_trailer', 'helicopter', 'light_jet', 'prop_plane']) {
      assert.equal(getEntityAudioUrl(veh, 'engine'), `/entities/${veh}/engine.mp3`);
      assert.equal(getEntityAudioUrl(veh, 'clue'), `/entities/${veh}/engine.mp3`);
      assert.equal(getEntityAudioUrl(veh, 'siren'), null);
      assert.equal(getEntityAudioUrl(veh, 'voice'), null);
    }

    // Animals & monster roar: voice + clue only, engine & siren strictly null
    for (const creature of ['cow', 'dog', 'cat', 'elephant', 'lion', 'rooster', 'owl', 'songbird', 'monster_titan']) {
      assert.equal(getEntityAudioUrl(creature, 'voice'), `/entities/${creature}/voice.mp3`);
      assert.equal(getEntityAudioUrl(creature, 'clue'), `/entities/${creature}/voice.mp3`);
      assert.equal(getEntityAudioUrl(creature, 'siren'), null);
      assert.equal(getEntityAudioUrl(creature, 'engine'), null);
    }

    // Characters without recorded voice MP3s stay strictly null on every slot (no fake audio!)
    for (const silentChar of ['citizen', 'ninja_unit', 'penjaga_lampion', 'penjelajah_aurora', 'roblox_avatar', 'robot_unit', 'satria_bintang', 'siluman_rubah']) {
      for (const slot of ['engine', 'siren', 'voice', 'clue', 'horn', 'step'] as const) {
        assert.equal(getEntityAudioUrl(silentChar, slot), null, `${silentChar}.${slot} should be null`);
      }
    }

    const cowManifest = getEntityManifest('cow')!;
    assert.equal(resolveStrictAudioPath(cowManifest, 'horn'), null);
    assert.equal(resolveStrictAudioPath(cowManifest, 'voice'), 'sfx/voice.mp3');
  });

  it('matches each isolated model.ts metadata with its manifest.json for every bundle', () => {
    for (const id of listMigratedEntityIds()) {
      const m = getEntityManifest(id)!;
      const model = getEntityModelPlugin(id);
      assert.ok(model, `missing model plugin for ${id}`);
      assert.equal(model.id, m.id);
      assert.equal(model.name, m.name);
      assert.equal(model.defaultColor, m.defaultColor);
      assert.deepEqual(model.halfExtents, m.halfExtents);
      assert.equal(model.mass, m.mass);
      assert.equal(model.maxSpeed, m.maxSpeed);
      assert.equal(typeof model.build3D, 'function');
    }
  });

  it('returns null/false safely for unmigrated or unknown ids', () => {
    assert.equal(hasEntityBundle('sedan_unmigrated_xyz'), false);
    assert.equal(getEntityManifest('sedan_unmigrated_xyz'), null);
    assert.equal(getEntityAudioUrl('sedan_unmigrated_xyz', 'engine'), null);
    assert.equal(getEntityModelPlugin('sedan_unmigrated_xyz'), null);
  });
});
