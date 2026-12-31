import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  stepTourMoments,
} from './index.ts';

test('stepTourMoments drives all 3 Batch 3b plugins (hide_and_seek_peek, size_gate, ball_pit_drop)', () => {
  const waypoints = Array.from({ length: 12 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'PETA', wordIndex: 0, wordTotal: 1, interludeSegmentIndex: 3, interludeKinds: ['hide_and_seek_peek', 'size_gate', 'ball_pit_drop'] },
    ],
    seed: 551,
    seq: 4,
  });

  // 1. hide_and_seek_peek has 3 spots, 1 hidden critter, pauses with 3-2-1 countdown, then reveals
  const peek = plan.moments.find((m) => m.kind === 'hide_and_seek_peek')!;
  assert.equal(peek.choices?.length, 3);
  assert.equal(peek.choices?.filter((c) => c.isCorrect).length, 1);
  assert.ok(peek.targetEmoji);

  let st = createTourMomentsRuntimeState(plan);
  let r = stepTourMoments(plan, st, { x: peek.x, z: peek.z }, peek.distAlongTour, 0.1);
  st = r.state;
  assert.ok(r.events.some((e) => e.type === 'peek_start'));
  assert.equal(r.speedMult, 0);

  const ticks: number[] = [];
  let revealed = false;
  for (let i = 0; i < 30; i += 1) {
    r = stepTourMoments(plan, st, { x: peek.x, z: peek.z }, peek.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'peek_tick') ticks.push(ev.value);
      if (ev.type === 'peek_reveal') revealed = true;
    }
    if (revealed) break;
  }
  assert.deepEqual(ticks, [3, 2, 1]);
  assert.equal(revealed, true);
  assert.equal(r.hud?.phase, 'peek_reveal');

  // 2. size_gate offers 3 arches (Small/Medium/Big) with 1 fitting gate and emits prompt -> pass
  const size = plan.moments.find((m) => m.kind === 'size_gate')!;
  assert.equal(size.choices?.length, 3);
  assert.equal(size.choices?.filter((c) => c.isCorrect).length, 1);
  st = createTourMomentsRuntimeState(plan);
  r = stepTourMoments(plan, st, { x: size.x + 8, z: size.z }, size.distAlongTour + 8, 0.1);
  st = r.state;
  assert.ok(r.events.some((e) => e.type === 'size_gate_prompt'));
  assert.ok(r.speedMult < 1);

  let passed = false;
  for (let i = 0; i < 20; i += 1) {
    r = stepTourMoments(plan, st, { x: size.x, z: size.z }, size.distAlongTour, 0.2);
    st = r.state;
    if (r.events.some((e) => e.type === 'size_gate_pass')) { passed = true; break; }
  }
  assert.equal(passed, true);
  assert.equal(r.hud?.phase, 'size_done');

  // 3. ball_pit_drop slows vehicle on entry, names splash color, and emits ball_pit_exit
  const ball = plan.moments.find((m) => m.kind === 'ball_pit_drop')!;
  assert.ok(ball.colorHex && ball.colorNameId && ball.colorNameEn);
  st = createTourMomentsRuntimeState(plan);
  r = stepTourMoments(plan, st, { x: ball.x, z: ball.z }, ball.distAlongTour, 0.2);
  st = r.state;
  assert.ok(r.events.some((e) => e.type === 'ball_pit_enter'));
  assert.ok(r.speedMult < 0.7);

  let exited = false;
  for (let i = 0; i < 20; i += 1) {
    r = stepTourMoments(plan, st, { x: ball.x, z: ball.z }, ball.distAlongTour, 0.2);
    st = r.state;
    if (r.events.some((e) => e.type === 'ball_pit_exit')) { exited = true; break; }
  }
  assert.equal(exited, true);
});
