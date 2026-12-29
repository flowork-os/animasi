import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkMeleeParryClash,
  computeRammingDamageBonus,
  computeRoofTurretYaw,
} from './meleeDuel.ts';

test('checkMeleeParryClash triggers when both melee fighters swing in close range after cooldown', () => {
  const hit = checkMeleeParryClash({
    posA: { x: 0, z: 0 },
    posB: { x: 3.5, z: 0 },
    isSwingingA: true,
    isSwingingB: true,
    nowSec: 10,
    lastParryAtSec: 5,
  });
  assert.equal(hit.triggered, true);
  assert.equal(hit.midpoint.x, 1.75);
  assert.ok(hit.slowMoDurationSec > 0.2);

  const blockedCd = checkMeleeParryClash({
    posA: { x: 0, z: 0 },
    posB: { x: 2, z: 0 },
    isSwingingA: true,
    isSwingingB: true,
    nowSec: 10,
    lastParryAtSec: 9.2,
  });
  assert.equal(blockedCd.triggered, false);

  const farAway = checkMeleeParryClash({
    posA: { x: 0, z: 0 },
    posB: { x: 18, z: 0 },
    isSwingingA: true,
    isSwingingB: true,
    nowSec: 10,
    lastParryAtSec: 2,
  });
  assert.equal(farAway.triggered, false);
});

test('computeRoofTurretYaw and computeRammingDamageBonus behave accurately', () => {
  const forwardYaw = computeRoofTurretYaw({ x: 0, z: 0 }, { x: 0, z: -10 });
  assert.ok(Math.abs(forwardYaw) < 0.001);

  const lightBonus = computeRammingDamageBonus(20, false);
  const heavyBonus = computeRammingDamageBonus(20, true);
  assert.ok(heavyBonus > lightBonus);
  assert.equal(computeRammingDamageBonus(3, true), 0);
});
