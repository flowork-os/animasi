import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  stepTourMoments,
} from './index.ts';

test('stepTourMoments drives Batch 3e squeeze_gate (3-2-1 -> pass), domino_chain (1..6 -> finale), and fragile_bridge (1..5 -> done)', () => {
  const waypoints = Array.from({ length: 12 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'UJI', wordIndex: 0, wordTotal: 3, interludeSegmentIndex: 2, interludeKinds: ['squeeze_gate'] },
      { word: 'SERU', wordIndex: 1, wordTotal: 3, interludeSegmentIndex: 6, interludeKinds: ['domino_chain'] },
      { word: 'AIR', wordIndex: 2, wordTotal: 3, interludeSegmentIndex: 9, interludeKinds: ['fragile_bridge'] },
    ],
    seed: 2027,
    seq: 7,
  });

  // 1. squeeze_gate stops for 3-2-1 anticipation then opens & passes
  const sqz = plan.moments.find((m) => m.kind === 'squeeze_gate')!;
  assert.ok(sqz, 'squeeze_gate moment must exist');
  let st = createTourMomentsRuntimeState(plan);
  const ticks: number[] = [];
  let passed = false;
  for (let i = 0; i < 30; i += 1) {
    const r = stepTourMoments(plan, st, { x: sqz.x, z: sqz.z }, sqz.distAlongTour, 0.15);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'squeeze_tick') ticks.push(ev.value);
      if (ev.type === 'squeeze_pass') passed = true;
    }
    if (passed) break;
    assert.equal(r.speedMult, 0, 'vehicle must hold still while squeeze_gate counts down');
  }
  assert.deepEqual(ticks, [3, 2, 1]);
  assert.equal(passed, true);

  // 2. domino_chain topples 1..6 sequentially and fires domino_finale
  const dom = plan.moments.find((m) => m.kind === 'domino_chain')!;
  assert.ok(dom, 'domino_chain moment must exist');
  st = createTourMomentsRuntimeState(plan);
  const topples: number[] = [];
  let finale = false;
  for (let i = 0; i < 35; i += 1) {
    const r = stepTourMoments(plan, st, { x: dom.x, z: dom.z }, dom.distAlongTour, 0.15);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'domino_topple') topples.push(ev.count);
      if (ev.type === 'domino_finale') finale = true;
    }
    if (finale) break;
  }
  assert.deepEqual(topples, [1, 2, 3, 4, 5, 6]);
  assert.equal(finale, true);

  // 3. fragile_bridge drops planks 1..5 sequentially and fires fragile_done
  const br = plan.moments.find((m) => m.kind === 'fragile_bridge')!;
  assert.ok(br, 'fragile_bridge moment must exist');
  st = createTourMomentsRuntimeState(plan);
  const planks: number[] = [];
  let brDone = false;
  for (let i = 0; i < 40; i += 1) {
    const r = stepTourMoments(plan, st, { x: br.x, z: br.z }, br.distAlongTour, 0.15);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'fragile_plank_drop') planks.push(ev.count);
      if (ev.type === 'fragile_done') brDone = true;
    }
    if (brDone) break;
  }
  assert.deepEqual(planks, [1, 2, 3, 4, 5]);
  assert.equal(brDone, true);
});
