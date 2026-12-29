import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTreeSway,
  computeLampHalo,
  computeBarrierBeacon,
  computeBarrelWarnPulse,
  computeBalloonMotion,
  computeRingGateMotion,
  computeCandleFlame,
} from './environmentMotion.ts';

test('oak tree sway stays bounded and changes over time', () => {
  const a = computeTreeSway({ assetId: 'oak_tree', clockSec: 0.0, phaseSeed: 0.2 });
  const b = computeTreeSway({ assetId: 'oak_tree', clockSec: 1.7, phaseSeed: 0.2 });
  assert.ok(Math.abs(a.canopyPitch) < 0.12);
  assert.ok(Math.abs(a.canopyRoll) < 0.12);
  assert.ok(Math.abs(a.canopyYaw) < 0.05);
  assert.notEqual(a.canopyPitch, b.canopyPitch);
  assert.notEqual(a.canopyRoll, b.canopyRoll);
});

test('pine tree applies progressive whip amplification to higher bough tiers', () => {
  let maxTier0 = 0;
  let maxTier3 = 0;
  for (let i = 0; i < 40; i++) {
    const s = computeTreeSway({ assetId: 'pine_tree', clockSec: i * 0.25, phaseSeed: 0.15 });
    maxTier0 = Math.max(maxTier0, Math.hypot(s.tierPitch[0], s.tierRoll[0]));
    maxTier3 = Math.max(maxTier3, Math.hypot(s.tierPitch[3], s.tierRoll[3]));
  }
  assert.ok(maxTier3 > maxTier0 * 2.5, `expected tier3 (${maxTier3}) >> tier0 (${maxTier0})`);
});

test('street lamp halo hides in daylight and glows softly at night', () => {
  const day = computeLampHalo(0.18, 2.0, 0.3);
  const dusk = computeLampHalo(1.5, 2.0, 0.3);
  const night = computeLampHalo(2.6, 2.0, 0.3);
  assert.equal(day.haloOpacity, 0);
  assert.ok(dusk.haloOpacity > 0.04 && dusk.haloOpacity < night.haloOpacity);
  assert.ok(night.haloOpacity > 0.14 && night.haloOpacity < 0.22);
});

test('barrier beacons alternate out of phase and barrel warning pulse stays positive', () => {
  let sawAlt = false;
  for (let i = 0; i < 20; i++) {
    const b = computeBarrierBeacon(i * 0.2, 0.0);
    if (b.leftIntensity > 1.5 && b.rightIntensity < 0.5) sawAlt = true;
    const p = computeBarrelWarnPulse(i * 0.15, 0.5);
    assert.ok(p >= 0.7 && p <= 2.65);
  }
  assert.equal(sawAlt, true);
});

test('balloon buoyancy stays bounded and fires burner burst periodically', () => {
  const idle = computeBalloonMotion(3.5, 0.0);
  const burst = computeBalloonMotion(0.65, 0.0);
  assert.ok(Math.abs(idle.bobY) <= 1.3);
  assert.ok(Math.abs(idle.tiltZ) < 0.08);
  assert.ok(burst.burnerIntensity > idle.burnerIntensity + 1.0);
  assert.ok(burst.burnerScaleY > idle.burnerScaleY + 0.8);
});

test('ring gate produces 12 chasing LED intensities and candle flame flickers safely', () => {
  const rg = computeRingGateMotion(1.2, 0.25);
  assert.equal(rg.ledIntensities.length, 12);
  const minLed = Math.min(...rg.ledIntensities);
  const maxLed = Math.max(...rg.ledIntensities);
  assert.ok(maxLed > minLed + 1.0);
  const c0 = computeCandleFlame(0.4, 0, 0.1);
  const c1 = computeCandleFlame(0.4, 2, 0.1);
  assert.ok(c0.scaleY > 0.7 && c0.scaleY < 1.2);
  assert.notEqual(c0.tiltZ, c1.tiltZ);
});
