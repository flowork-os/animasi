import test from 'node:test';
import assert from 'node:assert/strict';
import { getModeProfile } from './modeSandbox.ts';
import {
  buildGarageMatchEpisodePlan,
  buildGarageMatchHudSnapshot,
  computeGarageMatchPose,
  createGarageMatchMachine,
  startGarageMatchMachine,
  stepGarageMatchMachine,
} from './garageMatch/index.ts';

test('buildGarageMatchEpisodePlan builds valid 3-bay rounds across role, color, size, and mixed themes', () => {
  for (const theme of ['role', 'color', 'size', 'mixed'] as const) {
    const plan = buildGarageMatchEpisodePlan({ seed: 4242, theme, lang: 'id', format: 'short_9_16' });
    assert.equal(plan.rounds.length, 4);
    for (const r of plan.rounds) {
      assert.equal(r.bays.length, 3);
      assert.equal(r.bays.filter((b) => b.isCorrect).length, 1);
      assert.equal(r.bays[r.correctBayIndex]?.isCorrect, true);
      if (r.wrongBayIndex !== null) {
        assert.notEqual(r.wrongBayIndex, r.correctBayIndex);
        assert.equal(r.bays[r.wrongBayIndex]?.isCorrect, false);
      }
      assert.ok(r.praiseId.length > 6 && r.praiseEn.length > 6);
    }
  }
});

test('garageMatch state machine flows INTRO -> APPROACH_WRONG -> BOUNCE -> APPROACH_RIGHT -> PARK -> DONE', () => {
  const plan = buildGarageMatchEpisodePlan({ seed: 99, theme: 'role', lang: 'id', format: 'short_9_16', roundCount: 2 });
  assert.notEqual(plan.rounds[0].wrongBayIndex, null, 'first round teaches wrong bounce then right bay');

  let { state } = startGarageMatchMachine(createGarageMatchMachine(plan.rounds.length));
  const seenEvents: string[] = [];
  let guard = 0;

  while (state.phase !== 'DONE' && guard < 1200) {
    guard++;
    const round = plan.rounds[Math.min(state.roundIndex, plan.rounds.length - 1)];
    const stepped = stepGarageMatchMachine(state, round, 0.25);
    state = stepped.state;
    for (const ev of stepped.events) seenEvents.push(ev.type);
  }

  assert.equal(state.phase, 'DONE');
  assert.ok(seenEvents.includes('wrong_bounce'));
  assert.ok(seenEvents.includes('right_approach'));
  assert.ok(seenEvents.includes('park_success'));
  assert.ok(seenEvents.includes('episode_done'));
});

test('computeGarageMatchPose opens only the correct bay door and emits specific praise HUD on PARK', () => {
  const plan = buildGarageMatchEpisodePlan({ seed: 7, theme: 'role', lang: 'id', format: 'short_9_16', roundCount: 2 });
  const round = plan.rounds[0];
  const parkState = { roundIndex: 0, roundCount: 2, phase: 'PARK' as const, phaseElapsed: 1.0, episodeElapsed: 9.0, paused: false };
  const pose = computeGarageMatchPose(round, parkState);
  assert.equal(pose.parked, true);
  assert.equal(pose.doorOpenFactors[round.correctBayIndex], 1);
  round.bays.forEach((b, i) => {
    if (i !== round.correctBayIndex) assert.equal(pose.doorOpenFactors[i], 0);
  });

  const hud = buildGarageMatchHudSnapshot(plan, parkState, round, pose);
  assert.equal(hud.headline, round.praiseId);
  assert.equal(hud.bays[round.correctBayIndex].state, 'right');
});

test('edu_garage_match manifest hides background movers and enables vehicle, siren, and eduQuiz audio', () => {
  const profile = getModeProfile('edu_garage_match');
  assert.equal(profile.id, 'edu_garage_match');
  assert.equal(profile.category, 'edu');
  assert.equal(profile.world.autoTraffic, false);
  assert.equal(profile.world.backgroundMovers, 'hide');
  assert.equal(profile.audio.engine, true);
  assert.equal(profile.audio.siren, true);
  assert.equal(profile.audio.eduQuiz, true);
  assert.equal(profile.ads.enabled, true);
});
