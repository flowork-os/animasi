import test from 'node:test';
import assert from 'node:assert/strict';
import { getModeProfile } from './modeSandbox.ts';
import {
  buildConvoyOrderEpisodePlan,
  buildConvoyOrderHudSnapshot,
  computeConvoyOrderPose,
  computeWagonChainPoses,
  startConvoyOrderMachine,
  stepConvoyOrderMachine,
  WAGON_FIRST_OFFSET_M,
  WAGON_SPACING_M,
} from './convoyOrder/index.ts';

test('buildConvoyOrderEpisodePlan generates sequential blocks across varied routes', () => {
  for (const sequenceMode of ['numbers_10', 'numbers_20', 'letters_az'] as const) {
    const plan = buildConvoyOrderEpisodePlan({
      seed: 101,
      sequenceMode,
      lang: 'id',
      format: 'short_9_16',
      terrainSize: 200,
    });
    assert.equal(plan.items.length, 6);
    assert.ok(plan.path.length >= 100);
    for (let i = 1; i < plan.items.length; i++) {
      assert.ok(plan.items[i].routeDist > plan.items[i - 1].routeDist);
      if (sequenceMode === 'letters_az') {
        assert.equal(plan.items[i].kind, 'letter');
        assert.equal(plan.items[i].token.charCodeAt(0), plan.items[i - 1].token.charCodeAt(0) + 1);
      } else {
        assert.equal(plan.items[i].kind, 'number');
        assert.equal(Number(plan.items[i].token), Number(plan.items[i - 1].token) + 1);
      }
    }
    assert.ok(plan.finishGate.routeDist > plan.items[plan.items.length - 1].routeDist);
  }
  const negPlan = buildConvoyOrderEpisodePlan({
    seed: -1357911,
    sequenceMode: 'numbers_10',
    lang: 'id',
    format: 'short_9_16',
    itemCount: 6,
    terrainSize: 200,
  });
  assert.equal(negPlan.items.length, 6);
  assert.ok(negPlan.items.every((it) => typeof it.colorHex === 'string' && it.colorHex.startsWith('#')));
});

test('computeWagonChainPoses places each wagon at exact arc-length spacing behind the leader', () => {
  const plan = buildConvoyOrderEpisodePlan({
    seed: 202,
    sequenceMode: 'numbers_10',
    lang: 'id',
    format: 'long_16_9',
    terrainSize: 220,
  });
  const leaderDist = plan.totalLength * 0.55;
  const wagons = computeWagonChainPoses(plan.path, leaderDist, 4);
  assert.equal(wagons.length, 4);
  const leader = computeConvoyOrderPose(plan, {
    phase: 'DRIVE',
    phaseElapsed: 2,
    episodeElapsed: 5,
    leaderDist,
    attachedCount: 4,
    lastPickupAt: 4,
    paused: false,
  }).leader;

  const d0 = Math.hypot(leader.x - wagons[0].x, leader.z - wagons[0].z);
  assert.ok(Math.abs(d0 - WAGON_FIRST_OFFSET_M) < 0.7, `expected first hitch ~${WAGON_FIRST_OFFSET_M}m, got ${d0.toFixed(2)}m`);
  for (let i = 1; i < wagons.length; i++) {
    const di = Math.hypot(wagons[i - 1].x - wagons[i].x, wagons[i - 1].z - wagons[i].z);
    assert.ok(Math.abs(di - WAGON_SPACING_M) < 0.7, `expected wagon spacing ~${WAGON_SPACING_M}m, got ${di.toFixed(2)}m`);
  }
});

test('convoy order state machine collects all blocks in order, celebrates, and finishes', () => {
  const plan = buildConvoyOrderEpisodePlan({
    seed: 303,
    sequenceMode: 'letters_az',
    lang: 'id',
    format: 'short_9_16',
    terrainSize: 200,
  });
  let { state } = startConvoyOrderMachine();
  const picked: string[] = [];
  const seenEvents: string[] = [];
  let guard = 0;

  while (state.phase !== 'DONE' && guard < 1200) {
    guard++;
    const res = stepConvoyOrderMachine(state, plan, 0.2);
    state = res.state;
    for (const ev of res.events) {
      seenEvents.push(ev.type);
      if (ev.type === 'item_pickup') picked.push(ev.token);
    }
  }

  assert.equal(state.phase, 'DONE');
  assert.equal(state.attachedCount, plan.items.length);
  assert.deepEqual(picked, plan.items.map((it) => it.token));
  assert.ok(seenEvents.includes('celebrate'));
  assert.ok(seenEvents.includes('episode_done'));

  const hud = buildConvoyOrderHudSnapshot(plan, state);
  assert.equal(hud.collectedTokens.length, plan.items.length);
  assert.equal(hud.headline, plan.praiseId);
});

test('edu_convoy_order manifest hides background movers and keeps ads + vehicle + eduQuiz enabled', () => {
  const profile = getModeProfile('edu_convoy_order');
  assert.equal(profile.id, 'edu_convoy_order');
  assert.equal(profile.category, 'edu');
  assert.equal(profile.world.autoTraffic, false);
  assert.equal(profile.world.backgroundMovers, 'hide');
  assert.equal(profile.audio.engine, true);
  assert.equal(profile.audio.siren, true);
  assert.equal(profile.audio.eduQuiz, true);
  assert.equal(profile.ads.enabled, true);
});
