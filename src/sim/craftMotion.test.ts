import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeAircraftMotion, computeBoatMotion } from './craftMotion.ts';
import { resolveVehicleProfile } from './vehicleDynamics.ts';

test('helicopter rotor spools faster when flown at speed and pitches nose down in cruise', () => {
  const idle = computeAircraftMotion({
    assetId: 'helicopter',
    speed: 0,
    basePitch: 0,
    baseRoll: 0,
    isFlown: false,
    altitudeAboveGround: 0,
    clockSec: 1.0,
  });
  const cruise = computeAircraftMotion({
    assetId: 'helicopter',
    speed: 24,
    basePitch: 0,
    baseRoll: 0,
    isFlown: true,
    altitudeAboveGround: 12,
    clockSec: 1.0,
  });
  assert.ok(cruise.mainPropRate > idle.mainPropRate * 3);
  assert.ok(cruise.tailPropRate > cruise.mainPropRate);
  assert.ok(cruise.pitch < 0.01, `Expected helicopter nose-down cruise pitch, got ${cruise.pitch}`);
});

test('prop_plane spools propeller faster under throttle and bobs gently airborne', () => {
  const parked = computeAircraftMotion({
    assetId: 'prop_plane',
    speed: 0,
    basePitch: 0,
    baseRoll: 0,
    isFlown: false,
    altitudeAboveGround: 0,
    clockSec: 0.8,
  });
  const flying = computeAircraftMotion({
    assetId: 'prop_plane',
    speed: 32,
    basePitch: 0.05,
    baseRoll: 0.1,
    isFlown: true,
    altitudeAboveGround: 15,
    clockSec: 0.8,
  });
  assert.ok(flying.mainPropRate > parked.mainPropRate * 5);
  assert.ok(Math.abs(flying.hoverOffsetY) > 0);
});

test('boat raises bow at cruising speed and spins stern propellers faster', () => {
  const moored = computeBoatMotion({ speed: 0, basePitch: 0, baseRoll: 0, clockSec: 0.5 });
  const speeding = computeBoatMotion({ speed: 20, basePitch: 0, baseRoll: 0, clockSec: 0.5 });
  assert.ok(speeding.pitch > moored.pitch + 0.04);
  assert.ok(speeding.propRate > moored.propRate * 3);
});

test('tractors use heavy ag wheel radius and stronger diesel idle vibration', () => {
  const tractor = resolveVehicleProfile('farm_tractor');
  const sedan = resolveVehicleProfile('police_car');
  assert.ok(tractor.wheelRadius > sedan.wheelRadius * 1.5);
  assert.ok(tractor.idleVibM > sedan.idleVibM * 2);
});
