import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPresetObjects } from './catalog.ts';
import { buildAutoTourWaypoints } from './edu/quiz.ts';
import {
  BRIDGE_PLANK_COUNT,
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  parseCustomAzTourInput,
  stepTourMoments,
} from './tourMoments/index.ts';

test('parseCustomAzTourInput supports default A-Z, single letters, and comma-separated custom words', () => {
  const full = parseCustomAzTourInput('');
  assert.equal(full.mode, 'full_az');
  assert.equal(full.steps.length, 26);
  assert.equal(full.steps[0].letter, 'A');
  assert.equal(full.steps[25].letter, 'Z');

  const singles = parseCustomAzTourInput('a, c, e, z!');
  assert.equal(singles.mode, 'custom');
  assert.deepEqual(singles.steps.map((s) => s.letter), ['A', 'C', 'E', 'Z']);
  assert.equal(singles.steps[0].wordLabel, undefined);

  const words = parseCustomAzTourInput('apel, budi');
  assert.equal(words.mode, 'custom');
  assert.deepEqual(words.words, ['APEL', 'BUDI']);
  assert.deepEqual(words.steps.map((s) => s.letter), ['A', 'P', 'E', 'L', 'B', 'U', 'D', 'I']);
  assert.equal(words.steps[0].wordLabel, 'APEL');
  assert.equal(words.steps[4].wordLabel, 'BUDI');
});

test('buildAutoTourWaypoints honors custom A-Z word list without losing letters', () => {
  const objects = buildPresetObjects('sunny_playground');
  const res = buildAutoTourWaypoints(objects, 'az', { x: 0, z: 0 }, 'apel, jeruk');
  assert.deepEqual(res.visitedLabels, ['A', 'P', 'E', 'L', 'J', 'E', 'R', 'U', 'K']);
  assert.equal(res.waypoints.length, res.visitedLabels.length);
  assert.deepEqual(res.customWords, ['APEL', 'JERUK']);
});

test('buildTourMomentsPlan embeds Car Wash, Bridge Count, and Pattern Train ON real route segments', () => {
  const waypoints = Array.from({ length: 8 }, (_, i) => ({ x: i * 26, y: 0, z: (i % 2) * 18 }));
  for (const kind of ['az', 'shapes'] as const) {
    const plan = buildTourMomentsPlan({
      kind,
      lang: 'id',
      runnerId: 'runner_1',
      waypoints,
      seed: 12345,
      seq: 1,
    });
    assert.equal(plan.moments.length, 3);
    assert.deepEqual(plan.moments.map((m) => m.kind), ['car_wash', 'bridge_count', 'pattern_train']);
    for (const m of plan.moments) {
      const a = waypoints[m.segmentIndex];
      const b = waypoints[m.segmentIndex + 1];
      const expectedRot = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      assert.ok(Math.abs(m.rotY - expectedRot) < 1e-6, 'moment must align cleanly with its route segment heading');
      // Collinear check: cross product ≈ 0
      const cross = Math.abs((b.x - a.x) * (m.z - a.z) - (b.z - a.z) * (m.x - a.x));
      assert.ok(cross < 1e-3, 'moment must sit directly on top of the route segment');
    }
    const pat = plan.moments[2];
    assert.ok(pat.patternSequence && pat.patternSequence.length === 3);
    assert.ok(pat.patternAnswer);
  }
});

test('stepTourMoments drives Car Wash spray, pauses for Bridge Count 1..5, and completes Pattern Train', () => {
  const waypoints = Array.from({ length: 8 }, (_, i) => ({ x: i * 32, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'shapes',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    seed: 77,
    seq: 2,
  });
  let state = createTourMomentsRuntimeState(plan);

  const wash = plan.moments.find((m) => m.kind === 'car_wash')!;
  let r = stepTourMoments(plan, state, { x: wash.x, z: wash.z }, wash.distAlongTour, 0.2);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'wash_enter'));
  assert.ok(r.speedMult < 0.5, 'car wash gently slows down the vehicle');
  assert.ok(r.washWiggle > 0);
  assert.equal(r.hud?.kind, 'car_wash');

  const bridge = plan.moments.find((m) => m.kind === 'bridge_count')!;
  const droppedCounts: number[] = [];
  let bridgeReady = false;
  for (let i = 0; i < 40; i++) {
    r = stepTourMoments(plan, state, { x: bridge.x - 4, z: bridge.z }, bridge.distAlongTour - 4, 0.2);
    state = r.state;
    for (const ev of r.events) {
      if (ev.type === 'bridge_plank_drop') droppedCounts.push(ev.count);
      if (ev.type === 'bridge_ready') bridgeReady = true;
    }
    if (bridgeReady) break;
    assert.equal(r.speedMult, 0, 'vehicle waits calmly while bridge planks are counted and dropped');
  }
  assert.deepEqual(droppedCounts, Array.from({ length: BRIDGE_PLANK_COUNT }, (_, i) => i + 1));
  assert.equal(bridgeReady, true);
  assert.ok(r.speedMult > 0, 'vehicle resumes smoothly once bridge gate lifts');

  const pattern = plan.moments.find((m) => m.kind === 'pattern_train')!;
  r = stepTourMoments(plan, state, { x: pattern.x - pattern.approachRadiusM + 1, z: pattern.z }, pattern.distAlongTour - 10, 0.2);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'pattern_prompt'));
  assert.equal(r.hud?.patternRevealed, false);

  r = stepTourMoments(plan, state, { x: pattern.x, z: pattern.z }, pattern.distAlongTour, 0.2);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'pattern_correct'));
  assert.equal(r.hud?.patternRevealed, true);
});
