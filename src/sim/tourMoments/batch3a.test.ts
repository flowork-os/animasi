import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  stepTourMoments,
} from './index.ts';

test('stepTourMoments drives mystery_box_smash, spot_the_impostor, and drive_thru_order cleanly', () => {
  const waypoints = Array.from({ length: 12 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'TOP', wordIndex: 0, wordTotal: 1, interludeSegmentIndex: 2, interludeKinds: ['mystery_box_smash', 'spot_the_impostor', 'drive_thru_order'] },
    ],
    seed: 707,
    seq: 1,
  });

  // 1. mystery_box_smash has 3 boxes with 1 winning box and smashes to reveal reward emoji
  let st = createTourMomentsRuntimeState(plan);
  const mbox = plan.moments.find((m) => m.kind === 'mystery_box_smash')!;
  assert.equal(mbox.choices?.length, 3);
  assert.equal(mbox.choices?.filter((c) => c.isCorrect).length, 1);
  let smashedEmoji: string | null = null;
  for (let i = 0; i < 20; i += 1) {
    const r = stepTourMoments(plan, st, { x: mbox.x, z: mbox.z }, mbox.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'mystery_box_smash') smashedEmoji = ev.rewardEmoji;
    }
    if (smashedEmoji) break;
  }
  assert.ok(smashedEmoji, 'mystery_box_smash should emit reward emoji');

  // 2. spot_the_impostor has 4 choices (3 same, 1 odd), counts down 3..1, then reveals odd one
  st = createTourMomentsRuntimeState(plan);
  const imp = plan.moments.find((m) => m.kind === 'spot_the_impostor')!;
  assert.equal(imp.choices?.length, 4);
  assert.equal(imp.choices?.filter((c) => c.isCorrect).length, 1);
  const ticks: number[] = [];
  let impRevealed = false;
  for (let i = 0; i < 30; i += 1) {
    const r = stepTourMoments(plan, st, { x: imp.x, z: imp.z }, imp.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'impostor_tick') ticks.push(ev.value);
      if (ev.type === 'impostor_reveal') impRevealed = true;
    }
    if (impRevealed) break;
    assert.equal(r.speedMult, 0);
  }
  assert.deepEqual(ticks, [3, 2, 1]);
  assert.equal(impRevealed, true);

  // 3. drive_thru_order counts 1..3 items then opens order ready boost
  st = createTourMomentsRuntimeState(plan);
  const dtOrder = plan.moments.find((m) => m.kind === 'drive_thru_order')!;
  const items: number[] = [];
  let dtReady = false;
  for (let i = 0; i < 30; i += 1) {
    const r = stepTourMoments(plan, st, { x: dtOrder.x, z: dtOrder.z }, dtOrder.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'drive_thru_item') items.push(ev.count);
      if (ev.type === 'drive_thru_ready') dtReady = true;
    }
    if (dtReady) {
      assert.ok(r.speedMult > 1);
      break;
    }
    assert.equal(r.speedMult, 0);
  }
  assert.deepEqual(items, [1, 2, 3]);
  assert.equal(dtReady, true);
});
