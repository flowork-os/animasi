import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFragileBridgeHudSnapshot,
  buildFragileBridgePlan,
  createFragileBridgeState,
  stepFragileBridgeState,
} from './index.ts';

test('buildFragileBridgePlan creates deterministic 3-contender lineup with vehicle artwork IDs and 1 survivor', () => {
  const a = buildFragileBridgePlan({ seed: 777, mapId: 'laut', lang: 'id', surfaceKind: 'water' });
  const b = buildFragileBridgePlan({ seed: 777, mapId: 'laut', lang: 'id', surfaceKind: 'water' });
  assert.deepEqual(a, b);
  assert.equal(a.contenders.length, 3);
  assert.equal(a.guessPrompt.choices.length, 3);
  for (const ch of a.guessPrompt.choices) {
    assert.ok(ch.assetId, 'each hook choice must carry assetId for vehicle illustration');
  }
  assert.equal(a.contenders.filter((c) => c.survives).length, 1);
  assert.equal(a.contenders.filter((c) => !c.survives).length, 2);
});

test('stepFragileBridgeState completes intro -> 3-2-1 -> crossing/splash/wash -> finale -> done', () => {
  const plan = buildFragileBridgePlan({ seed: 42, mapId: 'pesisir', lang: 'id', surfaceKind: 'mud' });
  let st = createFragileBridgeState(plan);
  const seenPhases = new Set<string>([st.phase]);
  let sawCrack = false;
  let sawBreak = false;
  let sawSplash = false;
  let sawWash = false;
  let sawFinale = false;

  for (let i = 0; i < 1600; i += 1) {
    const res = stepFragileBridgeState(st, plan, 1 / 30);
    st = res.state;
    seenPhases.add(st.phase);
    for (const ev of res.events) {
      if (ev.type === 'plank_crack') sawCrack = true;
      if (ev.type === 'plank_break') sawBreak = true;
      if (ev.type === 'splash_fall') sawSplash = true;
      if (ev.type === 'wash_enter') sawWash = true;
      if (ev.type === 'finale_start') sawFinale = true;
    }
    if (st.phase === 'done') break;
  }

  assert.ok(seenPhases.has('countdown'));
  assert.ok(seenPhases.has('crossing'));
  assert.ok(sawCrack, 'bridge planks should crack');
  assert.ok(sawBreak, 'bridge planks should break');
  assert.ok(sawSplash, 'heavy contenders should splash into mud/water');
  assert.ok(sawWash, 'survivor should enter foam car wash');
  assert.ok(sawFinale, 'episode must emit finale_start');
  assert.equal(st.phase, 'done');

  const hud = buildFragileBridgeHudSnapshot(plan, st);
  assert.equal(hud.passCount, 1);
  assert.equal(hud.splashCount, 2);
  assert.ok(hud.endCta, 'ending CTA must be shown on done/finale');
});
