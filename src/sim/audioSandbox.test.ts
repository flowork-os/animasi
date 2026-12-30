import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_AUDIO_CHANNELS,
  getBlockedChannels,
  isChannelAllowedInScope,
  resolveAudioSandboxScope,
} from './audioSandbox.ts';

test('resolveAudioSandboxScope enforces strict priority: editor > paused > guess_sound > edu_clean > auto_run > free', () => {
  assert.equal(resolveAudioSandboxScope({ mode: 'editor', paused: false, guessSoundActive: true }), 'editor');
  assert.equal(resolveAudioSandboxScope({ mode: 'play', paused: true, guessSoundActive: true }), 'paused');
  assert.equal(
    resolveAudioSandboxScope({ mode: 'play', paused: false, guessSoundActive: true, eduCleanActive: false, runActive: true }),
    'play_guess_sound',
  );
  assert.equal(
    resolveAudioSandboxScope({ mode: 'play', paused: false, eduCleanActive: true, runActive: true }),
    'play_edu_clean',
  );
  assert.equal(resolveAudioSandboxScope({ mode: 'play', paused: false, runActive: true }), 'play_auto_run');
  assert.equal(resolveAudioSandboxScope({ mode: 'play', paused: false }), 'play_free');
});

test('play_guess_sound strictly blocks engine, siren, vocal_reaction, world_sfx, and movement_step', () => {
  assert.equal(isChannelAllowedInScope('play_guess_sound', 'engine'), false);
  assert.equal(isChannelAllowedInScope('play_guess_sound', 'siren'), false);
  assert.equal(isChannelAllowedInScope('play_guess_sound', 'vocal_reaction'), false);
  assert.equal(isChannelAllowedInScope('play_guess_sound', 'world_sfx'), false);
  assert.equal(isChannelAllowedInScope('play_guess_sound', 'movement_step'), false);

  assert.equal(isChannelAllowedInScope('play_guess_sound', 'edu_quiz'), true);
  assert.equal(isChannelAllowedInScope('play_guess_sound', 'music'), true);
  assert.equal(isChannelAllowedInScope('play_guess_sound', 'ui'), true);
});

test('play_edu_clean blocks sirens, screams/vocals, and world crash/weapon SFX', () => {
  assert.equal(isChannelAllowedInScope('play_edu_clean', 'siren'), false);
  assert.equal(isChannelAllowedInScope('play_edu_clean', 'vocal_reaction'), false);
  assert.equal(isChannelAllowedInScope('play_edu_clean', 'world_sfx'), false);

  assert.equal(isChannelAllowedInScope('play_edu_clean', 'edu_quiz'), true);
  assert.equal(isChannelAllowedInScope('play_edu_clean', 'engine'), true);
  assert.equal(isChannelAllowedInScope('play_edu_clean', 'movement_step'), true);
});

test('editor and paused silence every simulation and quiz channel', () => {
  for (const scope of ['editor', 'paused'] as const) {
    const blocked = new Set(getBlockedChannels(scope));
    for (const ch of ALL_AUDIO_CHANNELS) {
      if (ch === 'music' || ch === 'ui') {
        assert.equal(blocked.has(ch), false, `${scope} should allow ${ch}`);
      } else {
        assert.equal(blocked.has(ch), true, `${scope} must block ${ch}`);
      }
    }
  }
});
