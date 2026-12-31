import test from 'node:test';
import assert from 'node:assert/strict';
import { getModeProfile } from './modeSandbox.ts';
import {
  buildConvoyOrderEpisodePlan,
  buildConvoyOrderHudSnapshot,
  buildCustomTokens,
  computeConvoyOrderPose,
  computeWagonChainPoses,
  CONVOY_COOLDOWN_SEC,
  CONVOY_INTRO_SEC,
  doesObjectBlockConvoy,
  parseCustomConvoyList,
  sanitizeCustomConvoyText,
  startConvoyOrderMachine,
  stepConvoyOrderMachine,
  WAGON_FIRST_OFFSET_M,
  WAGON_SPACING_M,
} from './convoyOrder/index.ts';

test('buildConvoyOrderEpisodePlan scatters sequential and custom word blocks across open terrain', () => {
  for (const sequenceMode of ['numbers_10', 'numbers_20', 'letters_az'] as const) {
    const plan = buildConvoyOrderEpisodePlan({
      seed: 101,
      sequenceMode,
      lang: 'id',
      format: 'short_9_16',
      terrainSize: 200,
    });
    assert.equal(plan.items.length, 6);
    for (let i = 1; i < plan.items.length; i++) {
      assert.ok(Math.hypot(plan.items[i].x - plan.items[i - 1].x, plan.items[i].z - plan.items[i - 1].z) >= 12);
      if (sequenceMode === 'letters_az') {
        assert.equal(plan.items[i].kind, 'letter');
        assert.equal(plan.items[i].token.charCodeAt(0), plan.items[i - 1].token.charCodeAt(0) + 1);
      } else {
        assert.equal(plan.items[i].kind, 'number');
        assert.equal(Number(plan.items[i].token), Number(plan.items[i - 1].token) + 1);
      }
    }
  }

  // Custom animal name & child name with punctuation/spaces sanitized cleanly
  assert.equal(sanitizeCustomConvoyText('  kucing! 2@ '), 'KUCING 2');
  assert.deepEqual(parseCustomConvoyList('jeruk,angur,durian'), ['JERUK', 'ANGUR', 'DURIAN']);
  assert.deepEqual(parseCustomConvoyList('  bima! , , alya '), ['BIMA', 'ALYA']);
  assert.deepEqual(parseCustomConvoyList(' , , '), ['GAJAH']);
  const built = buildCustomTokens('bima 1');
  assert.deepEqual(built.tokens.map((t) => t.token), ['B', 'I', 'M', 'A', '1']);
  assert.equal(built.tokens[4].kind, 'number');

  const customPlan = buildConvoyOrderEpisodePlan({
    seed: -1357911,
    sequenceMode: 'custom',
    customText: 'gajah!',
    lang: 'id',
    format: 'short_9_16',
    terrainSize: 200,
  });
  assert.equal(customPlan.customWord, 'GAJAH');
  assert.deepEqual(customPlan.items.map((it) => it.token), ['G', 'A', 'J', 'A', 'H']);
  assert.ok(customPlan.items.filter((it) => it.adSlotIndex !== undefined).length >= 2);
  assert.ok(customPlan.praiseId.includes('GAJAH'));
  assert.ok(customPlan.items.every((it) => typeof it.colorHex === 'string' && it.colorHex.startsWith('#')));
});

test('computeWagonChainPoses places each wagon at exact arc-length spacing along live trail', () => {
  const trail = Array.from({ length: 40 }, (_, i) => ({
    x: i * 1.5,
    z: Math.sin(i * 0.2) * 3,
    rotY: -Math.PI / 2,
    dist: i * 1.5,
  }));
  const leaderDist = trail[trail.length - 1].dist;
  const wagons = computeWagonChainPoses(trail, leaderDist, 4);
  assert.equal(wagons.length, 4);

  const expected0 = WAGON_FIRST_OFFSET_M;
  assert.ok(Math.abs(leaderDist - expected0 - wagons[0].x) < 1.2);
  for (let i = 1; i < wagons.length; i++) {
    const gap = Math.hypot(wagons[i].x - wagons[i - 1].x, wagons[i].z - wagons[i - 1].z);
    assert.ok(Math.abs(gap - WAGON_SPACING_M) < 0.75, `wagon ${i} gap ${gap} vs ${WAGON_SPACING_M}`);
  }
});

test('free-roam convoy state machine steers across map, collects custom word in order, celebrates, and finishes', () => {
  const plan = buildConvoyOrderEpisodePlan({
    seed: 303,
    sequenceMode: 'custom',
    customText: 'KUCING',
    lang: 'id',
    format: 'short_9_16',
    terrainSize: 180,
  });
  let state = startConvoyOrderMachine(plan).state;
  const pickups: string[] = [];
  let celebrated = false;
  let cooldownAt = -1;
  let finishedAt = -1;
  let finished = false;
  let seq = 0;

  for (let step = 0; step < 900; step++) {
    const res = stepConvoyOrderMachine(state, plan, 0.12);
    state = res.state;
    for (const ev of res.events) {
      seq++;
      if (ev.type === 'item_pickup') pickups.push(ev.token);
      if (ev.type === 'celebrate') celebrated = true;
      if (ev.type === 'cooldown_enter') cooldownAt = seq;
      if (ev.type === 'episode_done') {
        finishedAt = seq;
        finished = true;
      }
    }
    if (finished) break;
  }

  assert.equal(CONVOY_INTRO_SEC, 3.0);
  assert.ok(CONVOY_COOLDOWN_SEC >= 1.5);
  assert.deepEqual(pickups, ['K', 'U', 'C', 'I', 'N', 'G']);
  assert.equal(celebrated, true);
  assert.equal(finished, true);
  assert.ok(cooldownAt > 0 && cooldownAt < finishedAt, 'cooldown_enter must fire before episode_done');
  assert.ok(state.trail.length > 10);

  const pose = computeConvoyOrderPose(state);
  assert.equal(pose.wagons.length, 6);

  const hud = buildConvoyOrderHudSnapshot(plan, state);
  assert.equal(hud.customWord, 'KUCING');
  assert.deepEqual(hud.allTokens, ['K', 'U', 'C', 'I', 'N', 'G']);
  assert.equal(hud.collectedTokens.length, 6);
  assert.equal(hud.progress, 1);
});

test('doesObjectBlockConvoy clears opening sightline corridor, arches, and stray edu blocks while keeping distant props', () => {
  const plan = buildConvoyOrderEpisodePlan({
    seed: 2026,
    sequenceMode: 'custom',
    customText: 'JERUK',
    lang: 'id',
    format: 'long_16_9',
    terrainSize: 200,
  });
  const first = plan.items[0];
  const midX = (plan.spawn.x + first.x) / 2;
  const midZ = (plan.spawn.z + first.z) / 2;
  assert.equal(doesObjectBlockConvoy(plan, 'barn', midX, midZ), true);
  assert.equal(doesObjectBlockConvoy(plan, 'letter_block', 999, 999), true);
  assert.equal(doesObjectBlockConvoy(plan, 'pine_tree', first.x + 9, first.z), true);
  assert.equal(doesObjectBlockConvoy(plan, 'pine_tree', 500, 500), false);
});

test('edu_convoy_order manifest hides background movers and keeps ads + vehicle + eduQuiz enabled', () => {
  const profile = getModeProfile('edu_convoy_order');
  assert.equal(profile.world.backgroundMovers, 'hide');
  assert.equal(profile.world.autoTraffic, false);
  assert.equal(profile.ads.enabled, true);
  assert.equal(profile.audio.engine, true);
  assert.equal(profile.audio.eduQuiz, true);
  assert.equal(profile.audio.vocalReaction, false);
});
