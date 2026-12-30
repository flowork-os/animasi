import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findClearSpawnPos,
  getShapeSymbol,
  pickRandomEligibleActor,
  pickRandomPresetId,
} from './defaults.ts';
import { createSceneObjectFromCatalog, MAP_PRESETS } from '../sim/catalog.ts';
import type { SceneObject } from '../sim/types.ts';

function makeObj(id: string, assetId: string, x: number, z: number, overrides: Partial<SceneObject> = {}): SceneObject {
  const base = createSceneObjectFromCatalog(assetId, { x, y: 0, z });
  assert.ok(base, `Expected catalog asset ${assetId}`);
  return { ...base, id, ...overrides };
}

test('findClearSpawnPos avoids occupied origin area', () => {
  const existing = [
    makeObj('o1', 'suv_offroad', 6, 0),
    makeObj('o2', 'suv_offroad', -6, 0),
    makeObj('o3', 'suv_offroad', 0, 6),
  ];
  const pos = findClearSpawnPos(existing, { x: 1.5, z: 2.5 });
  assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.z));
  for (const o of existing) {
    assert.ok(Math.hypot(o.position.x - pos.x, o.position.z - pos.z) >= 2.5);
  }
});

test('pickRandomPresetId respects exclusion and battle mode constraints', () => {
  const validIds = new Set(MAP_PRESETS.map((p) => p.id));
  const picked = pickRandomPresetId('padang_rumput', 'battle');
  assert.ok(validIds.has(picked));
  assert.notEqual(picked, 'laut');
  assert.notEqual(picked, 'udara');
  if (MAP_PRESETS.length > 3) {
    assert.notEqual(picked, 'padang_rumput');
  }
});

test('pickRandomEligibleActor filters by character vs any and visibility', () => {
  const car = makeObj('c1', 'suv_offroad', 0, 0, { interaction: 'vehicle', visible: true });
  const hiddenChar = makeObj('h1', 'roblox_avatar', 5, 0, { interaction: 'character', visible: false });
  const visibleChar = makeObj('r1', 'roblox_avatar', 10, 0, { interaction: 'character', visible: true });
  assert.equal(pickRandomEligibleActor([car, hiddenChar], 'character'), null);
  assert.equal(pickRandomEligibleActor([car, hiddenChar, visibleChar], 'character')?.id, 'r1');
  assert.equal(pickRandomEligibleActor([hiddenChar], 'any'), null);
});

test('getShapeSymbol maps known shapes case-insensitively with fallback', () => {
  assert.equal(getShapeSymbol('Star'), '★');
  assert.equal(getShapeSymbol('HEART'), '♥');
  assert.equal(getShapeSymbol('unknown_shape'), '●');
});
