import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  stepTourMoments,
} from './index.ts';

test('stepTourMoments drives all 3 Batch 3c plugins (drawbridge_boat, speed_bump_bounce, ice_slide_drift)', () => {
  const waypoints = Array.from({ length: 12 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'ES', wordIndex: 0, wordTotal: 1, interludeSegmentIndex: 3, interludeKinds: ['drawbridge_boat', 'speed_bump_bounce', 'ice_slide_drift'] },
    ],
    seed: 808,
    seq: 5,
  });

  // 1. drawbridge_boat stops, emits raise -> horn -> lower, then accelerates
  const draw = plan.moments.find((m) => m.kind === 'drawbridge_boat')!;
  let st = createTourMomentsRuntimeState(plan);
  let r = stepTourMoments(plan, st, { x: draw.x, z: draw.z }, draw.distAlongTour, 0.1);
  st = r.state;
  assert.ok(r.events.some((e) => e.type === 'drawbridge_raise'));
  assert.equal(r.speedMult, 0);

  let horned = false;
  let lowered = false;
  for (let i = 0; i < 25; i += 1) {
    r = stepTourMoments(plan, st, { x: draw.x, z: draw.z }, draw.distAlongTour, 0.2);
    st = r.state;
    if (r.events.some((e) => e.type === 'drawbridge_horn')) horned = true;
    if (r.events.some((e) => e.type === 'drawbridge_lower')) { lowered = true; break; }
  }
  assert.equal(horned, true);
  assert.equal(lowered, true);
  assert.ok(r.speedMult > 1);

  // 2. speed_bump_bounce bounces (jumpY > 0.8) and counts 1..N
  const bump = plan.moments.find((m) => m.kind === 'speed_bump_bounce')!;
  const total = bump.plankCount ?? 4;
  st = createTourMomentsRuntimeState(plan);
  const hops: number[] = [];
  let maxJump = 0;
  let bumpExited = false;
  for (let i = 0; i < 35; i += 1) {
    r = stepTourMoments(plan, st, { x: bump.x, z: bump.z }, bump.distAlongTour, 0.15);
    st = r.state;
    maxJump = Math.max(maxJump, r.jumpY);
    for (const ev of r.events) {
      if (ev.type === 'bump_hop') hops.push(ev.count);
      if (ev.type === 'bump_exit') bumpExited = true;
    }
    if (bumpExited) break;
  }
  assert.deepEqual(hops, Array.from({ length: total }, (_, i) => i + 1));
  assert.ok(maxJump > 0.8, `expected speed bump jumpY > 0.8, got ${maxJump}`);
  assert.equal(bumpExited, true);

  // 3. ice_slide_drift drifts (washWiggle > 0), emits strike -> exit
  const ice = plan.moments.find((m) => m.kind === 'ice_slide_drift')!;
  st = createTourMomentsRuntimeState(plan);
  let struck = false;
  let exited = false;
  let drifted = false;
  for (let i = 0; i < 20; i += 1) {
    r = stepTourMoments(plan, st, { x: ice.x, z: ice.z }, ice.distAlongTour, 0.18);
    st = r.state;
    if (r.washWiggle > 0.1) drifted = true;
    if (r.events.some((e) => e.type === 'ice_strike')) struck = true;
    if (r.events.some((e) => e.type === 'ice_exit')) { exited = true; break; }
  }
  assert.equal(drifted, true);
  assert.equal(struck, true);
  assert.equal(exited, true);
});
