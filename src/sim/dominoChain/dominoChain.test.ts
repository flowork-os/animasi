import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDominoHudSnapshot,
  buildDominoPlan,
  createDominoState,
  stepDominoState,
} from './index.ts';
import { computeDominoGantryPlacement } from './gantryPlacement.ts';

test('buildDominoPlan generates deterministic S-curve, spiral, and zigzag layouts', () => {
  for (const pattern of ['curve_s', 'spiral', 'zigzag'] as const) {
    const plan = buildDominoPlan({ seed: 101, pattern, dominoCount: 48, heroAssetId: 'supercar_svj' });
    assert.equal(plan.pattern, pattern);
    assert.equal(plan.blocks.length, 48);
    assert.equal(plan.finalePieces.length, 6);
    assert.ok(plan.blocks[plan.blocks.length - 1].triggerTimeSec > 3.0);
  }
});

test('stepDominoState runs countdown -> launch -> cascading -> finale_slowmo -> done', () => {
  const plan = buildDominoPlan({ seed: 7, pattern: 'curve_s', dominoCount: 40, lang: 'id' });
  let state = createDominoState(plan);
  const seen = new Set<string>();
  let boomCount = 0;

  for (let i = 0; i < 900; i++) {
    const stepped = stepDominoState(state, plan, 1 / 60);
    state = stepped.state;
    seen.add(state.phase);
    for (const ev of stepped.events) {
      if (ev.type === 'finale_boom') boomCount += 1;
    }
    if (state.phase === 'done') break;
  }

  assert.ok(seen.has('launch'));
  assert.ok(seen.has('cascading'));
  assert.ok(seen.has('finale_slowmo'));
  assert.equal(state.phase, 'done');
  assert.equal(boomCount, 1);
  assert.equal(state.fallenCount, plan.blocks.length);

  const hud = buildDominoHudSnapshot(plan, state);
  assert.equal(hud.progress01, 1);
  assert.equal(hud.fallenCount, 40);
});

test('computeDominoGantryPlacement keeps both legs outside track on all 3 patterns', () => {
  for (const pattern of ['curve_s', 'spiral', 'zigzag'] as const) {
    const plan = buildDominoPlan({ seed: 2026, pattern, dominoCount: 64, heroAssetId: 'supercar_svj' });
    const g = computeDominoGantryPlacement(plan);
    assert.ok(g.poleHalfSpan >= 6.5, `${pattern}: span too narrow (${g.poleHalfSpan})`);
    assert.ok(g.clearanceY >= 5.2, `${pattern}: clearance too low (${g.clearanceY})`);
    assert.ok(g.minObstacleDist >= 4.0, `${pattern}: gantry leg too close (${g.minObstacleDist}m)`);
    for (const b of plan.blocks) {
      const dL = Math.hypot(g.leftX - b.x, g.leftZ - b.z);
      const dR = Math.hypot(g.rightX - b.x, g.rightZ - b.z);
      assert.ok(dL >= 4.0, `${pattern}: left leg hits block ${b.index} (${dL.toFixed(2)}m)`);
      assert.ok(dR >= 4.0, `${pattern}: right leg hits block ${b.index} (${dR.toFixed(2)}m)`);
    }
  }
});
