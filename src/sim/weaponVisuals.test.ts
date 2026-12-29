import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllWeaponChoices } from './weapons.ts';
import { getAllWeaponFireProfiles, getWeaponFireProfile, isFireballWeapon } from './weaponVisuals.ts';

test('every weapon in the game has a fiery visual profile with non-zero flame and sparks', () => {
  const choices = getAllWeaponChoices();
  const profiles = getAllWeaponFireProfiles();
  assert.equal(profiles.length, choices.length, 'Every weapon must have a fire profile');

  const hexRe = /^#[0-9a-fA-F]{6}$/;
  for (const w of choices) {
    const p = getWeaponFireProfile(w.weaponId);
    assert.equal(p.weaponId, w.weaponId);
    assert.ok(hexRe.test(p.coreColor), `${w.weaponId} coreColor must be hex`);
    assert.ok(hexRe.test(p.flameColor), `${w.weaponId} flameColor must be hex`);
    assert.ok(hexRe.test(p.emberColor), `${w.weaponId} emberColor must be hex`);
    assert.ok(hexRe.test(p.waveColor), `${w.weaponId} waveColor must be hex`);
    assert.ok(p.muzzleFlameIntensity > 0, `${w.weaponId} must emit muzzle fire`);
    assert.ok(p.muzzleSparkCount > 0, `${w.weaponId} must emit muzzle sparks/embers`);
    assert.ok(p.impactFlameScale > 0, `${w.weaponId} must emit fire on impact`);
    assert.ok(p.impactSparkCount > 0, `${w.weaponId} must emit sparks on impact`);
  }
});

test('all ball, orb, and spherical weapons are upgraded to roaring fireballs', () => {
  const expectedFireballs = [
    'boulder_cannon',
    'hay_launcher',
    'naval_cannon',
    'tank_cannon',
    'lava_breath',
    'lantern_ember',
    'kitsune_orb',
    'energy_bolt',
  ] as const;

  for (const id of expectedFireballs) {
    assert.equal(isFireballWeapon(id), true, `${id} must be rendered as a fireball`);
    const p = getWeaponFireProfile(id);
    assert.equal(p.visualKind, 'fireball');
    assert.ok(p.tailLength >= 1.9, `${id} fireball needs a long flame tail`);
    assert.ok(p.glowSize >= 2.7, `${id} fireball needs a radiant heat glow`);
    assert.ok(p.trailFlameChance >= 0.8, `${id} fireball needs continuous flame trail`);
    assert.equal(p.heavyExplosion, true, `${id} fireball must detonate with heavy fire plume`);
  }
});

test('every flying projectile weapon has live flame trail emission', () => {
  const choices = getAllWeaponChoices();
  for (const w of choices) {
    if (w.mode === 'projectile' || w.mode === 'dual_projectile' || w.mode === 'homing') {
      const p = getWeaponFireProfile(w.weaponId);
      assert.ok(p.trailFlameChance > 0.5, `${w.weaponId} projectile must leave a flame trail`);
      assert.ok(p.trailEmberChance > 0.4, `${w.weaponId} projectile must shed glowing embers`);
    }
  }
});
