import test from 'node:test';
import assert from 'node:assert/strict';
import {
  carveTerrainCrater,
  computeBorderTreeData,
  createWorldPropSmash,
  getBorderTreePose,
  NEON_PLANK_COLLIDER,
  stepWorldPropSmash,
  testObbCirclePush,
  testObbProjectileHit,
} from './worldColliders.ts';
import { createTerrainForPreset, sampleTerrainHeight } from './physics.ts';

test('testObbCirclePush accurately collides with wide rotated neon billboards and pushes outward', () => {
  // Actor approaching dead-center front of unrotated 17.2m wide sign
  const hitFront = testObbCirclePush(
    { x: 0, z: 2.0 },
    1.5,
    { x: 0, z: 0 },
    0,
    NEON_PLANK_COLLIDER.halfW,
    NEON_PLANK_COLLIDER.halfD,
  );
  assert.equal(hitFront.colliding, true);
  assert.ok(hitFront.overlap > 0.3);
  assert.ok(hitFront.nz > 0.9, 'expected normal pointing +Z out from front face');

  // Actor far in front misses
  const miss = testObbCirclePush(
    { x: 0, z: 8 },
    1.5,
    { x: 0, z: 0 },
    0,
    NEON_PLANK_COLLIDER.halfW,
    NEON_PLANK_COLLIDER.halfD,
  );
  assert.equal(miss.colliding, false);

  // Actor hitting far left edge of sign still registers solid
  const hitEdge = testObbCirclePush(
    { x: -8.0, z: 1.8 },
    1.5,
    { x: 0, z: 0 },
    0,
    NEON_PLANK_COLLIDER.halfW,
    NEON_PLANK_COLLIDER.halfD,
  );
  assert.equal(hitEdge.colliding, true);

  // Rotated 90° sign: actor on +X side collides along +X normal
  const hitRot = testObbCirclePush(
    { x: 1.8, z: 0 },
    1.5,
    { x: 0, z: 0 },
    Math.PI / 2,
    NEON_PLANK_COLLIDER.halfW,
    NEON_PLANK_COLLIDER.halfD,
  );
  assert.equal(hitRot.colliding, true);
  assert.ok(Math.abs(hitRot.nx) > 0.9, `expected X normal for rotated sign, got ${hitRot.nx}, ${hitRot.nz}`);
});

test('testObbProjectileHit hits poles and glowing board face anywhere along width and height', () => {
  const pos = { x: 0, y: 0, z: 0 };
  // Middle of glowing signboard (y = 7.5m)
  assert.equal(
    testObbProjectileHit(
      { x: 5.5, y: 7.5, z: 0.4 },
      pos,
      0,
      NEON_PLANK_COLLIDER.halfW,
      NEON_PLANK_COLLIDER.halfD,
      NEON_PLANK_COLLIDER.boardMaxY,
    ),
    true,
  );
  // Steel leg at ground level
  assert.equal(
    testObbProjectileHit(
      { x: -5.6, y: 1.2, z: 0.2 },
      pos,
      0,
      NEON_PLANK_COLLIDER.halfW,
      NEON_PLANK_COLLIDER.halfD,
      NEON_PLANK_COLLIDER.boardMaxY,
    ),
    true,
  );
  // High above sign misses
  assert.equal(
    testObbProjectileHit(
      { x: 0, y: 18, z: 0 },
      pos,
      0,
      NEON_PLANK_COLLIDER.halfW,
      NEON_PLANK_COLLIDER.halfD,
      NEON_PLANK_COLLIDER.boardMaxY,
    ),
    false,
  );
});

test('stepWorldPropSmash launches, bounces on ground, hides, and respawns cleanly', () => {
  const s = createWorldPropSmash({ x: -20, y: 0, z: -24 }, 0.25, 0, -1, 18, 10, true);
  assert.equal(stepWorldPropSmash(s, 0.04, 0, 180, 10.1), 'flying');
  assert.ok(s.y > 0.2 && s.z < -24);

  // Fast-forward past settleAt -> hidden
  assert.equal(stepWorldPropSmash(s, 0.04, 0, 180, 13.0), 'hidden');
  assert.equal(s.hidden, true);

  // Past respawnAt -> respawned
  assert.equal(stepWorldPropSmash(s, 0.04, 0, 180, 19.0), 'respawned');
});

test('computeBorderTreeData builds 96 perimeter trees that topple and regrow upright', () => {
  const trees = computeBorderTreeData(96, 360, () => 0);
  assert.equal(trees.length, 96);
  for (const t of trees) {
    assert.ok(Math.hypot(t.x, t.z) >= 360 * 0.42);
    assert.ok(t.radius > 0.9 && t.height > 6);
  }
  trees[0].hitAt = 5.0;
  assert.equal(getBorderTreePose(trees[0], 5.4).phase, 'falling');
  assert.ok(getBorderTreePose(trees[0], 5.4).tiltRad > 0.1);
  assert.equal(getBorderTreePose(trees[0], 7.0).phase, 'fallen');
  assert.equal(getBorderTreePose(trees[0], 13.2).phase, 'regrowing');
  assert.equal(getBorderTreePose(trees[0], 15.0).phase, 'standing');
});

test('carveTerrainCrater lowers heights smoothly, paints soil, and caps max depth', () => {
  const terrain = createTerrainForPreset('padang');
  const base = terrain.heights.slice();
  const h0 = sampleTerrainHeight(terrain, 0, 0);

  const first = carveTerrainCrater(terrain, base, 0, 0, 10, 0.9, 2.4, 2);
  assert.equal(first.changed, true);
  const h1 = sampleTerrainHeight(terrain, 0, 0);
  assert.ok(h1 < h0 - 0.3, `expected crater dip at center, got ${h0} -> ${h1}`);

  // Repeated blasts cannot dig past maxTotalDepth
  for (let i = 0; i < 15; i++) {
    carveTerrainCrater(terrain, base, 0, 0, 10, 0.9, 2.4, 2);
  }
  const hMin = sampleTerrainHeight(terrain, 0, 0);
  assert.ok(hMin >= h0 - 2.45, `crater exceeded floor cap: ${hMin}`);
});
