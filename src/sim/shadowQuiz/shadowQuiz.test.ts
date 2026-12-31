import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SHADOW_QUIZ_POOL,
  SHADOW_QUIZ_TIMINGS,
  buildShadowQuizEpisodePlan,
  buildShadowQuizHudSnapshot,
  computeShadowQuizTurntablePose,
  createShadowQuizMachine,
  filterCandidatesByTheme,
  startShadowQuizMachine,
  stepShadowQuizMachine,
  stopShadowQuizMachine,
} from './index.ts';

describe('Shadow Quiz (edu_shadow_quiz) pure simulation', () => {
  it('filters catalog cleanly by theme with unique asset IDs', () => {
    const ids = new Set(SHADOW_QUIZ_POOL.map((c) => c.assetId));
    assert.equal(ids.size, SHADOW_QUIZ_POOL.length);
    assert.ok(filterCandidatesByTheme('vehicles').every((c) => c.category === 'vehicle'));
    assert.ok(filterCandidatesByTheme('animals').every((c) => c.category === 'animal'));
    assert.ok(filterCandidatesByTheme('characters').every((c) => c.category === 'character'));
  });

  it('builds deterministic anti-duplicate plans avoiding recent winners', () => {
    const recent = ['police_car', 'fire_truck', 'ambulance'];
    const planA = buildShadowQuizEpisodePlan({
      theme: 'vehicles',
      lang: 'id',
      roundCount: 4,
      seed: 42,
      recentWinnerIds: recent,
    });
    const planB = buildShadowQuizEpisodePlan({
      theme: 'vehicles',
      lang: 'id',
      roundCount: 4,
      seed: 42,
      recentWinnerIds: recent,
    });
    assert.deepEqual(planA.rounds.map((r) => r.winner.assetId), planB.rounds.map((r) => r.winner.assetId));
    assert.equal(new Set(planA.rounds.map((r) => r.winner.assetId)).size, 4);
    for (const round of planA.rounds) {
      assert.ok(!recent.includes(round.winner.assetId), `expected fresh winner, got ${round.winner.assetId}`);
      assert.equal(round.options.length, 3);
      assert.equal(new Set(round.options.map((o) => o.candidate.assetId)).size, 3);
      assert.equal(round.options[round.correctOptionIndex]?.isWinner, true);
      assert.deepEqual(round.options.map((o) => o.cta), ['LIKE', 'COMMENT', 'SHARE']);
    }
  });

  it('walks INTRO -> SPIN_MYSTERY -> COUNTDOWN (3,2,1) -> REVEAL -> CELEBRATE -> DONE', () => {
    const plan = buildShadowQuizEpisodePlan({ theme: 'animals', lang: 'id', roundCount: 1, seed: 7 });
    let { state, events } = startShadowQuizMachine(createShadowQuizMachine(), plan);
    assert.equal(state.phase, 'INTRO');
    assert.equal(events[0]?.type, 'round_enter');
    assert.equal(computeShadowQuizTurntablePose(state).isSilhouette, true);

    const seen: string[] = [];
    for (let i = 0; i < 120 && state.active; i += 1) {
      const res = stepShadowQuizMachine(state, 0.1);
      state = res.state;
      for (const ev of res.events) {
        if (ev.type === 'countdown_tick') seen.push(`tick:${ev.value}`);
        else seen.push(ev.type);
      }
      if (state.phase === 'REVEAL') {
        assert.equal(computeShadowQuizTurntablePose(state).isSilhouette, false);
        const hud = buildShadowQuizHudSnapshot(state);
        assert.equal(hud.revealed, true);
        assert.equal(hud.answerLabel, plan.rounds[0].winner.labelId);
        assert.ok(hud.praiseText.includes(plan.rounds[0].winner.labelId));
      }
    }

    assert.equal(state.phase, 'DONE');
    assert.equal(state.active, false);
    assert.equal(state.episodeCount, 1);
    assert.deepEqual(seen, ['tick:3', 'tick:2', 'tick:1', 'reveal', 'celebrate', 'episode_done']);
  });

  it('supports looping episodes cleanly and clean stop reset', () => {
    const plan = buildShadowQuizEpisodePlan({ theme: 'mixed', lang: 'en', roundCount: 2, seed: 99, loop: true });
    let { state } = startShadowQuizMachine(createShadowQuizMachine(), plan);
    const totalRound =
      SHADOW_QUIZ_TIMINGS.INTRO +
      SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY +
      SHADOW_QUIZ_TIMINGS.COUNTDOWN +
      SHADOW_QUIZ_TIMINGS.REVEAL +
      SHADOW_QUIZ_TIMINGS.CELEBRATE;
    for (let t = 0; t < totalRound * 2.2; t += 0.1) {
      state = stepShadowQuizMachine(state, 0.1).state;
    }
    assert.equal(state.active, true);
    assert.ok(state.episodeCount >= 1);

    const stopped = stopShadowQuizMachine(state);
    assert.equal(stopped.active, false);
    assert.equal(stopped.plan, null);
    assert.equal(buildShadowQuizHudSnapshot(stopped).active, false);
  });
});
