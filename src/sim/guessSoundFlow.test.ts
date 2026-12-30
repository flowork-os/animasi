import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGuessSoundEpisodePlan,
  computeGuessSoundDrivePose,
  getGuessSoundLaneLabel,
  type SoundQuizTheme,
} from './eduModes/guessSound.ts';
import {
  createAutoEduMachine,
  startAutoEduMachine,
  stepAutoEduMachine,
} from './eduPhaseMachine.ts';
import { getModeProfile, shouldHideBackgroundMovers } from './modeSandbox.ts';
import { resolveActiveEngineAudio } from '../engine/audio/helpers.ts';

test('buildGuessSoundEpisodePlan generates valid balanced rounds per theme', () => {
  const themes: SoundQuizTheme[] = ['mixed', 'animals_birds', 'vehicles_heroes'];
  for (const theme of themes) {
    const plan = buildGuessSoundEpisodePlan({
      seed: 12345,
      lang: 'id',
      format: 'short_9_16',
      theme,
      roundCount: 4,
      mapSize: 320,
    });
    assert.equal(plan.rounds.length, 4);
    assert.equal(plan.badge, 'TEBAK SUARA');
    for (const round of plan.rounds) {
      assert.equal(round.gates.length, 3);
      assert.equal(round.gates.filter((g) => g.isWinner).length, 1);
      const uniqueIds = new Set(round.gates.map((g) => g.actorId));
      assert.equal(uniqueIds.size, 3);
      if (theme === 'animals_birds') assert.equal(round.winner.kind, 'animal');
      if (theme === 'vehicles_heroes') assert.equal(round.winner.kind, 'vehicle');
    }
  }
});

test('eduPhaseMachine progresses full Tebak Suara flow and emits episode_done', () => {
  const init = createAutoEduMachine({
    format: 'short_9_16',
    roundCount: 2,
    activeModes: ['guess_sound'],
  });
  let { state, events } = startAutoEduMachine(init);
  assert.equal(state.phase, 'HOOK');
  const seenPhases: string[] = [state.phase];
  const countdownTicks: number[] = [];
  let gotDone = false;

  for (let i = 0; i < 400 && state.phase !== 'DONE'; i++) {
    const stepped = stepAutoEduMachine(state, 0.2);
    state = stepped.state;
    events = stepped.events;
    for (const ev of events) {
      if (ev.type === 'phase_enter') seenPhases.push(ev.phase);
      if (ev.type === 'countdown_tick' && ev.countdownValue) countdownTicks.push(ev.countdownValue);
      if (ev.type === 'episode_done') gotDone = true;
    }
  }

  assert.equal(state.phase, 'DONE');
  assert.equal(gotDone, true);
  for (const expected of ['HOOK', 'SETUP', 'ACTION', 'COUNTDOWN', 'REVEAL', 'CELEBRATE', 'CTA', 'DONE']) {
    assert.ok(seenPhases.includes(expected), `missing phase ${expected}`);
  }
  assert.deepEqual(countdownTicks, [3, 2, 1, 3, 2, 1]);
});

test('getGuessSoundLaneLabel returns LIKE, SHARE, COMMENT CTA badges', () => {
  assert.equal(getGuessSoundLaneLabel(0), 'LIKE');
  assert.equal(getGuessSoundLaneLabel(1), 'SHARE');
  assert.equal(getGuessSoundLaneLabel(2), 'COMMENT');
});

test('computeGuessSoundDrivePose hides actor until REVEAL, eases smoothly, and drives out during CELEBRATE', () => {
  const hookEarly = computeGuessSoundDrivePose('HOOK', 0.2);
  const setupMid = computeGuessSoundDrivePose('SETUP', 0.5);
  const setupEnd = computeGuessSoundDrivePose('SETUP', 0.99);
  assert.ok(hookEarly.trackT < setupMid.trackT);
  assert.ok(setupMid.trackT < setupEnd.trackT);
  assert.equal(hookEarly.revealed, false);

  const actionPose = computeGuessSoundDrivePose('ACTION', 0.5);
  assert.equal(actionPose.stoppedAtGarage, true);
  assert.equal(actionPose.revealed, false);

  const countdownPose = computeGuessSoundDrivePose('COUNTDOWN', 0.8);
  assert.equal(countdownPose.stoppedAtGarage, true);
  assert.equal(countdownPose.revealed, false);

  const revealPose = computeGuessSoundDrivePose('REVEAL', 0.4);
  assert.equal(revealPose.revealed, true);

  const celebratePose = computeGuessSoundDrivePose('CELEBRATE', 0.5);
  assert.equal(celebratePose.revealed, true);
  assert.ok(celebratePose.trackT > 1);
});

test('edu_guess_sound profile enables host vehicle/step audio while hiding background movers and isolating manual engine', () => {
  const profile = getModeProfile('edu_guess_sound');
  assert.equal(shouldHideBackgroundMovers(profile), true);
  assert.equal(profile.world.autoTraffic, false);
  assert.equal(profile.audio.eduQuiz, true);
  assert.equal(profile.audio.engine, true);
  assert.equal(profile.audio.siren, true);
  assert.equal(profile.audio.movementStep, true);
  assert.equal(profile.audio.worldSfx, true);
  assert.equal(profile.audio.vocalReaction, false);
  assert.equal(profile.camera.allowUserOrbit, false);

  const engNoHost = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    guessSoundActive: true,
    spellingActive: false,
    spellingRunner: null,
    rescueActive: false,
    rescueActIndex: 0,
    runActive: false,
    autoRunMovers: [],
    manualVehicle: { assetId: 'sport_car', soundClass: 'sedan', speedAbs: 18, maxSpeed: 24 },
  });
  assert.equal(engNoHost.active, false);

  const engWithHost = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    guessSoundActive: true,
    guessSoundHost: { assetId: 'police_car', soundClass: 'sedan', speedAbs: 12, maxSpeed: 20 },
    spellingActive: false,
    spellingRunner: null,
    rescueActive: false,
    rescueActIndex: 0,
    runActive: false,
    autoRunMovers: [],
    manualVehicle: { assetId: 'sport_car', soundClass: 'sedan', speedAbs: 18, maxSpeed: 24 },
  });
  assert.equal(engWithHost.active, true);
  assert.equal(engWithHost.assetId, 'police_car');
});
