import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildShadowQuizEpisodePlan,
  buildShadowQuizHudSnapshot,
  computeShadowQuizDrivePose,
  createShadowQuizMachine,
  filterCandidatesByTheme,
  SHADOW_QUIZ_POOL,
  SHADOW_QUIZ_TIMINGS,
  startShadowQuizMachine,
  stepShadowQuizMachine,
  stopShadowQuizMachine,
} from './index.ts';

describe('Shadow Quiz (edu_shadow_quiz) pure simulation', () => {
  it('filters catalog cleanly by theme with unique asset IDs', () => {
    const ids = new Set(SHADOW_QUIZ_POOL.map((c) => c.assetId));
    assert.equal(ids.size, SHADOW_QUIZ_POOL.length, 'catalog assetIds must be unique');
    assert.ok(filterCandidatesByTheme('vehicles').every((c) => c.category === 'vehicle'));
    assert.ok(filterCandidatesByTheme('animals').every((c) => c.category === 'animal'));
    assert.ok(filterCandidatesByTheme('characters').every((c) => c.category === 'character'));
  });

  it('builds deterministic anti-duplicate map-tour plans with spaced stops & custom items', () => {
    const customItems = [
      {
        id: 'cq_actor_1', label: 'Iko Uwais', hint: 'Aktor laga', soundCue: 'SILAT!',
        target: 'both' as const, accentColor: '#f43f5e', hasImage: true, hasAudio: true, createdAt: 1,
      },
    ];
    const plan = buildShadowQuizEpisodePlan({
      theme: 'custom', lang: 'id', roundCount: 3, seed: 42, mapSize: 320, customItems,
    });
    assert.equal(plan.rounds.length, 3);
    assert.equal(plan.rounds[0].winner.assetId, 'cq_actor_1');
    assert.equal(plan.rounds[0].options.length, 3);
    const d01 = Math.hypot(
      plan.rounds[0].stopPos.x - plan.rounds[1].stopPos.x,
      plan.rounds[0].stopPos.z - plan.rounds[1].stopPos.z,
    );
    assert.ok(d01 >= 40, `stops should be well spaced across the map, got ${d01}`);
  });

  it('walks INTRO -> SPIN_MYSTERY -> COUNTDOWN (3,2,1) -> REVEAL -> CELEBRATE -> DRIVE_OUT -> DONE', () => {
    const plan = buildShadowQuizEpisodePlan({ theme: 'animals', lang: 'id', roundCount: 1, seed: 7, loop: false });
    const started = startShadowQuizMachine(createShadowQuizMachine(), plan);
    let state = started.state;
    const seenEvents: string[] = started.events.map((e) => e.type);
    const ticks: number[] = [];

    const totalSec =
      SHADOW_QUIZ_TIMINGS.INTRO +
      SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY +
      SHADOW_QUIZ_TIMINGS.COUNTDOWN +
      SHADOW_QUIZ_TIMINGS.REVEAL +
      SHADOW_QUIZ_TIMINGS.CELEBRATE +
      SHADOW_QUIZ_TIMINGS.DRIVE_OUT +
      1.0;

    for (let t = 0; t < totalSec; t += 0.1) {
      const res = stepShadowQuizMachine(state, 0.1);
      state = res.state;
      for (const ev of res.events) {
        seenEvents.push(ev.type);
        if (ev.type === 'countdown_tick') ticks.push(ev.value);
      }
      if (state.phase === 'DONE') break;
    }

    assert.equal(state.phase, 'DONE');
    assert.deepEqual(ticks, [3, 2, 1]);
    assert.ok(seenEvents.includes('reveal'));
    assert.ok(seenEvents.includes('drive_out'));
    assert.ok(seenEvents.includes('episode_done'));
    assert.equal(computeShadowQuizDrivePose('SPIN_MYSTERY', 0.5).stoppedAtStage, true);
    assert.equal(computeShadowQuizDrivePose('DRIVE_OUT', 0.5).stoppedAtStage, false);
  });

  it('supports looping episodes cleanly and clean stop reset', () => {
    const plan = buildShadowQuizEpisodePlan({ theme: 'vehicles', lang: 'en', roundCount: 1, seed: 99, loop: true });
    let state = startShadowQuizMachine(createShadowQuizMachine(), plan).state;
    let doneCount = 0;
    for (let i = 0; i < 160; i += 1) {
      const res = stepShadowQuizMachine(state, 0.1);
      state = res.state;
      if (res.events.some((e) => e.type === 'episode_done')) doneCount += 1;
    }
    assert.ok(doneCount >= 1);
    assert.equal(state.active, true);
    const stopped = stopShadowQuizMachine(state);
    assert.equal(stopped.active, false);
    assert.equal(buildShadowQuizHudSnapshot(stopped).active, false);
  });
});
