import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PAINT_COLORS,
  buildColorEpisodePlan,
  computeColorStagePose,
  createColorMachine,
  startColorMachine,
  stepColorMachine,
} from './colorMode/index.ts';
import { getModeProfile, shouldHideBackgroundMovers } from './modeSandbox.ts';
import { resolveActiveEngineAudio } from '../engine/audio/helpers.ts';

test('buildColorEpisodePlan avoids consecutive duplicate colors across episodes', () => {
  for (const count of [4, 8, 12]) {
    const plan = buildColorEpisodePlan({
      seed: 9001 + count,
      lang: 'id',
      format: count === 4 ? 'short_9_16' : 'long_16_9',
      stationCount: count,
      actorAssetId: 'ambulance',
    });
    assert.equal(plan.stations.length, count);
    assert.equal(plan.vehicle.assetId, 'ambulance');
    assert.equal(plan.vehicle.hasSiren, true);
    let prev = plan.initialColor.id;
    for (const st of plan.stations) {
      assert.equal(st.fromColor.id, prev);
      assert.notEqual(st.toColor.id, prev, `station ${st.index} repeated ${prev}`);
      prev = st.toColor.id;
    }
  }
  assert.deepEqual(
    PAINT_COLORS.map((c) => c.id).sort(),
    ['blue', 'cyan', 'green', 'orange', 'pink', 'purple', 'red', 'yellow'],
  );
});

test('colorMode timeline progresses through all stations and emits events cleanly', () => {
  const plan = buildColorEpisodePlan({
    seed: 42,
    lang: 'en',
    format: 'short_9_16',
    stationCount: 3,
    actorAssetId: 'police_car',
  });
  let { state, events } = startColorMachine(createColorMachine(plan.stations.length));
  const counts = { enter: 0, spray: 0, showcase: 0, done: 0 };
  for (const ev of events) {
    if (ev.type === 'station_enter') counts.enter++;
  }

  for (let i = 0; i < 400 && state.phase !== 'DONE'; i++) {
    const stepped = stepColorMachine(state, 0.2);
    state = stepped.state;
    for (const ev of stepped.events) {
      if (ev.type === 'station_enter') counts.enter++;
      if (ev.type === 'spray_start') counts.spray++;
      if (ev.type === 'showcase_enter') counts.showcase++;
      if (ev.type === 'episode_done') counts.done++;
    }
  }

  assert.equal(state.phase, 'DONE');
  assert.deepEqual(counts, { enter: 3, spray: 3, showcase: 3, done: 1 });
});

test('computeColorStagePose blends paint smoothly during SPRAY and holds new color on SHOWCASE', () => {
  const plan = buildColorEpisodePlan({ seed: 77, lang: 'id', format: 'short_9_16', stationCount: 2 });
  const approach = computeColorStagePose(plan, {
    stationIndex: 0, stationCount: 2, phase: 'APPROACH', phaseElapsed: 1.0, episodeElapsed: 1.0, paused: false,
  });
  assert.equal(approach.paintBlend, 0);
  assert.equal(approach.spraying, false);

  const sprayStart = computeColorStagePose(plan, {
    stationIndex: 0, stationCount: 2, phase: 'SPRAY', phaseElapsed: 0.2, episodeElapsed: 3.4, paused: false,
  });
  const sprayMid = computeColorStagePose(plan, {
    stationIndex: 0, stationCount: 2, phase: 'SPRAY', phaseElapsed: 1.4, episodeElapsed: 4.6, paused: false,
  });
  const sprayEnd = computeColorStagePose(plan, {
    stationIndex: 0, stationCount: 2, phase: 'SPRAY', phaseElapsed: 2.6, episodeElapsed: 5.8, paused: false,
  });
  assert.equal(sprayMid.spraying, true);
  assert.ok(sprayStart.paintBlend < sprayMid.paintBlend);
  assert.ok(sprayMid.paintBlend < sprayEnd.paintBlend);

  const showcase = computeColorStagePose(plan, {
    stationIndex: 0, stationCount: 2, phase: 'SHOWCASE', phaseElapsed: 1.0, episodeElapsed: 7.0, paused: false,
  });
  assert.equal(showcase.paintBlend, 1);
  assert.equal(showcase.showcase, true);
  assert.equal(showcase.activeColor.id, plan.stations[0].toColor.id);
});

test('edu_colors manifest enables vehicle, siren, and paint SFX while hiding background movers', () => {
  const profile = getModeProfile('edu_colors');
  assert.equal(shouldHideBackgroundMovers(profile), true);
  assert.equal(profile.world.autoTraffic, false);
  assert.equal(profile.world.carWashTriggers, true);
  assert.equal(profile.audio.engine, true);
  assert.equal(profile.audio.siren, true);
  assert.equal(profile.audio.movementStep, true);
  assert.equal(profile.audio.worldSfx, true);
  assert.equal(profile.audio.eduQuiz, true);
  assert.equal(profile.audio.vocalReaction, false);

  const eng = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    colorTunnelActive: true,
    colorTunnelHost: { assetId: 'ambulance', soundClass: 'truck', speedAbs: 10, maxSpeed: 18 },
    spellingActive: false,
    rescueActive: false,
    runActive: false,
    autoRunMovers: [],
    manualVehicle: { assetId: 'sport_car', soundClass: 'sedan', speedAbs: 20, maxSpeed: 24 },
  });
  assert.equal(eng.active, true);
  assert.equal(eng.assetId, 'ambulance');
});

test('buildColorEpisodePlan spreads tunnels across map quadrants with ad slot rotation', () => {
  const plan = buildColorEpisodePlan({
    seed: 12345,
    lang: 'id',
    format: 'short_9_16',
    stationCount: 4,
    terrainSize: 200,
  });
  assert.equal(plan.stations.length, 4);
  assert.deepEqual(plan.stations.map((s) => s.adSlotIndex), [0, 1, 2, 3]);

  // Every pair of tunnels should be widely spaced across the map (not lined up on x=0)
  let minPairDist = Infinity;
  let maxXSpan = 0;
  let maxZSpan = 0;
  for (let i = 0; i < plan.stations.length; i++) {
    for (let j = i + 1; j < plan.stations.length; j++) {
      const a = plan.stations[i];
      const b = plan.stations[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      minPairDist = Math.min(minPairDist, d);
      maxXSpan = Math.max(maxXSpan, Math.abs(a.x - b.x));
      maxZSpan = Math.max(maxZSpan, Math.abs(a.z - b.z));
    }
  }
  assert.ok(minPairDist > 60, `Expected minPairDist > 60m, got ${minPairDist.toFixed(1)}`);
  assert.ok(maxXSpan > 70, `Expected wide X spread > 70m, got ${maxXSpan.toFixed(1)}`);
  assert.ok(maxZSpan > 70, `Expected wide Z spread > 70m, got ${maxZSpan.toFixed(1)}`);
});
