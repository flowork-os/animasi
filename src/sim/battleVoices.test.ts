import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOCAL_FORMANT_PRESETS,
  computeDuckFactors,
  getWeaponLayerSpec,
  pickVocalVariant,
  shouldTriggerCooldown,
  type VocalReactionKind,
  type WeaponAudioKind,
} from './battleVoices.ts';

test('VOCAL_FORMANT_PRESETS defines valid multi-formant audio presets for every reaction', () => {
  const kinds: VocalReactionKind[] = ['scream', 'yelp', 'groan', 'rage', 'cheer', 'animal'];
  for (const kind of kinds) {
    const p = VOCAL_FORMANT_PRESETS[kind];
    assert.ok(p.durationSec > 0.2 && p.durationSec < 1.2, `${kind} duration reasonable`);
    assert.ok(p.cooldownSec > 0.1, `${kind} has cooldown`);
    assert.equal(p.formants.length, 3, `${kind} uses 3 formant bands`);
    assert.ok(p.outputGain >= 0.45 && p.outputGain <= 0.8, `${kind} outputGain is punchy & safe`);
    for (const f of p.formants) {
      assert.ok(f.startHz >= 150 && f.midHz >= 150 && f.endHz >= 150, `${kind} formant Hz valid`);
      assert.ok(f.q > 1 && f.gain > 0, `${kind} formant Q & gain valid`);
    }
  }
});

test('pickVocalVariant produces deterministic pitch/formant diversity across seeds', () => {
  const v0 = pickVocalVariant('scream', 0);
  const v1 = pickVocalVariant('scream', 1);
  const v2 = pickVocalVariant('scream', 2);
  const v3 = pickVocalVariant('scream', 3);
  const v0Again = pickVocalVariant('scream', 4);
  assert.notEqual(v0.f0Start, v1.f0Start);
  assert.notEqual(v1.f0Start, v2.f0Start);
  assert.notEqual(v2.f0Start, v3.f0Start);
  assert.equal(v0.f0Start, v0Again.f0Start);
  assert.equal(v0.variantLabel, v0Again.variantLabel);
});

test('getWeaponLayerSpec gives heavy punchy multi-layer specs for cannons, sniper, MG, and energy', () => {
  const kinds: WeaponAudioKind[] = [
    'dual_mg',
    'biker_smg',
    'sniper_rail',
    'bazoka_blok',
    'naval_cannon',
    'boulder_cannon',
    'lava_breath',
    'twin_plasma',
    'laser_beam',
    'emp_burst',
    'sonic_pulse',
    'heal_wave',
    'heat_missile',
    'harpoon_rail',
    'katana_slash',
  ];
  for (const kind of kinds) {
    const spec = getWeaponLayerSpec(kind);
    assert.ok(spec.subGain > 0 && spec.subStartHz > spec.subEndHz, `${kind} sub kick drops pitch`);
    assert.ok(spec.crackDur > 0 && spec.crackGain > 0, `${kind} has noise crack transient`);
    assert.ok(spec.tailDur >= spec.subDur * 0.8, `${kind} tail covers body`);
  }
  assert.ok(getWeaponLayerSpec('bazoka_blok').subGain > getWeaponLayerSpec('heal_wave').subGain);
  assert.ok(getWeaponLayerSpec('sniper_rail').crackGain > getWeaponLayerSpec('twin_plasma').crackGain);
});

test('computeDuckFactors never crushes SFX or chimes to 0.35 when music is playing', () => {
  const withMusic = computeDuckFactors({ autoDucking: true, musicPlaying: true, speechDucking: false });
  assert.ok(withMusic.sfx >= 0.9, 'gunshots and explosions stay thunderous over music');
  assert.equal(withMusic.chime, 1.0, 'letters and word chimes stay full volume over music');
  assert.ok(withMusic.engine >= 0.7, 'engine rumble stays audible over music');

  const withSpeech = computeDuckFactors({ autoDucking: true, musicPlaying: true, speechDucking: true });
  assert.ok(withSpeech.sfx >= 0.6);
  assert.ok(withSpeech.engine >= 0.4);

  const disabled = computeDuckFactors({ autoDucking: false, musicPlaying: true, speechDucking: true });
  assert.equal(disabled.sfx, 1.0);
  assert.equal(disabled.engine, 1.0);
  assert.equal(disabled.chime, 1.0);
});

test('shouldTriggerCooldown throttles bursts accurately and recovers after clock reset', () => {
  assert.equal(shouldTriggerCooldown(1.0, 1.1, 0.3), false);
  assert.equal(shouldTriggerCooldown(1.0, 1.31, 0.3), true);
  assert.equal(shouldTriggerCooldown(1.0, 1.3, 0.3), true);
  // If AudioContext closes and resets currentTime to 0, old high timestamps must never deadlock SFX
  assert.equal(shouldTriggerCooldown(120.5, 0.05, 0.08), true);
  assert.equal(shouldTriggerCooldown(Number.NaN, 0.5, 0.1), true);
});
