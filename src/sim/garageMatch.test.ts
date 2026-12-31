import test from 'node:test';
import assert from 'node:assert/strict';
import { getModeProfile } from './modeSandbox.ts';
import {
  buildGarageMatchEpisodePlan,
  buildGarageMatchHudSnapshot,
  computeGarageMatchPose,
  createGarageMatchMachine,
  GARAGE_PHASE_DURATIONS,
  minGarageBayDistance,
  sampleGarageAdventureCenterline,
  startGarageMatchMachine,
  stepGarageMatchMachine,
} from './garageMatch/index.ts';

test('buildGarageMatchEpisodePlan scatters 3 freestanding LIKE/COMMENT/SHARE garages with roof-only banners', () => {
  for (const theme of ['role', 'color', 'size', 'mixed'] as const) {
    const plan = buildGarageMatchEpisodePlan({
      seed: 4242,
      theme,
      lang: 'id',
      format: 'short_9_16',
      terrainSize: 200,
    });
    assert.equal(plan.rounds.length, 2, 'default short_9_16 adventure has 2 rich rounds');
    for (const r of plan.rounds) {
      assert.equal(r.bays.length, 3);
      assert.equal(r.bays.filter((b) => b.isCorrect).length, 1);
      assert.equal(r.bays[r.correctBayIndex]?.isCorrect, true);

      // Must NOT be a rigid side-by-side row: every pair of garages is well separated
      const minDist = minGarageBayDistance(r);
      assert.ok(minDist >= 24, `expected garages separated >= 24m, got ${minDist.toFixed(1)}m`);

      // Choices replace A / B / C with LIKE, COMMENT, SHARE + natural voice prompts
      assert.deepEqual(r.bays.map((b) => b.ctaKey), ['like', 'comment', 'share']);
      assert.deepEqual(r.bays.map((b) => b.ctaLabel), ['LIKE', 'COMMENT', 'SHARE']);
      assert.match(r.bays[0].ctaVoiceId, /like/i);
      assert.match(r.bays[1].ctaVoiceId, /komen/i);
      assert.match(r.bays[2].ctaVoiceId, /share/i);

      // Every garage roof carries a distinct monetizable Reklame billboard slot (no extra roadside ads)
      const allAdSlots = r.bays.map((b) => b.adSlotIndex);
      assert.equal(new Set(allAdSlots).size, allAdSlots.length, 'each garage roof ad uses a distinct slot index');

      // Question voice prompt asks "Di manakah garasi ...?"
      assert.match(r.promptId, /di manakah/i);
      assert.ok(r.praiseId.length > 6 && r.praiseEn.length > 6);

      // Adventure route centerline has rich samples for clearing blocking props
      assert.ok(sampleGarageAdventureCenterline(plan, r.roundIndex).length >= 30);
    }
  }
});

test('different seeds and rounds place garages in varied positions and rotate correct CTA slot', () => {
  const plan = buildGarageMatchEpisodePlan({
    seed: 1337,
    theme: 'mixed',
    lang: 'id',
    format: 'long_16_9',
    terrainSize: 220,
  });
  assert.equal(plan.rounds.length, 4);
  for (let i = 1; i < plan.rounds.length; i++) {
    assert.notEqual(
      plan.rounds[i].correctBayIndex,
      plan.rounds[i - 1].correctBayIndex,
      'consecutive rounds should not repeat the exact same winning CTA slot',
    );
    const prev0 = plan.rounds[i - 1].bays[0];
    const curr0 = plan.rounds[i].bays[0];
    assert.ok(
      Math.hypot(curr0.bayX - prev0.bayX, curr0.bayZ - prev0.bayZ) > 10,
      'consecutive rounds shift adventure location on the map',
    );
  }
});

test('adventure state machine visits LIKE, COMMENT, SHARE, runs 3-2-1 countdown, parks, and completes', () => {
  const plan = buildGarageMatchEpisodePlan({
    seed: 99,
    theme: 'role',
    lang: 'id',
    format: 'short_9_16',
    roundCount: 2,
  });

  let { state } = startGarageMatchMachine(createGarageMatchMachine(plan.rounds.length));
  const seenEvents: string[] = [];
  const seenCtas: string[] = [];
  const seenTicks: number[] = [];
  let guard = 0;

  while (state.phase !== 'DONE' && guard < 2400) {
    guard++;
    const round = plan.rounds[Math.min(state.roundIndex, plan.rounds.length - 1)];
    const stepped = stepGarageMatchMachine(state, round, 0.2);
    state = stepped.state;
    for (const ev of stepped.events) {
      seenEvents.push(ev.type);
      if (ev.type === 'cta_inspect') seenCtas.push(ev.ctaKey);
      if (ev.type === 'countdown_tick') seenTicks.push(ev.value);
    }
  }

  assert.equal(state.phase, 'DONE');
  assert.ok(seenEvents.includes('cta_inspect'));
  assert.deepEqual(seenCtas.slice(0, 3), ['like', 'comment', 'share']);
  assert.ok(seenTicks.includes(3) && seenTicks.includes(2) && seenTicks.includes(1));
  assert.ok(seenEvents.includes('right_approach'));
  assert.ok(seenEvents.includes('park_success'));
  assert.ok(seenEvents.includes('episode_done'));
  assert.equal(GARAGE_PHASE_DURATIONS.INTRO, 3.0);
  assert.ok(GARAGE_PHASE_DURATIONS.INSPECT_0 >= 3.0);
  assert.ok(GARAGE_PHASE_DURATIONS.INSPECT_1 >= 3.0);
  assert.ok(GARAGE_PHASE_DURATIONS.INSPECT_2 >= 3.0);
  assert.ok(GARAGE_PHASE_DURATIONS.PARK >= 3.0);
});

test('computeGarageMatchPose opens only the winning garage door on PARK and shows LIKE/COMMENT/SHARE HUD', () => {
  const plan = buildGarageMatchEpisodePlan({ seed: 7, theme: 'role', lang: 'id', format: 'short_9_16', roundCount: 2 });
  const round = plan.rounds[0];

  const inspectState = {
    roundIndex: 0,
    roundCount: 2,
    phase: 'INSPECT_1' as const,
    phaseElapsed: 0.8,
    episodeElapsed: 8.5,
    lastCountdownTick: 0 as const,
    paused: false,
  };
  const inspectPose = computeGarageMatchPose(round, inspectState);
  assert.equal(inspectPose.inspecting, true);
  assert.equal(inspectPose.activeCtaKey, 'comment');
  const inspectHud = buildGarageMatchHudSnapshot(plan, inspectState, round, inspectPose);
  assert.match(inspectHud.headline, /COMMENT/);
  assert.equal(inspectHud.bays[1].state, 'visiting');

  const parkState = {
    roundIndex: 0,
    roundCount: 2,
    phase: 'PARK' as const,
    phaseElapsed: 1.0,
    episodeElapsed: 24.0,
    lastCountdownTick: 0 as const,
    paused: false,
  };
  const pose = computeGarageMatchPose(round, parkState);
  assert.equal(pose.parked, true);
  assert.equal(pose.doorOpenFactors[round.correctBayIndex], 1);
  round.bays.forEach((_, i) => {
    if (i !== round.correctBayIndex) assert.equal(pose.doorOpenFactors[i], 0);
  });

  const hud = buildGarageMatchHudSnapshot(plan, parkState, round, pose);
  assert.equal(hud.headline, round.praiseId);
  assert.equal(hud.bays[round.correctBayIndex].state, 'right');
});

test('edu_garage_match manifest hides background movers and keeps ads + vehicle + siren + eduQuiz enabled', () => {
  const profile = getModeProfile('edu_garage_match');
  assert.equal(profile.id, 'edu_garage_match');
  assert.equal(profile.category, 'edu');
  assert.equal(profile.world.autoTraffic, false);
  assert.equal(profile.world.backgroundMovers, 'hide');
  assert.equal(profile.audio.engine, true);
  assert.equal(profile.audio.siren, true);
  assert.equal(profile.audio.eduQuiz, true);
  assert.equal(profile.ads.enabled, true);
});
