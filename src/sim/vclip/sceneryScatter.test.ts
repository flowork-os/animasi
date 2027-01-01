import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSceneryScatterPlan,
  SCENERY_EXCLUSION_RADIUS_M,
  SCENERY_MAX_COUNT,
  SCENERY_MIN_COUNT,
} from './sceneryScatter.ts';
import { blendGroundHexWithHorizon, pickGroundProfileForSlot } from './groundPool.ts';

test('Fase 15C: scenery scatter respects hard caps and >= 4.2m exclusion radius', () => {
  for (let slot = 0; slot < 12; slot++) {
    const items = buildSceneryScatterPlan(998877, slot, slot % 2 === 0 ? 'lembah_sakura' : 'salju');
    assert.ok(items.length >= SCENERY_MIN_COUNT && items.length <= SCENERY_MAX_COUNT);
    for (const it of items) {
      assert.ok(Math.hypot(it.x, it.z) >= SCENERY_EXCLUSION_RADIUS_M);
    }
  }
});

test('Fase 15C: groundPool selects biome ground and blends horizon hex cleanly', () => {
  assert.equal(pickGroundProfileForSlot('darat', 'salju', 'clean_daylight').kind, 'snow');
  assert.equal(pickGroundProfileForSlot('darat', 'pesisir', 'warm_sunset').kind, 'sand');
  assert.equal(pickGroundProfileForSlot('darat', 'kota_cyberpunk', 'sad_rain_blue').kind, 'wet_street');
  const blended = blendGroundHexWithHorizon('#203040', '#ff8844', 0.25);
  assert.match(blended, /^#[0-9a-f]{6}$/i);
  assert.notEqual(blended, '#203040');
});
