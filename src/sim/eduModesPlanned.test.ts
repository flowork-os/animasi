import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TRAFFIC_LIGHT_CONFIG,
  createTrafficLightState,
  getSignalAtTime,
  getTrafficSignalLabel,
  stepTrafficLightState,
} from './eduModes/trafficLight.ts';
import {
  createMathRaceState,
  generateMathRaceQuestions,
  submitMathRaceAnswer,
} from './eduModes/mathRace.ts';
import {
  buildCompareEpisode,
  getComparePrompt,
  pickCompareWinner,
} from './eduModes/compareRace.ts';
import {
  HABITAT_ACTORS,
  buildHabitatSortEpisode,
  isCorrectHabitat,
} from './eduModes/habitatSort.ts';

describe('Planned Edu Mode Plugins (Pure Sim)', () => {
  it('edu_traffic_light cycles green -> yellow -> red and stops on red', () => {
    const cfg = DEFAULT_TRAFFIC_LIGHT_CONFIG;
    assert.equal(getSignalAtTime(0, cfg).signal, 'green');
    assert.equal(getSignalAtTime(cfg.greenSec + 0.1, cfg).signal, 'yellow');
    assert.equal(getSignalAtTime(cfg.greenSec + cfg.yellowSec + 0.1, cfg).signal, 'red');
    assert.equal(getTrafficSignalLabel('red', 'id'), 'MERAH — BERHENTI!');
    assert.equal(getTrafficSignalLabel('green', 'en'), 'GREEN — GO!');

    let st = createTrafficLightState();
    for (let i = 0; i < 20; i++) st = stepTrafficLightState(st, 0.2, 1, cfg);
    assert.ok(st.positionM > 20);
    assert.ok(st.speedMps > 0);
    // Advance into red phase (6.0s..9.0s; at 8.0s it should be red and stopped)
    for (let i = 0; i < 20; i++) st = stepTrafficLightState(st, 0.2, 1, cfg);
    assert.equal(st.signal, 'red');
    assert.equal(st.speedMps, 0);
  });

  it('edu_math_race generates deterministic valid options and scores answers', () => {
    const q1 = generateMathRaceQuestions(5, 99, 10);
    const q2 = generateMathRaceQuestions(5, 99, 10);
    assert.deepEqual(q1, q2);
    assert.equal(q1.length, 5);
    for (const q of q1) {
      assert.equal(q.options[q.correctSlot], q.answer);
      assert.equal(new Set(q.options).size, 3);
      assert.ok(q.answer >= 0);
    }

    let st = createMathRaceState(2, 7, 8);
    const r1 = submitMathRaceAnswer(st, st.questions[0].correctSlot);
    assert.equal(r1.correct, true);
    assert.equal(r1.next.score, 1);
    const wrongSlot = ((r1.next.questions[1].correctSlot + 1) % 3) as 0 | 1 | 2;
    const r2 = submitMathRaceAnswer(r1.next, wrongSlot);
    assert.equal(r2.correct, false);
    assert.equal(r2.next.finished, true);
    assert.equal(r2.next.score, 1);
  });

  it('edu_compare_race builds distinct non-tied rounds for size and speed', () => {
    const rounds = buildCompareEpisode(6, 13);
    assert.equal(rounds.length, 6);
    for (const r of rounds) {
      assert.notEqual(r.left.id, r.right.id);
      assert.equal(r.winnerSide, pickCompareWinner(r.left, r.right, r.dimension, r.askHigher));
      assert.ok(getComparePrompt(r, 'id').length > 5);
      assert.ok(getComparePrompt(r, 'en').length > 5);
    }
  });

  it('edu_habitat_sort includes target habitat in 3 choices and validates matches', () => {
    const rounds = buildHabitatSortEpisode(5, 23);
    assert.equal(rounds.length, 5);
    for (const r of rounds) {
      assert.equal(r.choices.length, 3);
      assert.equal(new Set(r.choices).size, 3);
      assert.ok(r.choices.includes(r.targetHabitat));
      assert.equal(isCorrectHabitat(r.actor, r.targetHabitat), true);
    }
    const cow = HABITAT_ACTORS.find((a) => a.assetId === 'cow')!;
    assert.equal(isCorrectHabitat(cow, 'water'), false);
  });
});
