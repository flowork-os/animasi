import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPresetObjects } from './catalog.ts';
import { buildAutoTourWaypoints } from './edu/quiz.ts';
import {
  BRIDGE_PLANK_COUNT,
  WORD_COMPLETE_HOLD_SEC,
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  parseCustomAzTourInput,
  stepTourMoments,
} from './tourMoments/index.ts';

test('parseCustomAzTourInput supports default A-Z, single letters, and comma-separated custom words', () => {
  const full = parseCustomAzTourInput('');
  assert.equal(full.mode, 'full_az');
  assert.equal(full.steps.length, 26);
  assert.equal(full.steps[0].letter, 'A');
  assert.equal(full.steps[25].letter, 'Z');

  const singles = parseCustomAzTourInput('a, c, e, z!');
  assert.equal(singles.mode, 'custom');
  assert.deepEqual(singles.steps.map((s) => s.letter), ['A', 'C', 'E', 'Z']);
  assert.equal(singles.steps[0].wordLabel, undefined);

  const words = parseCustomAzTourInput('apel, budi');
  assert.equal(words.mode, 'custom');
  assert.deepEqual(words.words, ['APEL', 'BUDI']);
  assert.deepEqual(words.steps.map((s) => s.letter), ['A', 'P', 'E', 'L', 'B', 'U', 'D', 'I']);
  assert.equal(words.steps[0].wordLabel, 'APEL');
  assert.equal(words.steps[4].wordLabel, 'BUDI');
});

test('buildAutoTourWaypoints creates multi-word JERUK,BUNGA,KOPI routes with repeating interludes and letter waypoints', () => {
  const objects = buildPresetObjects('sunny_playground');
  const res = buildAutoTourWaypoints(objects, 'az', { x: 0, z: 0 }, 'JERUK,BUNGA,KOPI');
  assert.deepEqual(res.customWords, ['JERUK', 'BUNGA', 'KOPI']);
  assert.equal(res.wordRoutes?.length, 3);
  assert.equal(res.letterWaypoints?.length, 14);
  assert.deepEqual(res.letterWaypoints?.map((l) => l.letter).join(''), 'JERUKBUNGAKOPI');

  // Word 0 (even): word_complete -> car_wash -> bridge_count
  assert.deepEqual(res.wordRoutes![0].interludeKinds, ['word_complete', 'car_wash', 'bridge_count']);
  // Word 1 (odd): word_complete -> bridge_count -> car_wash
  assert.deepEqual(res.wordRoutes![1].interludeKinds, ['word_complete', 'bridge_count', 'car_wash']);
  // Word 2 (last): word_complete -> car_wash -> bridge_count -> pattern_train
  assert.deepEqual(res.wordRoutes![2].interludeKinds, ['word_complete', 'car_wash', 'bridge_count', 'pattern_train']);
});

test('buildTourMomentsPlan embeds word_complete + alternating interludes strictly in ascending order for multi-word custom A-Z', () => {
  const objects = buildPresetObjects('sunny_playground');
  const res = buildAutoTourWaypoints(objects, 'az', { x: 0, z: 0 }, 'JERUK,BUNGA,KOPI');
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints: res.waypoints,
    customAzInput: 'JERUK,BUNGA,KOPI',
    customWords: res.customWords,
    wordRoutes: res.wordRoutes,
    letterWaypoints: res.letterWaypoints,
    loopClosed: true,
    seed: 99,
    seq: 1,
  });

  // 10 word-interlude moments (3 + 3 + 4) + remaining 16 completed roadmap scenes = 26 total
  assert.equal(plan.moments.length, 26);
  const interludeMoments = plan.moments.filter((m) => !m.id.includes('_cw'));
  assert.deepEqual(
    interludeMoments.map((m) => m.kind),
    [
      'word_complete', 'car_wash', 'bridge_count',
      'word_complete', 'bridge_count', 'car_wash',
      'word_complete', 'car_wash', 'bridge_count', 'pattern_train',
    ],
  );
  assert.deepEqual(
    plan.moments.filter((m) => m.kind === 'word_complete').map((m) => m.wordLabel),
    ['JERUK', 'BUNGA', 'KOPI'],
  );
  assert.equal(new Set(plan.moments.filter((m) => m.kind !== 'word_complete').map((m) => m.kind)).size, 19);
  for (let i = 1; i < plan.moments.length; i++) {
    assert.ok(plan.moments[i].distAlongTour >= plan.moments[i - 1].distAlongTour);
  }
  assert.equal(plan.letterCheckpoints?.length, 14);
});

test('buildTourMomentsPlan selects diverse plugin scenes dynamically on non-custom A-Z and Shape Tour', () => {
  const azWaypoints = Array.from({ length: 26 }, (_, i) => ({ x: i * 24, y: 0, z: (i % 2) * 14 }));
  const azPlan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints: azWaypoints,
    seed: 101,
    seq: 1,
  });
  assert.ok(azPlan.moments.length >= 3, `expected >= 3 A-Z moments, got ${azPlan.moments.length}`);
  assert.ok(azPlan.sceneMood, 'plan should record chosen scene mood');
  for (let i = 1; i < azPlan.moments.length; i++) {
    assert.notEqual(azPlan.moments[i].kind, azPlan.moments[i - 1].kind, 'no back-to-back duplicate scene');
  }

  const shapeWaypoints = Array.from({ length: 10 }, (_, i) => ({ x: i * 28, y: 0, z: (i % 2) * 12 }));
  const shapePlan = buildTourMomentsPlan({
    kind: 'shapes',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints: shapeWaypoints,
    seed: 202,
    seq: 2,
  });
  assert.ok(shapePlan.moments.length >= 2, `expected >= 2 shape moments, got ${shapePlan.moments.length}`);
  for (const m of shapePlan.moments) {
    assert.ok((m.adExclusionRadiusM ?? 0) >= 8, `${m.kind} must reserve reklame clearance`);
  }
});

test('buildTourMomentsPlan embeds plugin scenes ON short route segments as fallback', () => {
  const waypoints = Array.from({ length: 3 }, (_, i) => ({ x: i * 40, y: 0, z: (i % 2) * 24 }));
  const plan = buildTourMomentsPlan({
    kind: 'shapes',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    seed: 12345,
    seq: 1,
  });
  assert.ok(plan.moments.length >= 1);
  for (const m of plan.moments) {
    const a = waypoints[m.segmentIndex];
    const b = waypoints[(m.segmentIndex + 1) % waypoints.length];
    const expectedRot = Math.atan2(-(b.x - a.x), -(b.z - a.z));
    assert.ok(Math.abs(m.rotY - expectedRot) < 1e-6);
    const cross = Math.abs((b.x - a.x) * (m.z - a.z) - (b.z - a.z) * (m.x - a.x));
    assert.ok(cross < 1e-3);
  }
});

test('stepTourMoments emits letter_checkpoint, pauses on word_complete, and resets cleanly on loop wrap', () => {
  const waypoints = [
    { x: 0, y: 0, z: 0 },
    { x: 30, y: 0, z: 0 },
    { x: 90, y: 0, z: 0 },
  ];
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'JERUK', wordIndex: 0, wordTotal: 1, interludeSegmentIndex: 1, interludeKinds: ['word_complete', 'car_wash', 'bridge_count'] },
    ],
    letterWaypoints: [
      { waypointIndex: 0, letter: 'J', wordLabel: 'JERUK', wordIndex: 0 },
      { waypointIndex: 1, letter: 'E', wordLabel: 'JERUK', wordIndex: 0 },
    ],
    loopClosed: true,
    seed: 7,
    seq: 1,
  });

  let state = createTourMomentsRuntimeState(plan);
  let r = stepTourMoments(plan, state, { x: 0, z: 0 }, 0, 0.1);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'letter_checkpoint' && e.checkpoint.letter === 'J'));

  const wc = plan.moments.find((m) => m.kind === 'word_complete')!;
  r = stepTourMoments(plan, state, { x: wc.x, z: wc.z }, wc.distAlongTour, 0.2);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'word_complete' && e.word === 'JERUK'));
  assert.equal(r.speedMult, 0);
  assert.equal(r.hud?.kind, 'word_complete');
  assert.equal(r.hud?.wordLabel, 'JERUK');

  const steps = Math.ceil(WORD_COMPLETE_HOLD_SEC / 0.2) + 1;
  for (let i = 0; i < steps; i++) {
    r = stepTourMoments(plan, state, { x: wc.x, z: wc.z }, wc.distAlongTour, 0.2);
    state = r.state;
  }
  assert.equal(state.entries[wc.id].completed, true);
  assert.ok(r.speedMult > 0);

  const nextLoopDist = plan.totalTourDist + 0.5;
  r = stepTourMoments(plan, state, { x: 0, z: 0 }, nextLoopDist, 0.1);
  state = r.state;
  assert.equal(state.loopCount, 1);
  assert.equal(state.entries[wc.id].completed, false);
  assert.ok(r.events.some((e) => e.type === 'letter_checkpoint' && e.checkpoint.letter === 'J'));
});

test('stepTourMoments drives Car Wash, Bridge Count 1..5, and Batch 1 plugins cleanly', () => {
  const waypoints = Array.from({ length: 12 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'TES', wordIndex: 0, wordTotal: 2, interludeSegmentIndex: 2, interludeKinds: ['car_wash', 'bridge_count', 'color_splash', 'traffic_light'] },
      { word: 'DUA', wordIndex: 1, wordTotal: 2, interludeSegmentIndex: 6, interludeKinds: ['pattern_train', 'garage_match', 'shadow_stop', 'sound_mystery'] },
    ],
    seed: 77,
    seq: 2,
  });
  let state = createTourMomentsRuntimeState(plan);

  const wash = plan.moments.find((m) => m.kind === 'car_wash')!;
  let r = stepTourMoments(plan, state, { x: wash.x, z: wash.z }, wash.distAlongTour, 0.2);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'wash_enter'));
  assert.ok(r.speedMult < 0.5 && r.washWiggle > 0);

  state = createTourMomentsRuntimeState(plan);
  const bridge = plan.moments.find((m) => m.kind === 'bridge_count')!;
  const droppedCounts: number[] = [];
  let bridgeReady = false;
  for (let i = 0; i < 40; i++) {
    r = stepTourMoments(plan, state, { x: bridge.x - 4, z: bridge.z }, bridge.distAlongTour - 4, 0.2);
    state = r.state;
    for (const ev of r.events) {
      if (ev.type === 'bridge_plank_drop') droppedCounts.push(ev.count);
      if (ev.type === 'bridge_ready') bridgeReady = true;
    }
    if (bridgeReady) break;
    assert.equal(r.speedMult, 0);
  }
  assert.deepEqual(droppedCounts, Array.from({ length: BRIDGE_PLANK_COUNT }, (_, i) => i + 1));
  assert.equal(bridgeReady, true);

  state = createTourMomentsRuntimeState(plan);
  const light = plan.moments.find((m) => m.kind === 'traffic_light')!;
  r = stepTourMoments(plan, state, { x: light.x, z: light.z }, light.distAlongTour, 0.1);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'light_red'));
  assert.equal(r.speedMult, 0);
  assert.equal(r.hud?.countdown, 3);
  for (let i = 0; i < 16; i++) {
    r = stepTourMoments(plan, state, { x: light.x, z: light.z }, light.distAlongTour, 0.2);
    state = r.state;
  }
  assert.equal(r.hud?.phase, 'light_green');
  assert.ok(r.speedMult > 1);

  state = createTourMomentsRuntimeState(plan);
  const shadow = plan.moments.find((m) => m.kind === 'shadow_stop')!;
  assert.ok(shadow.targetAssetId && shadow.targetAssetId !== 'school_bus');
  assert.ok(shadow.soundKind === 'siren' || shadow.soundKind === 'creature' || shadow.soundKind === 'engine');
  r = stepTourMoments(plan, state, { x: shadow.x, z: shadow.z }, shadow.distAlongTour, 0.1);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'shadow_start'));
  assert.equal(r.hud?.countdown, 3);
  for (let i = 0; i < 20; i++) {
    r = stepTourMoments(plan, state, { x: shadow.x, z: shadow.z }, shadow.distAlongTour, 0.2);
    state = r.state;
  }
  assert.equal(r.hud?.phase, 'shadow_reveal');
  assert.ok(r.hud?.revealedLabel);

  state = createTourMomentsRuntimeState(plan);
  const sound = plan.moments.find((m) => m.kind === 'sound_mystery')!;
  assert.ok(sound.targetAssetId && sound.targetAssetId !== 'school_bus');
  assert.ok(sound.soundKind === 'siren' || sound.soundKind === 'creature' || sound.soundKind === 'engine');
  r = stepTourMoments(plan, state, { x: sound.x, z: sound.z }, sound.distAlongTour, 0.1);
  state = r.state;
  assert.ok(r.events.some((e) => e.type === 'sound_start'));
  assert.equal(r.hud?.countdown, 0, 'intro listening window avoids drowning prompt with tick 3');
  assert.equal(r.events.some((e) => e.type === 'sound_tick'), false);
  assert.ok((r.hud?.choices?.length ?? 0) === 3);

  const ticks: number[] = [];
  let soundRevealed = false;
  for (let i = 0; i < 30; i++) {
    r = stepTourMoments(plan, state, { x: sound.x, z: sound.z }, sound.distAlongTour, 0.2);
    state = r.state;
    for (const ev of r.events) {
      if (ev.type === 'sound_tick') ticks.push(ev.value);
      if (ev.type === 'sound_reveal') soundRevealed = true;
    }
    if (soundRevealed) break;
  }
  assert.deepEqual(ticks, [3, 2, 1]);
  assert.equal(soundRevealed, true);
  assert.equal(r.hud?.phase, 'sound_reveal');
  assert.ok(r.hud?.revealedLabel);
});

test('all generated shadow_stop and sound_mystery targetAssetIds exist in catalog', async () => {
  const { createSceneObjectFromCatalog } = await import('./catalog.ts');
  const { buildBatch1SceneSpec } = await import('./tourMoments/batch1Payloads.ts');
  let seed = 17;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 60; i++) {
    const kind = i % 2 === 0 ? 'shadow_stop' : 'sound_mystery';
    const spec = buildBatch1SceneSpec(
      `t_${i}`,
      kind,
      { segmentIndex: 0, x: 0, z: 0, rotY: 0, distAlongTour: 0, segmentLength: 40 },
      rng,
    );
    assert.ok(spec.targetAssetId, `${kind} must have targetAssetId`);
    assert.notEqual(spec.targetAssetId, 'school_bus');
    assert.ok(
      createSceneObjectFromCatalog(spec.targetAssetId, { x: 0, y: 0, z: 0 }),
      `catalog must resolve ${spec.targetAssetId}`,
    );
  }
});

test('stepTourMoments drives all 5 Batch 2 plugins (mud_pit, animal_crossing, rail_crossing, jump_ramp_ring, toll_gate_count)', async () => {
  const { createSceneObjectFromCatalog } = await import('./catalog.ts');
  const waypoints = Array.from({ length: 14 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints,
    wordRoutes: [
      { word: 'DUA', wordIndex: 0, wordTotal: 2, interludeSegmentIndex: 2, interludeKinds: ['mud_pit', 'animal_crossing', 'rail_crossing'] },
      { word: 'TIGA', wordIndex: 1, wordTotal: 2, interludeSegmentIndex: 8, interludeKinds: ['jump_ramp_ring', 'toll_gate_count'] },
    ],
    seed: 314,
    seq: 3,
  });

  // 1. mud_pit slows & wiggles
  let st = createTourMomentsRuntimeState(plan);
  const mud = plan.moments.find((m) => m.kind === 'mud_pit')!;
  let r = stepTourMoments(plan, st, { x: mud.x, z: mud.z }, mud.distAlongTour, 0.2);
  st = r.state;
  assert.ok(r.events.some((e) => e.type === 'mud_enter'));
  assert.ok(r.speedMult < 0.5 && r.washWiggle > 0);

  // 2. animal_crossing uses valid catalog animal & counts 1..N while stopped
  st = createTourMomentsRuntimeState(plan);
  const animal = plan.moments.find((m) => m.kind === 'animal_crossing')!;
  assert.ok(animal.crossingAnimalId && createSceneObjectFromCatalog(animal.crossingAnimalId, { x: 0, y: 0, z: 0 }));
  const aCounts: number[] = [];
  for (let i = 0; i < 30; i++) {
    r = stepTourMoments(plan, st, { x: animal.x, z: animal.z }, animal.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'animal_cross_count') aCounts.push(ev.count);
    }
    if (r.hud?.phase === 'animal_clear') break;
    assert.equal(r.speedMult, 0);
  }
  assert.equal(aCounts.length, animal.crossingCount);
  assert.equal(aCounts[0], 1);

  // 3. rail_crossing counts wagons 1..N while gate down
  st = createTourMomentsRuntimeState(plan);
  const rail = plan.moments.find((m) => m.kind === 'rail_crossing')!;
  let railUp = false;
  for (let i = 0; i < 35; i++) {
    r = stepTourMoments(plan, st, { x: rail.x, z: rail.z }, rail.distAlongTour, 0.2);
    st = r.state;
    if (r.events.some((e) => e.type === 'rail_gate_up')) { railUp = true; break; }
  }
  assert.equal(railUp, true);

  // 4. jump_ramp_ring launches parabolic jump arc (> 3m high) and fires jump_ring_pass
  st = createTourMomentsRuntimeState(plan);
  const jump = plan.moments.find((m) => m.kind === 'jump_ramp_ring')!;
  let peakJumpY = 0;
  let passedRing = false;
  for (let i = 0; i < 16; i++) {
    r = stepTourMoments(plan, st, { x: jump.x, z: jump.z }, jump.distAlongTour, 0.15);
    st = r.state;
    peakJumpY = Math.max(peakJumpY, r.jumpY);
    if (r.events.some((e) => e.type === 'jump_ring_pass')) passedRing = true;
  }
  assert.ok(peakJumpY > 3.2, `expected jump arc > 3.2m, got ${peakJumpY}`);
  assert.equal(passedRing, true);

  // 5. toll_gate_count counts 3 coins then opens gate
  st = createTourMomentsRuntimeState(plan);
  const toll = plan.moments.find((m) => m.kind === 'toll_gate_count')!;
  const coins: number[] = [];
  let tollOpen = false;
  for (let i = 0; i < 28; i++) {
    r = stepTourMoments(plan, st, { x: toll.x, z: toll.z }, toll.distAlongTour, 0.2);
    st = r.state;
    for (const ev of r.events) {
      if (ev.type === 'toll_coin_count') coins.push(ev.count);
      if (ev.type === 'toll_gate_open') tollOpen = true;
    }
    if (tollOpen) break;
  }
  assert.deepEqual(coins, [1, 2, 3]);
  assert.equal(tollOpen, true);
});
