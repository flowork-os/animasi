import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSqueezeGateHudSnapshot,
  buildSqueezeGatePlan,
  createSqueezeGateState,
  evaluateGateFit,
  stepSqueezeGateState,
} from './index.ts';

test('evaluateGateFit checks both width and height clearance margins', () => {
  assert.deepEqual(
    evaluateGateFit({ widthM: 2.1, heightM: 1.4 }, 2.6, 2.4),
    { pass: true, failReason: 'none', clearanceM: 0.5 },
  );
  assert.equal(
    evaluateGateFit({ widthM: 2.9, heightM: 1.4 }, 2.6, 2.4).failReason,
    'too_wide',
  );
  assert.equal(
    evaluateGateFit({ widthM: 2.1, heightM: 3.1 }, 2.6, 2.4).failReason,
    'too_tall',
  );
});

test('buildSqueezeGatePlan is deterministic per seed and has 3-choice Wasiat hook', () => {
  const a = buildSqueezeGatePlan({ seed: 42, mapId: 'mega_ramp', lang: 'id', style: 'mixed', vehicleCount: 6 });
  const b = buildSqueezeGatePlan({ seed: 42, mapId: 'mega_ramp', lang: 'id', style: 'mixed', vehicleCount: 6 });
  assert.deepEqual(a, b);
  assert.equal(a.contenders.length, 6);
  assert.equal(a.guessPrompt.choices.length, 3);
  assert.equal(a.guessPrompt.choices[0].action, 'like');
  assert.equal(a.guessPrompt.choices[1].action, 'subscribe');
  assert.equal(a.guessPrompt.choices[2].action, 'comment');
  assert.ok(a.contenders.some((c) => c.expectedPass));
  assert.ok(a.contenders.some((c) => !c.expectedPass));
});

test('stepSqueezeGateState transitions intro -> countdown -> pass/bonk -> finale -> done', () => {
  const plan = buildSqueezeGatePlan({ seed: 101, mapId: 'darat', lang: 'id', style: 'mixed', vehicleCount: 4 });
  let state = createSqueezeGateState(plan);
  const seen = new Set<string>([state.phase]);
  const eventTypes = new Set<string>();

  for (let i = 0; i < 60 * 35; i++) {
    const res = stepSqueezeGateState(state, plan, 1 / 60);
    state = res.state;
    seen.add(state.phase);
    for (const ev of res.events) eventTypes.add(ev.type);
    if (state.phase === 'done') break;
  }

  assert.equal(state.phase, 'done');
  assert.ok(seen.has('intro_guess'));
  assert.ok(seen.has('countdown'));
  assert.ok(seen.has('approach'));
  assert.ok(seen.has('pass'));
  assert.ok(seen.has('bonk_slowmo'));
  assert.ok(seen.has('finale'));
  assert.ok(eventTypes.has('countdown_tick'));
  assert.ok(eventTypes.has('gate_pass'));
  assert.ok(eventTypes.has('gate_bonk'));
  assert.ok(eventTypes.has('finale_start'));
  assert.equal(state.passCount + state.failCount, plan.contenders.length);

  const hud = buildSqueezeGateHudSnapshot(plan, state);
  assert.ok(hud.endCta !== null);
  assert.equal(hud.guessPrompt, null);
  assert.equal(hud.checklist.length, plan.contenders.length);
});
