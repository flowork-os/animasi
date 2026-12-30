import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeVehicleAudioParams,
  resolveStepSoundProfile,
  resolveVehicleMovementSound,
} from './movementSounds.ts';

describe('movementSounds null-safety & profiles', () => {
  it('never throws when assetId is null or undefined', () => {
    const vNull = resolveVehicleMovementSound(null, 'sedan');
    const vUndef = resolveVehicleMovementSound(undefined, 'truck');
    assert.equal(vNull.kind, 'car');
    assert.equal(vNull.sirenKind, 'none');
    assert.equal(vUndef.kind, 'car');

    const sNull = resolveStepSoundProfile(null);
    const sUndef = resolveStepSoundProfile(undefined);
    assert.equal(sNull?.kind, 'default');
    assert.equal(sUndef?.kind, 'default');
  });

  it('resolves distinct profiles for tanks, planes, boats, and emergency vehicles', () => {
    assert.equal(resolveVehicleMovementSound('tank_m1').kind, 'tank');
    assert.equal(resolveVehicleMovementSound('helicopter').kind, 'heli');
    assert.equal(resolveVehicleMovementSound('kapal_laut').kind, 'boat');
    assert.equal(resolveVehicleMovementSound('police_car').sirenKind, 'police');
    assert.equal(resolveVehicleMovementSound('fire_truck').sirenKind, 'fire');
    assert.equal(resolveVehicleMovementSound('ambulance').sirenKind, 'ambulance');

    const p = computeVehicleAudioParams(resolveVehicleMovementSound('sport_car'), 60);
    assert.ok(p.freq > 58);
    assert.ok(p.gain > 0);
  });
});
