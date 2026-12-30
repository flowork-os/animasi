import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateUniqueEpisodeSpec } from '../eduAutoDirector.ts';
import {
  ALL_GUESS_SOUND_LANE_PRESETS,
  buildGuessSoundEpisodePlan,
  computeGuessSoundDrivePose,
  computeGuessSoundGatePose,
  computeGuessSoundRouteLayout,
  getSoundQuizPool,
  GUESS_SOUND_GATE_X_OFFSETS,
  REAL_SFX_ASSET_IDS,
  SOUND_QUIZ_ACTORS,
} from './guessSound.ts';

import { getEntityAudioUrl, getEntityModelPlugin, hasEntityBundle } from '../../entities/loader.ts';

test('SOUND_QUIZ_ACTORS covers all 9 families, canonical real MP3s exist with zero tebak_suara duplicates, and all 16 animals have 3D rigs', () => {
  const families = new Set(SOUND_QUIZ_ACTORS.map((a) => a.family));
  assert.deepEqual(
    [...families].sort(),
    ['air_sea', 'animal', 'bird', 'character', 'emergency', 'heavy_diesel', 'speed', 'tank', 'wild_animal'],
  );
  assert.ok(SOUND_QUIZ_ACTORS.length >= 49);
  assert.equal(getSoundQuizPool('animals_birds').length, 16);
  assert.equal(getSoundQuizPool('vehicles_heroes').length, 25);
  assert.equal(getSoundQuizPool('mixed').length, 41);
  assert.equal(REAL_SFX_ASSET_IDS.size, 41);

  // Old duplicate folder MUST be deleted
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public/sfx/tebak_suara')),
    false,
    'Duplicate public/sfx/tebak_suara folder must be deleted',
  );

  for (const actor of getSoundQuizPool('mixed')) {
    assert.equal(actor.hasRealSfx, true, `${actor.assetId} must have real SFX`);
    assert.equal(hasEntityBundle(actor.assetId), true, `${actor.assetId} must be an Entity Bundle`);
    const url = getEntityAudioUrl(actor.assetId, 'clue');
    assert.ok(url, `Missing clue audio URL for ${actor.assetId}`);
    const mp3Path = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
    assert.ok(fs.existsSync(mp3Path), `Missing real MP3 asset: ${mp3Path}`);
    assert.ok(fs.statSync(mp3Path).size > 4000, `MP3 too small / corrupt: ${mp3Path}`);
    if (actor.family === 'bird' || actor.family === 'animal' || actor.family === 'wild_animal') {
      assert.equal(actor.has3dRig, true, `Animal/bird ${actor.assetId} must have has3dRig: true`);
      assert.ok(
        getEntityModelPlugin(actor.assetId),
        `Missing isolated 3D Entity Bundle model for: ${actor.assetId}`,
      );
    }
  }
});

test('buildGuessSoundEpisodePlan builds distinct sound-family trios and supports animals_birds theme', () => {
  const spec = generateUniqueEpisodeSpec({
    mode: 'guess_sound',
    format: 'long_16_9',
    lang: 'id',
    baseSeed: 202601,
    nowMs: 1_700_000_000_000,
  });
  const mixedPlan = buildGuessSoundEpisodePlan(spec, 'mixed', 320);
  assert.equal(mixedPlan.rounds.length, spec.roundCount);
  assert.equal(mixedPlan.terrainSize, 320);
  assert.ok(ALL_GUESS_SOUND_LANE_PRESETS.includes(mixedPlan.lanePreset));

  const winners = new Set<string>();
  for (const r of mixedPlan.rounds) {
    assert.equal(r.gates.length, 3);
    assert.ok(!winners.has(r.winner.assetId), `Duplicate winner ${r.winner.assetId}`);
    winners.add(r.winner.assetId);

    const famSet = new Set(r.gates.map((g) => g.actor.family));
    assert.equal(famSet.size, 3, `Round ${r.roundIndex} must have 3 distinct sound families`);

    const winnerGates = r.gates.filter((g) => g.isWinner);
    assert.equal(winnerGates.length, 1);
    assert.equal(winnerGates[0].slotIndex, r.winnerSlot);
    assert.equal(winnerGates[0].actor.assetId, r.winner.assetId);
    assert.deepEqual(
      r.gates.map((g) => g.localX),
      GUESS_SOUND_GATE_X_OFFSETS,
    );
  }

  const bioPlan = buildGuessSoundEpisodePlan(spec, 'animals_birds', 240);
  assert.equal(bioPlan.theme, 'animals_birds');
  for (const r of bioPlan.rounds) {
    assert.ok(
      r.winner.family === 'bird' || r.winner.family === 'animal' || r.winner.family === 'wild_animal',
      `animals_birds winner must be bird/animal, got ${r.winner.family}`,
    );
    assert.equal(new Set(r.gates.map((g) => g.actor.family)).size, 3);
  }
});

test('computeGuessSoundRouteLayout randomizes lanes across center/edge/diagonal, clamps bounds, and puts adAnchorPos on the approach lane', () => {
  const seenPresets = new Set<string>();
  const terrainSize = 260;
  const limit = terrainSize / 2 - 18;

  for (let s = 1; s <= 40; s++) {
    const layout = computeGuessSoundRouteLayout(s * 7919, 4, terrainSize);
    seenPresets.add(layout.lanePreset);
    assert.equal(layout.stops.length, 4);

    for (const st of layout.stops) {
      for (const p of [st.approachPos, st.adAnchorPos, st.stopPos, st.exitPos]) {
        assert.ok(Math.abs(p.x) <= limit + 0.01, `x out of bounds: ${p.x}`);
        assert.ok(Math.abs(p.z) <= limit + 0.01, `z out of bounds: ${p.z}`);
      }
      // adAnchorPos sits strictly closer to stopPos than approachPos does
      const dApproach = Math.hypot(st.stopPos.x - st.approachPos.x, st.stopPos.z - st.approachPos.z);
      const dAd = Math.hypot(st.stopPos.x - st.adAnchorPos.x, st.stopPos.z - st.adAnchorPos.z);
      assert.ok(dAd > 0.5 && dAd < dApproach, `adAnchorPos (${dAd}) must sit between approach (${dApproach}) and stop`);
    }
  }

  assert.ok(seenPresets.size >= 4, `Expected varied lane presets across seeds, got ${[...seenPresets].join(', ')}`);
});

test('computeGuessSoundDrivePose drives in, stops completely at garage for ACTION/COUNTDOWN, reveals, then rolls out on CELEBRATE', () => {
  const setupMid = computeGuessSoundDrivePose('SETUP', 0.4);
  assert.ok(setupMid.trackT > 0 && setupMid.trackT < 1);
  assert.ok(setupMid.speedNorm > 0);
  assert.equal(setupMid.stoppedAtGarage, false);
  assert.equal(setupMid.revealed, false);

  const act = computeGuessSoundDrivePose('ACTION', 0.5);
  assert.equal(act.trackT, 1);
  assert.equal(act.speedNorm, 0);
  assert.equal(act.stoppedAtGarage, true);
  assert.equal(act.revealed, false);

  const cd = computeGuessSoundDrivePose('COUNTDOWN', 0.5);
  assert.equal(cd.trackT, 1);
  assert.equal(cd.speedNorm, 0);
  assert.equal(cd.stoppedAtGarage, true);
  assert.equal(cd.revealed, false);

  const rev = computeGuessSoundDrivePose('REVEAL', 0.8);
  assert.equal(rev.stoppedAtGarage, true);
  assert.equal(rev.revealed, true);

  const cel = computeGuessSoundDrivePose('CELEBRATE', 0.8);
  assert.ok(cel.trackT > 1);
  assert.equal(cel.revealed, true);
});

test('computeGuessSoundGatePose keeps all gates closed until REVEAL, then lifts only winner', () => {
  const act = computeGuessSoundGatePose('ACTION', 0.5, true);
  assert.equal(act.doorOpen, 0);
  assert.equal(act.rollOutZ, 0);

  const revWin = computeGuessSoundGatePose('REVEAL', 1.0, true);
  const revLose = computeGuessSoundGatePose('REVEAL', 1.0, false);
  assert.equal(revWin.doorOpen, 1);
  assert.ok(revWin.rollOutZ > 7);
  assert.equal(revLose.doorOpen, 0);
  assert.equal(revLose.rollOutZ, 0);
});
