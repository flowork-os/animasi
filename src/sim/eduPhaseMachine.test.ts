import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAutoEduMachine,
  getEpisodeProgress,
  getPhaseProgress,
  PHASE_TIMING_PRESETS,
  setAutoEduPaused,
  startAutoEduMachine,
  stepAutoEduMachine,
} from './eduPhaseMachine.ts';
import type { AutoEduSingleModeId } from './eduAutoDirector.ts';

test('Shorts 9:16 machine runs full HOOK -> rounds -> CTA -> DONE with exact 3-2-1 countdown ticks', () => {
  const modes: AutoEduSingleModeId[] = ['guess_sound'];
  const init = createAutoEduMachine({
    format: 'short_9_16',
    roundCount: 3,
    activeModes: modes,
  });
  assert.equal(init.phase, 'IDLE');
  assert.ok(init.estimatedTotalSec >= 30 && init.estimatedTotalSec <= 55);

  let { state } = startAutoEduMachine(init);
  assert.equal(state.phase, 'HOOK');

  const ticks: number[] = [];
  let roundStarts = 0;
  let completed = 0;

  for (let i = 0; i < 600 && state.phase !== 'DONE'; i++) {
    const res = stepAutoEduMachine(state, 0.1);
    state = res.state;
    for (const ev of res.events) {
      if (ev.type === 'countdown_tick' && ev.countdownValue) ticks.push(ev.countdownValue);
      if (ev.type === 'round_start') roundStarts += 1;
      if (ev.type === 'episode_complete') completed += 1;
    }
  }

  assert.equal(state.phase, 'DONE');
  assert.equal(completed, 1);
  assert.equal(roundStarts, 3);
  assert.deepEqual(ticks, [3, 2, 1, 3, 2, 1, 3, 2, 1]);
  assert.equal(getEpisodeProgress(state), 1);
});

test('Marathon mode rotates sub-modes automatically across rounds', () => {
  const modes: AutoEduSingleModeId[] = [
    'guess_sound',
    'traffic_light',
    'math_race',
    'compare_race',
    'habitat_sort',
  ];
  let { state } = startAutoEduMachine(
    createAutoEduMachine({
      format: 'long_16_9',
      roundCount: 5,
      activeModes: modes,
    }),
  );

  const seenOrder: AutoEduSingleModeId[] = [];
  for (let i = 0; i < 1500 && state.phase !== 'DONE'; i++) {
    const res = stepAutoEduMachine(state, 0.1);
    state = res.state;
    for (const ev of res.events) {
      if (ev.type === 'round_start') seenOrder.push(ev.activeSubMode);
    }
  }

  assert.equal(state.phase, 'DONE');
  assert.deepEqual(seenOrder, modes);
});

test('pause freezes phase progress and timing cleanly', () => {
  let { state } = startAutoEduMachine(
    createAutoEduMachine({
      format: 'short_9_16',
      roundCount: 2,
      activeModes: ['traffic_light'],
    }),
  );
  state = stepAutoEduMachine(state, 1.0).state;
  const elapsedBefore = state.totalElapsedSec;
  const progressBefore = getPhaseProgress(state);

  state = setAutoEduPaused(state, true);
  state = stepAutoEduMachine(state, 5.0).state;
  assert.equal(state.totalElapsedSec, elapsedBefore);
  assert.equal(getPhaseProgress(state), progressBefore);

  state = setAutoEduPaused(state, false);
  state = stepAutoEduMachine(state, 0.5).state;
  assert.ok(state.totalElapsedSec > elapsedBefore);
  assert.ok(PHASE_TIMING_PRESETS.long_16_9.actionSec > PHASE_TIMING_PRESETS.short_9_16.actionSec);
});
