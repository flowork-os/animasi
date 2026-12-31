import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCrashRaceHudSnapshot,
  buildCrashRacePlan,
  classifyCrashDamageStage,
  createCrashRaceState,
  interpolateCrashRaceState,
  resolveTrackStyleForMap,
  sampleCrashTrackElevation,
  sampleCrashTrackSlopeRad,
  stepCrashRace,
} from './index.ts';

test('resolveTrackStyleForMap maps all biomes to expected stunt track styles', () => {
  assert.equal(resolveTrackStyleForMap('mega_ramp'), 'mega_ramp');
  assert.equal(resolveTrackStyleForMap('gunung_berapi'), 'mega_ramp');
  assert.equal(resolveTrackStyleForMap('sirkuit'), 'circuit_chaos');
  assert.equal(resolveTrackStyleForMap('kota_cyberpunk'), 'convoy_hazard');
});

test('classifyCrashDamageStage transitions intact -> smoking -> burning -> exploded cleanly', () => {
  assert.equal(classifyCrashDamageStage(0), 'intact');
  assert.equal(classifyCrashDamageStage(0.4), 'smoking');
  assert.equal(classifyCrashDamageStage(0.72), 'burning');
  assert.equal(classifyCrashDamageStage(1.0), 'exploded');
});

test('ramp elevation and slope match quadratic launch curve cleanly', () => {
  const plan = buildCrashRacePlan({ seed: 42, mapId: 'mega_ramp', durationSec: 40 });
  const ramp = plan.hazards.find((h) => h.kind === 'ramp');
  assert.ok(ramp, 'plan must include ramp hazards');
  const startY = sampleCrashTrackElevation(plan, ramp.laneX, ramp.z - plan.rampLength);
  const midY = sampleCrashTrackElevation(plan, ramp.laneX, ramp.z - plan.rampLength * 0.5);
  const crestY = sampleCrashTrackElevation(plan, ramp.laneX, ramp.z);
  assert.equal(startY, 0);
  assert.ok(midY > 0.4 && midY < crestY);
  assert.ok(Math.abs(crestY - ramp.height) < 0.01);
  assert.ok(sampleCrashTrackSlopeRad(plan, ramp.laneX, ramp.z - 1) > 0.1);
});

test('default plan spawns 3 fast racers with plugin_prop obstacles and smooth crash physics', () => {
  const plan = buildCrashRacePlan({
    seed: 1337,
    mapId: 'mega_ramp',
    heroAssetId: 'monster_truck',
    heroLabel: 'Monster Truck',
    lang: 'id',
    durationSec: 40,
  });
  assert.equal(plan.racers.length, 3);
  assert.equal(plan.racers[0].assetId, 'monster_truck');
  assert.ok(plan.racers.every((r) => r.baseSpeed >= 44), 'racers must be noticeably faster');
  assert.ok(plan.hazards.some((h) => h.kind === 'plugin_prop' && Boolean(h.propId)));

  let prev = createCrashRaceState(plan);
  let state = prev;
  const seenEvents = new Set<string>();
  let sawSlowMo = false;
  let maxRollStep = 0;

  for (let i = 0; i < 60 * 35; i++) {
    prev = state;
    const res = stepCrashRace(state, plan, 1 / 60);
    state = res.state;
    if (state.timeScale < 0.9) sawSlowMo = true;
    for (const ev of res.events) seenEvents.add(ev.type);
    for (let r = 0; r < state.racers.length; r++) {
      const dr = Math.abs(state.racers[r].rollRad - prev.racers[r].rollRad);
      if (dr > maxRollStep) maxRollStep = dr;
    }
    if (state.phase === 'finale') break;
  }

  assert.ok(seenEvents.has('countdown_tick'));
  assert.ok(seenEvents.has('race_start'));
  assert.ok(seenEvents.has('crash_flip'), 'should trigger at least one dramatic flip crash');
  assert.ok(seenEvents.has('vehicle_smoking') || seenEvents.has('vehicle_burning'));
  assert.ok(sawSlowMo, 'major crashes must activate slow-mo timeScale');
  assert.ok(maxRollStep < 0.45, `rollRad must never teleport on landing (got ${maxRollStep})`);
  assert.equal(state.phase, 'finale');
  assert.ok(state.rescueActive, 'fire truck rescue cameo should activate on finale');
  assert.ok(state.winnerLabel.length > 0);

  const mid = interpolateCrashRaceState(prev, state, 0.5);
  assert.equal(mid.racers.length, 3);
  const hud = buildCrashRaceHudSnapshot(plan, state);
  assert.equal(hud.standings.length, 3);
  assert.equal(hud.standings[0].rank, 1);
  assert.ok(plan.hazards.length >= 20, `expected dense plugin obstacles, got ${plan.hazards.length}`);
});

test('crossing a ramp or bridge crest ALWAYS launches car upward without falling through', () => {
  const plan = buildCrashRacePlan({ seed: 77, mapId: 'mega_ramp', durationSec: 40 });
  const ramp = plan.hazards.find((h) => h.kind === 'ramp' || h.kind === 'bridge_jump');
  assert.ok(ramp, 'must have ramp or bridge_jump');
  let state = createCrashRaceState(plan);
  state.phase = 'racing';
  state.elapsedSec = 3.5;
  // Place racer 0 right at the ramp crest going 48 m/s
  state.racers[0].x = ramp.laneX;
  state.racers[0].z = ramp.z - 0.35;
  state.racers[0].vz = 48;
  state.racers[0].y = ramp.height * 0.94;
  state.racers[0].airborne = false;
  // Disable scripted crash trigger so we isolate ramp launch physics
  plan.racers[0].crashTriggerZ = null;

  const res = stepCrashRace(state, plan, 1 / 60);
  const launched = res.state.racers[0];
  assert.equal(launched.airborne, true, 'car must launch into air on ramp crest');
  assert.ok(launched.vy >= 12, `launch vy must be strong upward (got ${launched.vy})`);
  assert.ok(launched.y >= ramp.height, `car y must not drop below ramp crest (got ${launched.y} vs ${ramp.height})`);
  assert.ok(res.events.some((e) => e.type === 'ramp_launch'));
});
