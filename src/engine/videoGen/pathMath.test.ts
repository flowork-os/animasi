import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_IDS } from '../../maps/registry.generated.ts';
import { resolveNextRandomMapPreset } from './pathMath.ts';

test('resolveNextRandomMapPreset always picks a different map from excludeId', () => {
  assert.ok(MAP_IDS.length >= 2);
  for (const current of MAP_IDS.slice(0, 6)) {
    for (const seed of [0, 1, 17, 137, 2026]) {
      const next = resolveNextRandomMapPreset(current, seed);
      assert.ok(MAP_IDS.includes(next));
      assert.notEqual(next, current, `expected next map !== ${current} for seed ${seed}`);
    }
  }
});
