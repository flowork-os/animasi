import test from 'node:test';
import assert from 'node:assert/strict';
import { angularDiffDeg, resolveAngleProfileForSlot, VCLIP_ANGLE_CLASSES } from './angleProfiles.ts';

test('Fase 15B.5: consecutive cuts never repeat framing class and azimuth jumps >= 35°', () => {
  const seed = 771122;
  let prev = resolveAngleProfileForSlot(seed, 0);
  const seenClasses = new Set([prev.angleClass]);
  for (let slot = 1; slot < 24; slot++) {
    const curr = resolveAngleProfileForSlot(seed, slot);
    assert.notEqual(curr.angleClass, prev.angleClass, `slot ${slot} repeated class`);
    assert.ok(angularDiffDeg(curr.azimuthDeg, prev.azimuthDeg) >= 35, `slot ${slot} azimuth delta too small`);
    seenClasses.add(curr.angleClass);
    prev = curr;
  }
  assert.equal(seenClasses.size, VCLIP_ANGLE_CLASSES.length);
});

test('Fase 15B.5: overrideClass locks framing class deterministically', () => {
  const p = resolveAngleProfileForSlot(12345, 3, 'elevated_aerial');
  assert.equal(p.angleClass, 'elevated_aerial');
  assert.ok(p.fov >= 24 && p.fov <= 64);
});
