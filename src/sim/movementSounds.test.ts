import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeVehicleAudioParams,
  resolveStepIntervalSec,
  resolveStepSoundProfile,
  resolveVehicleMovementSound,
  STEP_SOUND_PROFILES,
  VEHICLE_MOVEMENT_SOUNDS,
} from './movementSounds.ts';
import { getEntityAudioUrl } from '../entities/loader.ts';

const EXPECTED_VEHICLES = [
  'ambulance',
  'police_car',
  'fire_truck',
  'sport_car',
  'supercar_svj',
  'suv_g63',
  'suv_offroad',
  'pickup_raptor',
  'gank_motor',
  'city_bus',
  'cargo_truck',
  'dump_truck',
  'monster_truck',
  'cargo_trailer',
  'kapal_laut',
  'tank_mini',
  'tank_abrams',
  'tank_leopard',
  'tank_merkava',
  'tank_t90',
  'helicopter',
  'light_jet',
  'prop_plane',
  'farm_tractor',
  'heavy_tractor',
  'farm_trailer',
];

const EXPECTED_CHARACTERS = [
  'citizen',
  'monster_titan',
  'ninja_unit',
  'penjaga_lampion',
  'penjelajah_aurora',
  'roblox_avatar',
  'robot_unit',
  'satria_bintang',
  'siluman_rubah',
];

const EXPECTED_ANIMALS = [
  'cow', 'dog', 'horse', 'sheep',
  'cat', 'rooster', 'duck', 'owl', 'crow', 'chick', 'songbird', 'frog',
  'lion', 'elephant', 'wolf', 'monkey',
];

test('all 26 vehicle/aircraft/tractor/trailer objects have tailored sound profiles and real MP3s on disk', () => {
  assert.equal(EXPECTED_VEHICLES.length, 26);
  for (const id of EXPECTED_VEHICLES) {
    const p = VEHICLE_MOVEMENT_SOUNDS[id];
    assert.ok(p, `Missing vehicle sound profile for ${id}`);
    assert.equal(p.assetId, id);
    const url = getEntityAudioUrl(id, 'siren') ?? getEntityAudioUrl(id, 'engine');
    assert.ok(url, `Missing Entity Bundle audio URL for ${id}`);
    const mp3Path = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
    assert.ok(fs.existsSync(mp3Path), `Missing real vehicle MP3: ${mp3Path}`);
    assert.ok(fs.statSync(mp3Path).size > 4000, `Vehicle MP3 too small: ${mp3Path}`);
    const idle = computeVehicleAudioParams(p, 0, 20);
    const fast = computeVehicleAudioParams(p, 18, 20);
    assert.ok(Number.isFinite(idle.freq) && idle.freq > 0);
    assert.ok(Number.isFinite(fast.freq) && fast.freq >= idle.freq);
    assert.ok(Number.isFinite(fast.filterFreq) && fast.filterFreq > idle.filterFreq);
    assert.ok(fast.gain > idle.gain);
    assert.ok(fast.pulseIntervalSec <= idle.pulseIntervalSec);
  }
});

test('emergency vehicles carry distinct siren configs matching their real roles', () => {
  const amb = resolveVehicleMovementSound('ambulance', 'sedan');
  const pol = resolveVehicleMovementSound('police_car', 'sedan');
  const fire = resolveVehicleMovementSound('fire_truck', 'truck');
  assert.equal(amb.sirenKind, 'ambulance');
  assert.equal(amb.sirenStyle, 'hilo');
  assert.equal(pol.sirenKind, 'police_car');
  assert.equal(pol.sirenStyle, 'yelp');
  assert.equal(fire.sirenKind, 'fire_truck');
  assert.equal(fire.sirenStyle, 'horn');
  assert.notEqual(amb.sirenLoHz, pol.sirenLoHz);
  assert.notEqual(fire.sirenLoHz, amb.sirenLoHz);
});

test('distinct vehicle families use signature pulses and turbines', () => {
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.tank_abrams.pulseKind, 'tracks');
  assert.ok((VEHICLE_MOVEMENT_SOUNDS.tank_abrams.whineGain ?? 0) > 0.2);
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.helicopter.pulseKind, 'rotor');
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.kapal_laut.pulseKind, 'boat_wake');
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.farm_tractor.pulseKind, 'chug');
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.heavy_tractor.pulseKind, 'chug');
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.cargo_trailer.pulseKind, 'rattle');
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.farm_trailer.pulseKind, 'rattle');
  assert.equal(VEHICLE_MOVEMENT_SOUNDS.city_bus.pulseKind, 'air_brake');
  assert.ok(VEHICLE_MOVEMENT_SOUNDS.supercar_svj.baseFreq > VEHICLE_MOVEMENT_SOUNDS.sport_car.baseFreq);
  assert.ok(VEHICLE_MOVEMENT_SOUNDS.gank_motor.maxFreq > 280);
  assert.ok((VEHICLE_MOVEMENT_SOUNDS.light_jet.noiseMix ?? 0) >= 0.4);
});

test('all 9 characters and 16 animals/birds have unique footstep/hoof/wing profiles with speed-responsive cadence', () => {
  const allSteps = [...EXPECTED_CHARACTERS, ...EXPECTED_ANIMALS];
  assert.equal(allSteps.length, 25);
  const styles = new Set<string>();
  for (const id of allSteps) {
    const p = STEP_SOUND_PROFILES[id];
    assert.ok(p, `Missing step sound profile for ${id}`);
    assert.equal(p.assetId, id);
    assert.equal(resolveStepSoundProfile(id)?.style, p.style);
    assert.ok(!styles.has(p.style), `Duplicate step sound style: ${p.style}`);
    styles.add(p.style);
    const slow = resolveStepIntervalSec(p, 1, 10);
    const fast = resolveStepIntervalSec(p, 9.5, 10);
    assert.ok(fast < slow, `Expected faster cadence at high speed for ${id}`);
    assert.ok(fast >= p.minIntervalSec);
  }
  for (const id of EXPECTED_ANIMALS) {
    const url = getEntityAudioUrl(id, 'voice');
    assert.ok(url, `Missing Entity Bundle voice URL for ${id}`);
    const mp3Path = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
    assert.ok(fs.existsSync(mp3Path), `Missing real animal/bird MP3: ${mp3Path}`);
    assert.ok(fs.statSync(mp3Path).size > 4000, `Animal/bird MP3 too small: ${mp3Path}`);
  }
  assert.ok(STEP_SOUND_PROFILES.monster_titan.bodyFreq < STEP_SOUND_PROFILES.roblox_avatar.bodyFreq);
  assert.ok(STEP_SOUND_PROFILES.monster_titan.bodyGain > STEP_SOUND_PROFILES.ninja_unit.bodyGain);
  assert.equal(STEP_SOUND_PROFILES.horse.isFourLegged, true);
  assert.equal(STEP_SOUND_PROFILES.cow.isFourLegged, true);
  assert.equal(STEP_SOUND_PROFILES.dog.isFourLegged, true);
  assert.equal(STEP_SOUND_PROFILES.sheep.isFourLegged, true);
  assert.equal(resolveStepSoundProfile('unknown_prop'), null);
});
