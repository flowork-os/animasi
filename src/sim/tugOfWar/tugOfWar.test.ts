import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTugHudSnapshot,
  buildTugPlan,
  createTugState,
  stepTugState,
  TUG_VEHICLE_ROSTER,
} from './index.ts';

test('buildTugPlan creates 1v1 duel and 8-contender knockout bracket deterministically', () => {
  assert.ok(TUG_VEHICLE_ROSTER.length >= 10);
  const duel = buildTugPlan({ seed: 42, format: 'duel', heroAssetId: 'tank_abrams', rivalAssetId: 'monster_truck' });
  assert.equal(duel.contenders.length, 2);
  assert.equal(duel.matches.length, 1);
  assert.equal(duel.contenders[0].assetId, 'tank_abrams');
  assert.equal(duel.contenders[1].assetId, 'monster_truck');

  const tour = buildTugPlan({ seed: 99, format: 'tournament', heroAssetId: 'monster_truck' });
  assert.equal(tour.contenders.length, 8);
  assert.equal(tour.matches.length, 7);
  assert.equal(tour.matches[6].stage, 'final');
});

test('stepTugState runs 1v1 duel from intro_guess through countdown, clash, KO slow-mo, and champion', () => {
  const plan = buildTugPlan({ seed: 777, format: 'duel', clashStyle: 'tug', heroAssetId: 'tank_abrams', rivalAssetId: 'dump_truck' });
  let state = createTugState(plan);
  assert.equal(state.phase, 'intro_guess');
  const introHud = buildTugHudSnapshot(plan, state);
  assert.equal(introHud.guessPrompt?.choices.length, 2);
  assert.equal(introHud.guessPrompt?.choices[0].action, 'comment');
  assert.equal(introHud.guessPrompt?.choices[1].action, 'like');
  const seen = new Set<string>([state.phase]);
  for (let i = 0; i < 60 * 40; i++) {
    const res = stepTugState(state, plan, 1 / 60);
    state = res.state;
    seen.add(state.phase);
    if (state.phase === 'champion') break;
  }
  assert.ok(seen.has('intro_guess'));
  assert.ok(seen.has('countdown'));
  assert.ok(seen.has('clashing'));
  assert.ok(seen.has('ko_slowmo'));
  assert.equal(state.phase, 'champion');
  assert.ok(state.championIdx === 0 || state.championIdx === 1);

  const hud = buildTugHudSnapshot(plan, state);
  assert.ok(hud.championLabel !== null);
  assert.ok(hud.endCta !== null && /subscribe/i.test(hud.endCta.subline));
  assert.ok(hud.balance01 >= 0 && hud.balance01 <= 1);
});

test('tournament automatically advances QF -> SF -> Final -> Champion', () => {
  const plan = buildTugPlan({ seed: 1234, format: 'tournament', clashStyle: 'push', heroAssetId: 'tank_leopard' });
  let state = createTugState(plan);
  const stagesSeen = new Set<string>();
  for (let i = 0; i < 60 * 240; i++) {
    const res = stepTugState(state, plan, 1 / 60);
    state = res.state;
    stagesSeen.add(state.matches[state.matchCursor].stage);
    if (state.phase === 'champion') break;
  }
  assert.ok(stagesSeen.has('qf'));
  assert.ok(stagesSeen.has('sf'));
  assert.ok(stagesSeen.has('final'));
  assert.equal(state.phase, 'champion');
  assert.equal(state.matches[6].winnerIdx, state.championIdx);
});

test('push mode uses short cliff bridge and drops losing vehicle into abyss', () => {
  const plan = buildTugPlan({ seed: 555, format: 'duel', clashStyle: 'push', heroAssetId: 'tank_abrams', rivalAssetId: 'dump_truck' });
  assert.equal(plan.bridgeLength, 29);
  let state = createTugState(plan);
  let sawCliffDrop = false;
  for (let i = 0; i < 60 * 45; i++) {
    const res = stepTugState(state, plan, 1 / 60);
    state = res.state;
    if (res.events.some((ev) => ev.type === 'cliff_drop')) sawCliffDrop = true;
    if (state.phase === 'champion' && i > 60 * 16) break;
  }
  const loser = state.lastWinnerSide === 'left' ? state.right : state.left;
  const winner = state.lastWinnerSide === 'left' ? state.left : state.right;
  assert.equal(state.phase, 'champion');
  assert.equal(sawCliffDrop, true);
  assert.equal(loser.falling, true);
  assert.ok(loser.y < -5, `expected loser.y < -5, got ${loser.y}`);
  assert.ok(Math.abs(loser.z) > plan.bridgeLength * 0.5);
  assert.equal(winner.falling, false);
  assert.equal(winner.y, 0);
});
