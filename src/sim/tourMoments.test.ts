import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPresetObjects } from './catalog.ts';
import { buildAutoTourWaypoints } from './edu/quiz.ts';
import {
  BRIDGE_PLANK_COUNT,
  WORD_COMPLETE_HOLD_SEC,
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

test('buildAutoTourWaypoints creates multi-word JERUK,BUNGA,KOPI routes with repeating interludes and letter waypoints', () => {
  const objects = buildPresetObjects('sunny_playground');
  const res = buildAutoTourWaypoints(objects, 'az', { x: 0, z: 0 }, 'JERUK,BUNGA,KOPI');
  assert.deepEqual(res.customWords, ['JERUK', 'BUNGA', 'KOPI']);
  assert.equal(res.wordRoutes?.length, 3);
  assert.equal(res.letterWaypoints?.length, 14);
  assert.deepEqual(res.letterWaypoints?.map((l) => l.letter).join(''), 'JERUKBUNGAKOPI');

  // Word 0 (even): word_complete -> car_wash -> bridge_count
  assert.deepEqual(res.wordRoutes![0].interludeKinds, ['word_complete', 'car_wash', 'bridge_count']);
  // Word 1 (odd): word_complete -> bridge_count -> car_wash
  assert.deepEqual(res.wordRoutes![1].interludeKinds, ['word_complete', 'bridge_count', 'car_wash']);
  // Word 2 (last): word_complete -> car_wash -> bridge_count -> pattern_train
  assert.deepEqual(res.wordRoutes![2].interludeKinds, ['word_complete', 'car_wash', 'bridge_count', 'pattern_train']);
});

test('buildTourMomentsPlan embeds word_complete + alternating interludes strictly in ascending order for multi-word custom A-Z', () => {
  const objects = buildPresetObjects('sunny_playground');
  const res = buildAutoTourWaypoints(objects, 'az', { x: 0, z: 0 }, 'JERUK,BUNGA,KOPI');
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints: res.waypoints,
    customAzInput: 'JERUK,BUNGA,KOPI',
    customWords: res.customWords,
    wordRoutes: res.wordRoutes,
    letterWaypoints: res.letterWaypoints,
    loopClosed: true,
    seed: 99,
    seq: 1,
  });

  // 3 + 3 + 4 = 10 moments
  assert.equal(plan.moments.length, 10);
  assert.deepEqual(
    plan.moments.map((m) => m.kind),
    [
      'word_complete', 'car_wash', 'bridge_count',
      'word_complete', 'bridge_count', 'car_wash',
      'word_complete', 'car_wash', 'bridge_count', 'pattern_train',
    ],
  );
  assert.deepEqual(
    plan.moments.filter((m) => m.kind === 'word_complete').map((m) => m.wordLabel),
    ['JERUK', 'BUNGA', 'KOPI'],
  );
  for (let i = 1; i < plan.moments.length; i++) {
    assert.ok(plan.moments[i].distAlongTour >= plan.moments[i - 1].distAlongTour);
  }
  assert.equal(plan.letterCheckpoints?.length, 14);
});

test('buildTourMomentsPlan triggers rotating creative scenes every N objects on non-custom A-Z (4) and Shape Tour (3)', () => {
  const azWaypoints = Array.from({ length: 26 }, (_, i) => ({ x: i * 24, y: 0, z: (i % 2) * 14 }));
  const azPlan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints: azWaypoints,
    triggerEveryNObjects: 4,
    seed: 101,
    seq: 1,
  });
  assert.equal(azPlan.triggerEveryNObjects, 4);
  assert.equal(azPlan.moments.length, 6);
  assert.deepEqual(
    azPlan.moments.map((m) => m.kind),
    ['car_wash', 'bridge_count', 'pattern_train', 'car_wash', 'bridge_count', 'pattern_train'],
  );

  const shapeWaypoints = Array.from({ length: 10 }, (_, i) => ({ x: i * 28, y: 0, z: (i % 2) * 12 }));
  const shapePlan = buildTourMomentsPlan({
    kind: 'shapes',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints: shapeWaypoints,
    triggerEveryNObjects: 3,
    seed: 202,
    seq: 2,
  });
  assert.equal(shapePlan.triggerEveryNObjects, 3);
  assert.equal(shapePlan.moments.length, 3);
  assert.deepEqual(shapePlan.moments.map((m) => m.kind), ['car_wash', 'bridge_count', 'pattern_train']);
});

test('buildTourMomentsPlan embeds Car Wash, Bridge Count, and Pattern Train ON short route segments as fallback', () => {
  const waypoints = Array.from({ length: 3 }, (_, i) => ({ x: i * 40, y: 0, z: (i % 2) * 24 }));
  const plan = buildTourMomentsPlan({
    kind: 'shapes',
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
    const b = waypoints[(m.segmentIndex + 1) % waypoints.length];
    const expectedRot = Math.atan2(-(b.x - a.x), -(b.z - a.z));
    assert.ok(Math.abs(m.rotY - expectedRot) < 1e-6);
    const cross = Math.abs((b.x - a.x) * (m.z - a.z) - (b.z - a.z) * (m.x - a.x));
    assert.ok(cross < 1e-3);
  }
});

test('stepTourMoments emits letter_checkpoint, pauses on word_complete, and resets cleanly on loop wrap', () => {
  const waypoints = [
    { x: 0, y: 0, z: 0 },
    { x: 30, y: 0, z: 0 },
    { x: 90, y: 0, z: 0 },
  ];
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'JERUK', wordIndex: 0, wordTotal: 1, interludeSegmentIndex: 1, interludeKinds: ['word_complete', 'car_wash', 'bridge_count'] },
    ],
    letterWaypoints: [
      { waypointIndex: 0, letter: 'J', wordLabel: 'JERUK', wordIndex: 0 },
      { waypointIndex: 1, letter: 'E', wordLabel: 'JERUK', wordIndex: 0 },
    ],
    loopClosed: true,
    seed: 7,
    seq: 1,
  });

  let state = createTourMomentsRuntimeState(plan);
  // 1) Letter checkpoint fires once
  let r = stepTourMoments(plan, state, { x: 0, z: 0 }, 0, 0.1);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'letter_checkpoint' && e.checkpoint.letter === 'J'));

  // 2) Word complete pauses vehicle with center subtitle
  const wc = plan.moments.find((m) => m.kind === 'word_complete')!;
  r = stepTourMoments(plan, state, { x: wc.x, z: wc.z }, wc.distAlongTour, 0.2);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'word_complete' && e.word === 'JERUK'));
  assert.equal(r.speedMult, 0);
  assert.equal(r.hud?.kind, 'word_complete');
  assert.equal(r.hud?.wordLabel, 'JERUK');

  // Advance past hold duration
  const steps = Math.ceil(WORD_COMPLETE_HOLD_SEC / 0.2) + 1;
  for (let i = 0; i < steps; i++) {
    r = stepTourMoments(plan, state, { x: wc.x, z: wc.z }, wc.distAlongTour, 0.2);
    state = r.state;
  }
  assert.equal(state.entries[wc.id].completed, true);
  assert.ok(r.speedMult > 0);

  // 3) Loop wrap: monotonic tourDist > totalTourDist resets all moments & spoken letters
  const nextLoopDist = plan.totalTourDist + 0.5;
  r = stepTourMoments(plan, state, { x: 0, z: 0 }, nextLoopDist, 0.1);
  state = r.state;
  assert.equal(state.loopCount, 1);
  assert.equal(state.entries[wc.id].completed, false);
  assert.ok(r.events.some((e) => e.type === 'letter_checkpoint' && e.checkpoint.letter === 'J'));
});

test('stepTourMoments drives Car Wash spray, pauses for Bridge Count 1..5, and completes Pattern Train', () => {
  const waypoints = Array.from({ length: 10 }, (_, i) => ({ x: i * 32, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'shapes',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    triggerEveryNObjects: 3,
    seed: 77,
    seq: 2,
  });
  let state = createTourMomentsRuntimeState(plan);

  const wash = plan.moments.find((m) => m.kind === 'car_wash')!;
  let r = stepTourMoments(plan, state, { x: wash.x, z: wash.z }, wash.distAlongTour, 0.2);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'wash_enter'));
  assert.ok(r.speedMult < 0.5);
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
    assert.equal(r.speedMult, 0);
  }
  assert.deepEqual(droppedCounts, Array.from({ length: BRIDGE_PLANK_COUNT }, (_, i) => i + 1));
  assert.equal(bridgeReady, true);
  assert.ok(r.speedMult > 0);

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
