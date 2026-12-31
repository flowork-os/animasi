import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  rerollTourMomentsForLoop,
  stepTourMoments,
} from './index.ts';

test('stepTourMoments drives crane_drop, pit_stop_refuel, and tunnel_surprise cleanly', () => {
  const waypoints = Array.from({ length: 12 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'TIGA', wordIndex: 0, wordTotal: 1, interludeSegmentIndex: 2, interludeKinds: ['crane_drop', 'pit_stop_refuel', 'tunnel_surprise'] },
    ],
    seed: 515,
    seq: 1,
  });

  // 1. crane_drop counts down 3..1 then lands block and resumes driving
  let st = createTourMomentsRuntimeState(plan);
  const crane = plan.moments.find((m) => m.kind === 'crane_drop')!;
  const ticks: number[] = [];
  let landed = false;
  for (let i = 0; i < 30; i += 1) {
    const r = stepTourMoments(plan, st, { x: crane.x, z: crane.z }, crane.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'crane_drop_tick') ticks.push(ev.value);
      if (ev.type === 'crane_drop_land') landed = true;
    }
    if (landed) {
      assert.ok(r.speedMult > 1);
      break;
    }
    assert.equal(r.speedMult, 0);
  }
  assert.deepEqual(ticks, [3, 2, 1]);
  assert.equal(landed, true);

  // 2. pit_stop_refuel runs 3 service steps (Ban, Energi, Turbo) then turbo boosts
  st = createTourMomentsRuntimeState(plan);
  const pit = plan.moments.find((m) => m.kind === 'pit_stop_refuel')!;
  const steps: number[] = [];
  let pitReady = false;
  for (let i = 0; i < 30; i += 1) {
    const r = stepTourMoments(plan, st, { x: pit.x, z: pit.z }, pit.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'pit_stop_step') steps.push(ev.count);
      if (ev.type === 'pit_stop_ready') pitReady = true;
    }
    if (pitReady) {
      assert.ok(r.speedMult >= 1.3);
      break;
    }
    assert.equal(r.speedMult, 0);
  }
  assert.deepEqual(steps, [1, 2, 3]);
  assert.equal(pitReady, true);

  // 3. tunnel_surprise slows inside then emits tunnel_reveal with surprise color
  st = createTourMomentsRuntimeState(plan);
  const tunnel = plan.moments.find((m) => m.kind === 'tunnel_surprise')!;
  assert.ok(tunnel.colorHex, 'tunnel_surprise must assign a surprise color');
  let revealedHex: string | null = null;
  for (let i = 0; i < 25; i += 1) {
    const r = stepTourMoments(plan, st, { x: tunnel.x, z: tunnel.z }, tunnel.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'tunnel_reveal') revealedHex = ev.colorHex;
    }
    if (revealedHex) break;
    assert.ok(r.speedMult < 0.6);
  }
  assert.equal(revealedHex, tunnel.colorHex);

  // 4. loop reroll refreshes tunnel_surprise color away from previous lap
  const nextLap = rerollTourMomentsForLoop(plan, 1, { currentColorHex: tunnel.colorHex });
  const nextTunnel = nextLap.moments.find((m) => m.kind === 'tunnel_surprise')!;
  assert.ok(nextTunnel.colorHex);
  assert.notEqual(nextTunnel.colorHex!.toLowerCase(), tunnel.colorHex!.toLowerCase());
});
