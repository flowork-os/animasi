import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTerrainSlopeAngles,
  createVehicleChassisState,
  resolveVehicleProfile,
  stepVehicleChassis,
} from './vehicleDynamics.ts';

test('terrain slope projects correctly into rotated vehicle frame', () => {
  // Uphill slope facing -Z (yaw = 0): normal tilts back toward +Z
  const upYaw0 = computeTerrainSlopeAngles({ x: 0, y: 0.95, z: 0.3 }, 0);
  assert.ok(upYaw0.slopePitch > 0.1, `Expected nose-up pitch > 0, got ${upYaw0.slopePitch}`);
  assert.ok(Math.abs(upYaw0.slopeRoll) < 0.001, `Expected ~0 roll, got ${upYaw0.slopeRoll}`);

  // Same uphill slope, now rotated 90° left (yaw = +PI/2): forward is -X, right is -Z, so +Z normal tilts left side down (+roll)
  const yaw90 = computeTerrainSlopeAngles({ x: 0, y: 0.95, z: 0.3 }, Math.PI / 2);
  assert.ok(Math.abs(yaw90.slopePitch) < 0.001, `Expected ~0 pitch at 90deg yaw, got ${yaw90.slopePitch}`);
  assert.ok(yaw90.slopeRoll > 0.1, `Expected left-side-down (right-up) roll > 0, got ${yaw90.slopeRoll}`);
});

test('braking causes nose-dive and acceleration causes rear squat', () => {
  const flat = { x: 0, y: 1, z: 0 };
  const stAccel = createVehicleChassisState();
  let outAccel = stepVehicleChassis(stAccel, {
    assetId: 'dump_truck',
    speed: 0,
    yaw: 0,
    groundY: 0,
    normal: flat,
    targetSteer: 0,
    clockSec: 0,
    dt: 1 / 60,
  });
  for (let i = 1; i <= 18; i++) {
    outAccel = stepVehicleChassis(stAccel, {
      assetId: 'dump_truck',
      speed: i * 0.25, // accelerating hard
      yaw: 0,
      groundY: 0,
      normal: flat,
      targetSteer: 0,
      clockSec: i / 60,
      dt: 1 / 60,
    });
  }
  assert.ok(outAccel.pitch > 0.02, `Expected accel squat pitch > 0, got ${outAccel.pitch}`);

  const stBrake = createVehicleChassisState();
  let outBrake = stepVehicleChassis(stBrake, {
    assetId: 'dump_truck',
    speed: 18,
    yaw: 0,
    groundY: 0,
    normal: flat,
    targetSteer: 0,
    clockSec: 0,
    dt: 1 / 60,
  });
  for (let i = 1; i <= 18; i++) {
    outBrake = stepVehicleChassis(stBrake, {
      assetId: 'dump_truck',
      speed: Math.max(0, 18 - i * 0.25), // hard braking
      yaw: 0,
      groundY: 0,
      normal: flat,
      targetSteer: 0,
      clockSec: i / 60,
      dt: 1 / 60,
    });
  }
  assert.ok(outBrake.pitch < -0.02, `Expected brake dive pitch < 0, got ${outBrake.pitch}`);
});

test('cars lean outward while motorcycle counter-leans inward on a left turn', () => {
  const flat = { x: 0, y: 1, z: 0 };
  const car = createVehicleChassisState();
  const bike = createVehicleChassisState();
  let carOut = stepVehicleChassis(car, {
    assetId: 'suv_offroad',
    speed: 14,
    yaw: 0,
    groundY: 0,
    normal: flat,
    targetSteer: 0.35,
    clockSec: 0,
    dt: 1 / 60,
  });
  let bikeOut = stepVehicleChassis(bike, {
    assetId: 'gank_motor',
    speed: 14,
    yaw: 0,
    groundY: 0,
    normal: flat,
    targetSteer: 0.35,
    clockSec: 0,
    dt: 1 / 60,
  });

  // Turning left = increasing yaw (+yawRate)
  for (let i = 1; i <= 25; i++) {
    const yaw = i * 0.018;
    carOut = stepVehicleChassis(car, {
      assetId: 'suv_offroad',
      speed: 14,
      yaw,
      groundY: 0,
      normal: flat,
      targetSteer: 0.35,
      clockSec: i / 60,
      dt: 1 / 60,
    });
    bikeOut = stepVehicleChassis(bike, {
      assetId: 'gank_motor',
      speed: 14,
      yaw,
      groundY: 0,
      normal: flat,
      targetSteer: 0.35,
      clockSec: i / 60,
      dt: 1 / 60,
    });
  }

  assert.ok(carOut.roll < -0.02, `Expected car outward roll < 0 on left turn, got ${carOut.roll}`);
  assert.ok(bikeOut.roll > 0.06, `Expected bike inward counter-lean > 0 on left turn, got ${bikeOut.roll}`);
});

test('smaller sport wheels spin faster than giant monster wheels at identical speed', () => {
  const flat = { x: 0, y: 1, z: 0 };
  const sport = createVehicleChassisState();
  const monster = createVehicleChassisState();
  const sportOut = stepVehicleChassis(sport, {
    assetId: 'sport_car',
    speed: 12,
    yaw: 0,
    groundY: 0,
    normal: flat,
    targetSteer: 0,
    clockSec: 0.1,
    dt: 1 / 60,
  });
  const monsterOut = stepVehicleChassis(monster, {
    assetId: 'monster_truck',
    speed: 12,
    yaw: 0,
    groundY: 0,
    normal: flat,
    targetSteer: 0,
    clockSec: 0.1,
    dt: 1 / 60,
  });
  assert.ok(sportOut.wheelDelta > monsterOut.wheelDelta * 1.8);
  assert.ok(resolveVehicleProfile('supercar_svj').rollPerLatAccel < resolveVehicleProfile('city_bus').rollPerLatAccel);
});

test('suspension heave settles smoothly after a landing bump', () => {
  const flat = { x: 0, y: 1, z: 0 };
  const st = createVehicleChassisState();
  let peak = 0;
  for (let i = 0; i < 120; i++) {
    const out = stepVehicleChassis(st, {
      assetId: 'monster_truck',
      speed: 0,
      yaw: 0,
      groundY: 0,
      normal: flat,
      targetSteer: 0,
      clockSec: i / 60,
      dt: 1 / 60,
      bumpImpulse: i === 0 ? -4.5 : 0,
    });
    if (Math.abs(out.bodyOffsetY) > peak) peak = Math.abs(out.bodyOffsetY);
  }
  assert.ok(peak > 0.03, `Expected visible suspension deflection, got peak ${peak}`);
  assert.ok(Math.abs(st.heave) < 0.035, `Expected suspension to settle, got ${st.heave}`);
});
