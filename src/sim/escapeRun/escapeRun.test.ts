import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEscapeRunHudSnapshot,
  buildEscapeRunPlan,
  createEscapeRunState,
  stepEscapeRun,
} from './index.ts';

test('buildEscapeRunPlan generates 3 deterministic racers with ramp, trampoline, and barrel hazards', () => {
  const p1 = buildEscapeRunPlan({ seed: 2026, mapId: 'mega_ramp', heroAssetId: 'supercar_svj', chaserKind: 'physics_ball', lang: 'id', durationSec: 40 });
  const p2 = buildEscapeRunPlan({ seed: 2026, mapId: 'mega_ramp', heroAssetId: 'supercar_svj', chaserKind: 'physics_ball', lang: 'id', durationSec: 40 });
  assert.deepEqual(p1, p2);
  assert.equal(p1.racers.length, 3);
  assert.equal(p1.racers[0].assetId, 'supercar_svj');
  assert.equal(p1.racers[0].isHero, true);
  assert.equal(p1.chaserKind, 'physics_ball');
  assert.ok(p1.hazards.some((h) => h.kind === 'ramp'));
  assert.ok(p1.hazards.some((h) => h.kind === 'trampoline'));
  assert.ok(p1.hazards.some((h) => h.kind === 'barrel_pack'));
  assert.ok(p1.hazards.some((h) => h.kind === 'ring_gate'));
  assert.ok(p1.hazards.some((h) => h.kind === 'wobble_bridge'));
});

test('stepEscapeRun transitions intro_guess -> countdown -> running -> finale with engagement prompts', () => {
  const plan = buildEscapeRunPlan({ seed: 77, mapId: 'padang', chaserKind: 'boulder', durationSec: 30 });
  let state = createEscapeRunState(plan);
  assert.equal(state.phase, 'intro_guess');
  const introHud = buildEscapeRunHudSnapshot(plan, state);
  assert.equal(introHud.guessPrompt?.choices.length, 3);
  assert.deepEqual(introHud.guessPrompt?.choices.map((c) => c.action), ['like', 'subscribe', 'comment']);
  assert.ok(state.chaser.z >= -16, `chaser should start close behind cars, got ${state.chaser.z}`);
  const seen = new Set<string>();
  let maxGap = 0;
  for (let i = 0; i < 1900; i++) {
    const out = stepEscapeRun(state, plan, 1 / 60);
    state = out.state;
    for (const ev of out.events) seen.add(ev.type);
    const running = state.racers.filter((r) => r.status === 'running');
    if (running.length > 0 && state.phase === 'running') {
      maxGap = Math.max(maxGap, Math.min(...running.map((r) => r.z)) - state.chaser.z);
    }
    if (state.phase === 'finale') break;
  }
  assert.ok(maxGap <= 28, `expected tight chaser rubber-band gap <= 28m, got ${maxGap}`);
  assert.ok(seen.has('countdown_tick'));
  assert.ok(seen.has('escape_start'));
  assert.ok(seen.has('escape_finish'));
  assert.equal(state.phase, 'finale');
  const hud = buildEscapeRunHudSnapshot(plan, state);
  assert.equal(hud.countdownValue, 0);
  assert.equal(hud.standings.length, 3);
  assert.ok(hud.endCta !== null && /subscribe/i.test(hud.endCta.subline));
});

test('chaser catching a racer triggers slow-mo and marks racer crushed', () => {
  const plan = buildEscapeRunPlan({ seed: 42, mapId: 'padang', chaserKind: 'boulder', durationSec: 30 });
  let state = createEscapeRunState(plan);
  state.phase = 'running';
  state.countdownLeft = 0;
  state.racers[0].z = 40;
  state.racers[1].z = 12;
  state.racers[2].z = 42;
  state.chaser.z = 8.5;
  state.chaser.speed = 32;

  const { state: next, events } = stepEscapeRun(state, plan, 1 / 60);
  assert.equal(next.racers[1].status, 'crushed');
  assert.equal(next.phase, 'slowmo');
  assert.equal(next.timeScale, 0.35);
  assert.ok(events.some((e) => e.type === 'racer_crushed' && e.slotIndex === 1));
});

test('ring_gate boosts racer speed and barrel_pack slows racer down', () => {
  const plan = buildEscapeRunPlan({ seed: 9, mapId: 'padang', chaserKind: 'physics_ball', durationSec: 30 });
  const ring = plan.hazards.find((h) => h.kind === 'ring_gate')!;
  const barrel = plan.hazards.find((h) => h.kind === 'barrel_pack')!;
  assert.ok(ring && barrel);

  const s1 = createEscapeRunState(plan);
  s1.phase = 'running';
  s1.racers[0].x = ring.laneOffset;
  s1.racers[0].z = ring.z;
  s1.racers[0].speed = 30;
  const r1 = stepEscapeRun(s1, plan, 1 / 60);
  assert.ok(r1.state.racers[0].boostTimer > 0);
  assert.ok(r1.events.some((e) => e.type === 'ring_boost'));

  const s2 = createEscapeRunState(plan);
  s2.phase = 'running';
  s2.racers[0].x = barrel.laneOffset;
  s2.racers[0].z = barrel.z;
  s2.racers[0].speed = 30;
  const r2 = stepEscapeRun(s2, plan, 1 / 60);
  assert.ok(r2.state.racers[0].speed < 25);
  assert.ok(r2.events.some((e) => e.type === 'barrel_hit'));
});
