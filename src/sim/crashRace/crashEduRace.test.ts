import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCrashRaceHudSnapshot,
  buildCrashRacePlan,
  createCrashRaceState,
  resolveEduCtaAudioUrl,
  resolveEduPraiseAudioUrl,
  stepCrashRace,
} from './index.ts';

test('crash edu race builds 3-lane answer gates with 1 correct, 2 wrong + barrel_pack', () => {
  const plan = buildCrashRacePlan({
    seed: 2027,
    mapId: 'mega_ramp',
    heroAssetId: 'supercar_svj',
    lang: 'id',
    durationSec: 50,
    variant: 'edu',
    eduCategory: 'mixed',
  });
  assert.equal(plan.variant, 'edu');
  assert.ok(plan.eduQuestions && plan.eduQuestions.length >= 3);
  for (const q of plan.eduQuestions!) {
    assert.equal(q.gates.length, 3);
    assert.equal(q.gates.filter((g) => g.isCorrect).length, 1);
    assert.equal(q.gates.filter((g) => !g.isCorrect).length, 2);
    const actions = new Set(q.gates.map((g) => g.action));
    assert.deepEqual([...actions].sort(), ['comment', 'like', 'subscribe']);
    const wrongGates = q.gates.filter((g) => !g.isCorrect);
    for (const wg of wrongGates) {
      const barrel = plan.hazards.find((h) => h.kind === 'barrel_pack' && Math.abs(h.z - (q.z + 2.8)) < 0.2 && Math.abs(h.laneX - wg.laneX) < 0.2);
      assert.ok(barrel, `wrong gate lane ${wg.laneIndex} at q${q.index} must have barrel_pack`);
    }
  }
});

test('all generated edu Neural TTS audio URLs exist on disk for both id and en', () => {
  for (const lang of ['id', 'en'] as const) {
    for (const category of ['number', 'letter', 'color', 'shape'] as const) {
      const plan = buildCrashRacePlan({ seed: 91 + category.length, variant: 'edu', eduCategory: category, lang });
      for (const q of plan.eduQuestions!) {
        for (const url of [
          lang === 'id' ? q.targetAudioUrlId : q.targetAudioUrlEn,
          lang === 'id' ? q.introAudioUrlId : q.introAudioUrlEn,
        ]) {
          const full = path.join(process.cwd(), 'public', url.replace(/^\//, ''));
          assert.ok(fs.existsSync(full), `missing audio file: ${full}`);
        }
        for (const g of q.gates) {
          const gUrl = lang === 'id' ? g.audioUrlId : g.audioUrlEn;
          const full = path.join(process.cwd(), 'public', gUrl.replace(/^\//, ''));
          assert.ok(fs.existsSync(full), `missing gate audio file: ${full}`);
        }
      }
    }
    const praise = path.join(process.cwd(), 'public', resolveEduPraiseAudioUrl(lang).replace(/^\//, ''));
    const cta = path.join(process.cwd(), 'public', resolveEduCtaAudioUrl(lang).replace(/^\//, ''));
    assert.ok(fs.existsSync(praise), `missing praise audio: ${praise}`);
    assert.ok(fs.existsSync(cta), `missing cta audio: ${cta}`);
  }
});

test('edu race starts with intro_guess 3-choice prompt, triggers turbo on right gate, crash on wrong gate, and finale CTA', () => {
  const plan = buildCrashRacePlan({ seed: 555, mapId: 'mega_ramp', variant: 'edu', eduCategory: 'number', lang: 'id', durationSec: 45 });
  let state = createCrashRaceState(plan);
  assert.equal(state.phase, 'intro_guess');

  const introHud = buildCrashRaceHudSnapshot(plan, state);
  assert.ok(introHud.guessPrompt, 'must show pre-start guess prompt');
  assert.equal(introHud.guessPrompt!.choices.length, 3);
  assert.ok(introHud.edu, 'must include edu HUD payload');

  const seenEvents = new Set<string>();
  let sawTurbo = false;
  let sawSlowMo = false;

  for (let i = 0; i < 60 * 32; i++) {
    const res = stepCrashRace(state, plan, 1 / 60);
    state = res.state;
    for (const ev of res.events) seenEvents.add(ev.type);
    if (state.racers.some((r) => r.turboTimer > 0)) sawTurbo = true;
    if (state.timeScale < 0.9) sawSlowMo = true;
    if (state.phase === 'finale') break;
  }

  assert.ok(seenEvents.has('countdown_tick'));
  assert.ok(seenEvents.has('race_start'));
  assert.ok(seenEvents.has('edu_question'));
  assert.ok(seenEvents.has('edu_correct'));
  assert.ok(seenEvents.has('edu_wrong'));
  assert.ok(sawTurbo, 'correct gate must grant turbo boost');
  assert.ok(sawSlowMo, 'wrong gate / crash must trigger slow-mo');
  assert.equal(state.phase, 'finale');

  const endHud = buildCrashRaceHudSnapshot(plan, state);
  assert.ok(endHud.endCta, 'must display ending CTA on finale');
  assert.match(endHud.endCta!.subline, /subscribe/i);
});
