import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSegmentGroundFloor,
  resolveObstructedBattleCamera,
  shouldSnapBattleCamera,
} from './battle.ts';
import {
  buildBirthdayGenericFolders,
  buildColoredVehicleSequence,
  buildGarageSortSequence,
  buildQuizPromptSequence,
  buildRescueActFolders,
} from './eduVoiceCatalog.ts';
import { isObjectStuckOrOutOfBounds } from './pluggable.ts';

test('shouldSnapBattleCamera only snaps on initial frame or explicit zone teleport', () => {
  assert.equal(shouldSnapBattleCamera(false, false), true);
  assert.equal(shouldSnapBattleCamera(true, true), true);
  assert.equal(shouldSnapBattleCamera(true, false), false);
});

test('computeSegmentGroundFloor raises camera above intermediate terrain ridge', () => {
  const flatFloor = computeSegmentGroundFloor([0, 0, 0, 0, 0], 0, 2.5, 1.8);
  assert.equal(flatFloor, 2.5);
  const ridgeFloor = computeSegmentGroundFloor([0, 2, 7, 1, 0], 0, 2.5, 1.8);
  assert.ok(ridgeFloor > 10, `expected ridge clearance > 10, got ${ridgeFloor}`);
});

test('resolveObstructedBattleCamera leaves clear line-of-sight untouched', () => {
  const res = resolveObstructedBattleCamera({
    heroPos: { x: 0, y: 0, z: 0 },
    desiredPos: { x: 0, y: 7, z: 18 },
    terrainSamples: [0, 0, 0, 0, 0],
    obstacles: [{ x: 20, y: 0, z: 10, radius: 2.5, height: 8 }],
  });
  assert.equal(res.obstructed, false);
  assert.equal(res.x, 0);
  assert.equal(res.y, 7);
  assert.equal(res.z, 18);
});

test('resolveObstructedBattleCamera lifts above low obstructing vehicle', () => {
  const res = resolveObstructedBattleCamera({
    heroPos: { x: 0, y: 0, z: 0 },
    desiredPos: { x: 0, y: 5, z: 18 },
    terrainSamples: [0, 0, 0, 0, 0],
    obstacles: [{ x: 0, y: 0, z: 12, radius: 2.5, height: 5.5 }],
  });
  assert.equal(res.obstructed, true);
  assert.ok(res.y >= 7.0, `expected camera lifted above 5.5m obstacle, got ${res.y}`);
});

test('resolveObstructedBattleCamera pulls forward in front of tall blocking structure', () => {
  const res = resolveObstructedBattleCamera({
    heroPos: { x: 0, y: 0, z: 0 },
    desiredPos: { x: 0, y: 6, z: 22 },
    terrainSamples: [0, 0, 0, 0, 0],
    obstacles: [{ x: 0, y: 0, z: 14, radius: 2.2, height: 26 }],
    maxLift: 10,
    minDist: 5,
  });
  assert.equal(res.obstructed, true);
  assert.ok(res.z < 12, `expected camera pulled in front of structure at z=14, got z=${res.z}`);
});

test('resolveObstructedBattleCamera pushes camera outside obstacle if endpoint is inside', () => {
  const res = resolveObstructedBattleCamera({
    heroPos: { x: 0, y: 0, z: 0 },
    desiredPos: { x: 0, y: 6, z: 18 },
    terrainSamples: [0, 0, 0, 0, 0],
    obstacles: [{ x: 0, y: 0, z: 18, radius: 3.0, height: 28 }],
    maxLift: 8,
  });
  assert.equal(res.obstructed, true);
  assert.ok(Math.hypot(res.x, res.z - 18) >= 4.5, `camera remained inside obstacle at (${res.x}, ${res.z})`);
});

test('eduVoiceCatalog returns iterable folders arrays with edu/ prefix', () => {
  const seqs = [
    ...buildColoredVehicleSequence('id', 'red', 'sport_car'),
    ...buildGarageSortSequence('en'),
    ...buildQuizPromptSequence('id', 'letter', 'A'),
  ];
  for (const step of seqs) {
    assert.ok(Array.isArray(step.folders), 'step.folders must be an array');
    assert.ok(step.folders.length > 0, 'step.folders must be non-empty');
    assert.ok(step.folders[0].startsWith('edu/'), `expected edu/ prefix, got ${step.folders[0]}`);
  }
  assert.ok(buildRescueActFolders('id', 1)[0].startsWith('edu/'));
  assert.ok(buildBirthdayGenericFolders('en')[0].startsWith('edu/'));
});

test('isObjectStuckOrOutOfBounds handles 4-arg engine signature without teleporting parked vehicles', () => {
  // Parked vehicle at (45, 0, -78) with speed 0 and stuckTimer 0 inside 110m map bounds must NOT trigger
  assert.equal(isObjectStuckOrOutOfBounds({ x: 45, y: 0, z: -78 }, 0, 0, 110), false);
  // Moving hero at (80, 0, 50) with speed 20 inside 110m bounds must NOT trigger
  assert.equal(isObjectStuckOrOutOfBounds({ x: 80, y: 0, z: 50 }, 20, 0, 110), false);
  // Truly stuck moving-run vehicle (>= 6s at speed ~0) triggers recovery
  assert.equal(isObjectStuckOrOutOfBounds({ x: 45, y: 0, z: -78 }, 0.05, 6.2, 110), true);
  // Out-of-bounds or underground or non-finite triggers recovery
  assert.equal(isObjectStuckOrOutOfBounds({ x: 120, y: 0, z: 0 }, 10, 0, 110), true);
  assert.equal(isObjectStuckOrOutOfBounds({ x: 0, y: -25, z: 0 }, 0, 0, 110), true);
  assert.equal(isObjectStuckOrOutOfBounds({ x: 10, y: Number.NaN, z: 10 }, 0, 0, 110), true);
  // 2-arg (pos, arenaHalf) overload remains supported
  assert.equal(isObjectStuckOrOutOfBounds({ x: 50, y: 0, z: -50 }, 110), false);
  assert.equal(isObjectStuckOrOutOfBounds({ x: 130, y: 0, z: 0 }, 110), true);
});
