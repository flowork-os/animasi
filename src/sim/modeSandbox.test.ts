import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_MODE_IDS,
  computeModeTransitionCleanup,
  getModeManifestFile,
  getModeProfile,
  isBackgroundMoverInteraction,
  isModeAudioChannelAllowed,
  resolveActiveModeId,
  resolveActiveModeProfile,
  shouldHideBackgroundMovers,
  validateModeManifestFile,
} from './modeSandbox.ts';

test('modeManifests.json passes strict schema validation with zero errors', () => {
  const errors = validateModeManifestFile(getModeManifestFile());
  assert.deepEqual(errors, []);
});

test('all declared ModeIds resolve with valid deny-by-default defaults', () => {
  for (const id of ALL_MODE_IDS) {
    const profile = getModeProfile(id);
    assert.equal(profile.id, id);
    assert.ok(profile.label.length > 0);
    if (profile.category === 'edu') {
      assert.equal(profile.world.autoTraffic, false, `${id} must disable autoTraffic`);
      assert.equal(profile.player.weaponsEnabled, false, `${id} must disable weapons`);
      assert.equal(profile.audio.vocalReaction, false, `${id} must mute vocal reactions`);
      assert.equal(profile.audio.worldSfx, false, `${id} must mute worldSfx crashes/explosions`);
      assert.equal(profile.audio.ambientWind, false, `${id} must silence ambient wind`);
    }
  }
});

test('edu_guess_sound is 100% isolated (no traffic, hidden movers, edu/music/ui audio only)', () => {
  const p = getModeProfile('edu_guess_sound');
  assert.equal(p.world.autoTraffic, false);
  assert.equal(p.world.backgroundMovers, 'hide');
  assert.equal(shouldHideBackgroundMovers(p), true);
  assert.equal(p.world.weatherParticles, false);
  assert.equal(p.world.fireAndDamage, false);
  assert.equal(p.world.destructibles, false);

  assert.equal(isModeAudioChannelAllowed(p.audio, 'edu_quiz'), true);
  assert.equal(isModeAudioChannelAllowed(p.audio, 'music'), true);
  assert.equal(isModeAudioChannelAllowed(p.audio, 'ui'), true);

  assert.equal(isModeAudioChannelAllowed(p.audio, 'engine'), false);
  assert.equal(isModeAudioChannelAllowed(p.audio, 'siren'), false);
  assert.equal(isModeAudioChannelAllowed(p.audio, 'vocal_reaction'), false);
  assert.equal(isModeAudioChannelAllowed(p.audio, 'world_sfx'), false);
  assert.equal(isModeAudioChannelAllowed(p.audio, 'movement_step'), false);
  assert.equal(p.audio.ambientWind, false);
});

test('resolveActiveModeId strictly locks to exactly 1 mode even when multiple flags overlap', () => {
  // Editor always wins over stale play flags
  assert.equal(
    resolveActiveModeId({
      mode: 'editor',
      guessSoundActive: true,
      spellingActive: true,
      battleActive: true,
    }),
    'editor',
  );
  // Pause wins inside play
  assert.equal(
    resolveActiveModeId({
      mode: 'play',
      paused: true,
      guessSoundActive: true,
      spellingActive: true,
    }),
    'paused',
  );
  // Guess sound preempts overlapping spelling/quiz/battle/run flags
  assert.equal(
    resolveActiveModeId({
      mode: 'play',
      guessSoundActive: true,
      spellingActive: true,
      quizActive: true,
      battleActive: true,
      runActive: true,
    }),
    'edu_guess_sound',
  );
  // Spelling preempts generic auto-run
  const spellProfile = resolveActiveModeProfile({
    mode: 'play',
    spellingActive: true,
    runActive: true,
  });
  assert.equal(spellProfile.id, 'edu_spelling');
  assert.equal(spellProfile.world.autoTraffic, false);
  // Free play fallback
  assert.equal(resolveActiveModeId({ mode: 'play' }), 'play_free');
});

test('computeModeTransitionCleanup emits full wipe when switching from edu_spelling to edu_guess_sound', () => {
  const same = computeModeTransitionCleanup('edu_guess_sound', 'edu_guess_sound');
  assert.equal(same.changed, false);
  assert.equal(same.flushTransientAudio, false);

  const plan = computeModeTransitionCleanup('edu_spelling', 'edu_guess_sound');
  assert.equal(plan.changed, true);
  assert.equal(plan.from, 'edu_spelling');
  assert.equal(plan.to, 'edu_guess_sound');
  assert.equal(plan.flushTransientAudio, true);
  assert.equal(plan.clearTrafficAgents, true);
  assert.equal(plan.clearRunDistances, true);
  assert.equal(plan.clearQuizLatch, true);
  assert.equal(plan.clearCrashMemory, true);
  assert.equal(plan.restoreSandboxHidden, true);
  assert.equal(plan.teardownSpellingScene, true);
  assert.equal(plan.teardownGuessSoundStage, false);
  assert.equal(plan.resetCameraRig, true);
});

test('isBackgroundMoverInteraction classifies dynamic actors accurately without hiding static scenery', () => {
  assert.equal(isBackgroundMoverInteraction('vehicle'), true);
  assert.equal(isBackgroundMoverInteraction('trailer'), true);
  assert.equal(isBackgroundMoverInteraction('aircraft'), true);
  assert.equal(isBackgroundMoverInteraction('character'), true);
  assert.equal(isBackgroundMoverInteraction('animal'), true);
  assert.equal(isBackgroundMoverInteraction('obstacle'), false);
  assert.equal(isBackgroundMoverInteraction('decor'), false);
  assert.equal(isBackgroundMoverInteraction(undefined), false);
});
