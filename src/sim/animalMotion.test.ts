import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAnimalMotion, resolveAnimalSpecies } from './animalMotion.ts';

test('resolveAnimalSpecies identifies dog, cow, horse, and sheep cleanly', () => {
  assert.equal(resolveAnimalSpecies('dog'), 'dog');
  assert.equal(resolveAnimalSpecies('cow'), 'cow');
  assert.equal(resolveAnimalSpecies('horse'), 'horse');
  assert.equal(resolveAnimalSpecies('sheep'), 'sheep');
});

test('quadruped diagonal trot pairs move in phase while opposite legs counter-swing', () => {
  const pose = computeAnimalMotion({
    assetId: 'horse',
    speed: 6,
    clockSec: 0.25,
    phaseSeed: 0,
  });
  // FL (0) & BR (3) share phase; FR (1) & BL (2) oppose them
  assert.ok(Math.abs(pose.legAngles[0] - pose.legAngles[3]) < 1e-6);
  assert.ok(Math.abs(pose.legAngles[1] - pose.legAngles[2]) < 1e-6);
  assert.ok(pose.legAngles[0] * pose.legAngles[1] < 0);
  assert.ok(pose.bodyBobY >= 0);
});

test('dog wags tail faster and wider than cow while cow grazes deeper when idle', () => {
  let dogWagSpan = 0;
  let cowWagSpan = 0;
  let maxCowGraze = 0;
  let maxDogGraze = 0;

  for (let i = 0; i < 60; i++) {
    const t = i * 0.1;
    const d = computeAnimalMotion({ assetId: 'dog', speed: 0, clockSec: t, phaseSeed: 0 });
    const c = computeAnimalMotion({ assetId: 'cow', speed: 0, clockSec: t, phaseSeed: 0 });
    dogWagSpan = Math.max(dogWagSpan, Math.abs(d.tailYaw));
    cowWagSpan = Math.max(cowWagSpan, Math.abs(c.tailYaw));
    maxCowGraze = Math.max(maxCowGraze, -c.headPitch);
    maxDogGraze = Math.max(maxDogGraze, -d.headPitch);
  }

  assert.ok(dogWagSpan > cowWagSpan * 1.25);
  assert.ok(maxCowGraze > maxDogGraze * 1.5);
});
