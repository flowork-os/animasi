import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { validatePropManifest, validatePropVariantManifest } from './types.ts';
import {
  getPropManifest,
  getPropModelPlugin,
  getPropVariants,
  getTotalPropVariantCount,
  hasPropBundle,
  listPropIds,
} from './loader.ts';
import { OBJECT_PLUGINS } from '../objects/registry.ts';
import { listMigratedEntityIds } from '../entities/loader.ts';

describe('Prop Bundle validator', () => {
  it('rejects unknown keys, invalid color, and mismatched folder id', () => {
    const res = validatePropManifest(
      {
        schemaVersion: 1,
        id: 'oak_tree',
        name: 'Pohon',
        group: 'nature',
        interaction: 'decor',
        defaultColor: 'green',
        defaultScale: 1,
        halfExtents: { x: 1, y: 2, z: 1 },
        mass: 0,
        maxSpeed: 0,
        variantCount: 0,
        tags: ['pohon'],
        description: 'Uji.',
        extra: 123,
      },
      { expectedFolderId: 'pine_tree', expectedGroup: 'buildings' },
    );
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('unknown manifest key')));
    assert.ok(res.errors.some((e) => e.includes('does not match folder')));
    assert.ok(res.errors.some((e) => e.includes('does not match bucket')));
    assert.ok(res.errors.some((e) => e.includes('defaultColor')));
  });

  it('rejects invalid edu variant audio path traversal', () => {
    const res = validatePropVariantManifest(
      {
        schemaVersion: 1,
        id: 'A',
        parentId: 'letter_block',
        labelId: 'A',
        labelEn: 'A',
        color: '#ff0000',
        audioId: 'edu/../secret',
        audioEn: null,
        audioPhonics: null,
      },
      { expectedParentId: 'letter_block', expectedVariantId: 'A' },
    );
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('audioId')));
  });
});

describe('All 28 Isolated Prop Bundles & 56 Edu Variants', () => {
  it('registers all 28 prop bundles across 6 groups with 56 edu variants', () => {
    const ids = listPropIds();
    assert.equal(ids.length, 28, `expected 28 props, got ${ids.length}`);
    assert.equal(getTotalPropVariantCount(), 56, 'expected 56 edu variants (10 shapes + 26 letters + 20 numbers)');
    assert.equal(getPropVariants('shape_block').length, 10);
    assert.equal(getPropVariants('letter_block').length, 26);
    assert.equal(getPropVariants('number_block').length, 20);

    const groupCounts: Record<string, number> = {};
    for (const id of ids) {
      assert.equal(hasPropBundle(id), true);
      const m = getPropManifest(id)!;
      const v = validatePropManifest(m, { expectedFolderId: id, expectedGroup: m.group });
      assert.equal(v.ok, true, `${id} failed validation: ${v.errors.join('; ')}`);
      const model = getPropModelPlugin(id);
      assert.ok(model, `missing model for ${id}`);
      assert.equal(model.id, m.id);
      assert.equal(model.name, m.name);
      groupCounts[m.group] = (groupCounts[m.group] ?? 0) + 1;
    }
    assert.deepEqual(groupCounts, {
      edu: 3,
      nature: 3,
      buildings: 4,
      surfaces: 4,
      interactive: 9,
      facilities: 5,
    });
  });

  it('verifies every non-null edu variant audio folder holds real audio on disk', () => {
    for (const parentId of ['shape_block', 'letter_block', 'number_block']) {
      for (const v of getPropVariants(parentId)) {
        const check = validatePropVariantManifest(v, { expectedParentId: parentId, expectedVariantId: v.id });
        assert.equal(check.ok, true, `${parentId}/${v.id} invalid: ${check.errors.join('; ')}`);
        for (const k of ['audioId', 'audioEn', 'audioPhonics'] as const) {
          const key = v[k];
          if (!key) continue;
          const dir = path.join(process.cwd(), 'public/sfx', key);
          assert.equal(fs.existsSync(dir), true, `Missing edu SFX dir: ${dir}`);
          const files = fs.readdirSync(dir).filter((f) => /\.(mp3|wav|ogg|m4a)$/i.test(f));
          assert.ok(files.length > 0, `Empty edu SFX dir: ${dir}`);
        }
      }
    }
  });

  it('unifies 51 entities + 28 props = exactly 79 OBJECT_PLUGINS with zero overlap', () => {
    const entityIds = new Set(listMigratedEntityIds());
    const propIds = new Set(listPropIds());
    for (const id of propIds) {
      assert.equal(entityIds.has(id), false, `Overlap between entity and prop id: ${id}`);
    }
    assert.equal(entityIds.size + propIds.size, 79);
    assert.equal(OBJECT_PLUGINS.length, 79);
  });
});
