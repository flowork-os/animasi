import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  stepTourMoments,
} from './index.ts';

test('stepTourMoments drives all 5 final Batch 3d plugins cleanly', () => {
  const waypoints = Array.from({ length: 14 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'ROKET', wordIndex: 0, wordTotal: 2, interludeSegmentIndex: 3, interludeKinds: ['magnet_collect', 'falling_boulder_dodge', 'rocket_countdown'] },
      { word: 'PAKET', wordIndex: 1, wordTotal: 2, interludeSegmentIndex: 8, interludeKinds: ['delivery_dropoff', 'billboard_flythrough'] },
    ],
    seed: 909,
    seq: 6,
  });

  // 1. magnet_collect pulls 1..5 stars
  const mag = plan.moments.find((m) => m.kind === 'magnet_collect')!;
  let st = createTourMomentsRuntimeState(plan);
  const pulls: number[] = [];
  let magDone = false;
  for (let i = 0; i < 35; i += 1) {
    const r = stepTourMoments(plan, st, { x: mag.x, z: mag.z }, mag.distAlongTour, 0.15);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'magnet_pull') pulls.push(ev.count);
      if (ev.type === 'magnet_done') magDone = true;
    }
    if (magDone) break;
  }
  assert.deepEqual(pulls, [1, 2, 3, 4, 5]);
  assert.equal(magDone, true);

  // 2. falling_boulder_dodge slows + wiggles sideways + emits boulder_dodged
  const boulder = plan.moments.find((m) => m.kind === 'falling_boulder_dodge')!;
  st = createTourMomentsRuntimeState(plan);
  let dodged = false;
  let wiggled = false;
  for (let i = 0; i < 20; i += 1) {
    const r = stepTourMoments(plan, st, { x: boulder.x, z: boulder.z }, boulder.distAlongTour, 0.18);
    st = r.state;
    if (r.washWiggle > 0.2) wiggled = true;
    if (r.events.some((e) => e.type === 'boulder_dodged')) { dodged = true; break; }
  }
  assert.equal(wiggled, true);
  assert.equal(dodged, true);

  // 3. rocket_countdown counts 5..1 while stopped then launches
  const rocket = plan.moments.find((m) => m.kind === 'rocket_countdown')!;
  st = createTourMomentsRuntimeState(plan);
  const ticks: number[] = [];
  let launched = false;
  for (let i = 0; i < 35; i += 1) {
    const r = stepTourMoments(plan, st, { x: rocket.x, z: rocket.z }, rocket.distAlongTour, 0.18);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'rocket_tick') ticks.push(ev.value);
      if (ev.type === 'rocket_launch') launched = true;
    }
    if (launched) break;
    assert.equal(r.speedMult, 0);
  }
  assert.deepEqual(ticks, [5, 4, 3, 2, 1]);
  assert.equal(launched, true);

  // 4. delivery_dropoff stops then completes
  const deliv = plan.moments.find((m) => m.kind === 'delivery_dropoff')!;
  st = createTourMomentsRuntimeState(plan);
  let delivered = false;
  for (let i = 0; i < 20; i += 1) {
    const r = stepTourMoments(plan, st, { x: deliv.x, z: deliv.z }, deliv.distAlongTour, 0.18);
    st = r.state;
    if (r.events.some((e) => e.type === 'delivery_done')) { delivered = true; break; }
  }
  assert.equal(delivered, true);

  // 5. billboard_flythrough emits enter & exit
  const bill = plan.moments.find((m) => m.kind === 'billboard_flythrough')!;
  st = createTourMomentsRuntimeState(plan);
  let entered = false;
  let exited = false;
  for (let i = 0; i < 20; i += 1) {
    const r = stepTourMoments(plan, st, { x: bill.x, z: bill.z }, bill.distAlongTour, 0.18);
    st = r.state;
    if (r.events.some((e) => e.type === 'billboard_enter')) entered = true;
    if (r.events.some((e) => e.type === 'billboard_exit')) { exited = true; break; }
  }
  assert.equal(entered, true);
  assert.equal(exited, true);
});
