import test from 'node:test';
import assert from 'node:assert/strict';
import { VCLIP_ACTIONS_PLUGINS } from '../../vclip/registry.generated.ts';
import type { VClipActionManifest } from './pluginTypes.ts';
import {
  extractRoleSequence,
  resolveSongScenePlan,
  summarizeSceneRoleDistribution,
  type VClipSceneSlotInput,
} from './sceneSelector.ts';
import { evaluateCharacterActing, VCLIP_EXPRESSION_SPECS } from './storyArc.ts';
import { CHAOS_CUT_CHOICES, resolveChaosCutWindow } from './chaosDirector.ts';

function buildTestSlots(count: number, seed = 101): VClipSceneSlotInput[] {
  const slots: VClipSceneSlotInput[] = [];
  let t = 0.5;
  for (let i = 0; i < count; i++) {
    const win = resolveChaosCutWindow(seed, t);
    const p = i / Math.max(1, count - 1);
    const isChorus = (p >= 0.3 && p <= 0.5) || (p >= 0.72 && p <= 0.88);
    slots.push({
      slotIndex: win.slotIndex,
      intervalSec: win.intervalSec,
      energy01: isChorus ? 0.88 : 0.35 + (i % 3) * 0.12,
      isChorus,
    });
    t = win.slotEndSec + 0.5;
  }
  return slots;
}

test('sceneSelector enforces mandatory memory_duo interlude without consecutive duo slots', () => {
  for (const seed of [1001, 2026, 7777, 99123, 445512]) {
    const slots = buildTestSlots(14, seed);
    const plan = resolveSongScenePlan({
      seed,
      moodId: 'galau_hujan',
      cast: 'girl',
      slots,
      plugins: VCLIP_ACTIONS_PLUGINS,
    });
    assert.equal(plan.length, slots.length);
    const duoCount = plan.filter((p) => p.role === 'memory_duo').length;
    assert.ok(duoCount >= 2, `seed ${seed}: expected >= 2 mandatory duo interludes, got ${duoCount}`);
    assert.ok(duoCount <= Math.ceil(slots.length * 0.28) + 1, `seed ${seed}: duo interlude dominated (${duoCount}/${slots.length})`);
    for (let i = 1; i < plan.length; i++) {
      assert.notEqual(plan[i].actionId, plan[i - 1].actionId, 'must never repeat exact action back-to-back');
      assert.ok(!(plan[i].role === 'memory_duo' && plan[i - 1].role === 'memory_duo'), 'memory_duo must never appear back-to-back');
    }
    // Determinism check (scrub === MP4)
    const replay = resolveSongScenePlan({
      seed,
      moodId: 'galau_hujan',
      cast: 'girl',
      slots,
      plugins: VCLIP_ACTIONS_PLUGINS,
    });
    assert.deepEqual(plan, replay);
  }
});

test('sceneSelector respects maxPerSong, followUp mini-chains, and anchor breathing room', () => {
  const customPool: VClipActionManifest[] = [
    { schemaVersion: 1, category: 'actions', id: 'walk_normal', label: 'Jalan', role: 'anchor', emotions: ['neutral', 'sad'], energy: 2, idealDur: 'medium' },
    { schemaVersion: 1, category: 'actions', id: 'sit_bench', label: 'Duduk', role: 'anchor', emotions: ['neutral', 'lonely'], energy: 1, idealDur: 'long' },
    { schemaVersion: 1, category: 'actions', id: 'write_letter', label: 'Tulis Surat', role: 'memory_solo', emotions: ['sad', 'longing'], energy: 1, idealDur: 'long' },
    { schemaVersion: 1, category: 'actions', id: 'smash_guitar', label: 'Banting Gitar', role: 'emotion_burst', emotions: ['angry', 'heartbroken'], energy: 5, idealDur: 'short', maxPerSong: 1 },
    { schemaVersion: 1, category: 'actions', id: 'argue_duo', label: 'Bertengkar', role: 'memory_duo', emotions: ['angry', 'heartbroken', 'sad'], energy: 4, idealDur: 'medium', maxPerSong: 1, followUp: ['smash_guitar'] },
    { schemaVersion: 1, category: 'actions', id: 'cinema_duo', label: 'Bioskop', role: 'memory_duo', emotions: ['love', 'nostalgic'], energy: 2, idealDur: 'long' },
  ];

  const slots = buildTestSlots(16, 55501);
  const plan = resolveSongScenePlan({
    seed: 55501,
    moodId: 'galau_hujan',
    cast: 'girl',
    slots,
    plugins: customPool,
  });

  const smashCount = plan.filter((p) => p.actionId === 'smash_guitar').length;
  const argueCount = plan.filter((p) => p.actionId === 'argue_duo').length;
  assert.ok(smashCount <= 1, `smash_guitar exceeded maxPerSong=1 (${smashCount})`);
  assert.ok(argueCount <= 1, `argue_duo exceeded maxPerSong=1 (${argueCount})`);

  const dist = summarizeSceneRoleDistribution(plan);
  assert.ok(dist.anchor >= 4, `expected anchor breathing room >= 4, got ${dist.anchor}`);
  assert.ok(dist.memory_duo >= 2, `expected mandatory duo interludes >= 2, got ${dist.memory_duo}`);
  assert.equal(extractRoleSequence(plan).length, 12);
});

test('cut duration formula stays untouched (multiples of 4s) and rich emotion expressions work', () => {
  let cursor = 0.2;
  for (let i = 0; i < 12; i++) {
    const win = resolveChaosCutWindow(202601, cursor);
    assert.ok(CHAOS_CUT_CHOICES.includes(win.intervalSec));
    assert.equal(win.intervalSec % 4, 0);
    cursor = win.slotEndSec + 0.2;
  }

  for (const expr of ['angry', 'fear', 'surprise', 'shy', 'crying', 'determined', 'longing', 'relieved'] as const) {
    assert.ok(VCLIP_EXPRESSION_SPECS[expr], `missing expression spec: ${expr}`);
    const state = evaluateCharacterActing(1.0, 'verse', 'walk_normal', false, 0.2, 0, expr);
    assert.equal(state.expression, expr);
  }
  assert.ok(VCLIP_EXPRESSION_SPECS.angry.browTiltRad < -0.2);
  assert.ok(VCLIP_EXPRESSION_SPECS.crying.browTiltRad > 0.25);
});

test('Fase 3 solo-memory plugins register cleanly, respect maxPerSong=1, and map emotions', () => {
  const fase3Ids = [
    'write_letter', 'read_letter', 'window_rain', 'pick_flower', 'sip_coffee',
    'smash_guitar', 'shout_sky', 'drop_umbrella', 'pack_suitcase', 'stretch_sunrise',
  ] as const;
  const pluginMap = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  for (const id of fase3Ids) {
    const p = pluginMap.get(id);
    assert.ok(p, `missing Fase 3 plugin in registry: ${id}`);
    assert.ok(p.role === 'memory_solo' || p.role === 'emotion_burst', `unexpected role for ${id}: ${p.role}`);
    assert.ok(p.emotions && p.emotions.length > 0, `missing emotions for ${id}`);
  }
  assert.equal(evaluateCharacterActing(1, 'chorus', 'smash_guitar', false, 0.5).expression, 'angry');
  assert.equal(evaluateCharacterActing(1, 'verse', 'drop_umbrella', false, 0.3).expression, 'crying');
  assert.equal(evaluateCharacterActing(1, 'verse', 'pick_flower', false, 0.2).expression, 'shy');
  assert.equal(evaluateCharacterActing(1, 'verse', 'sip_coffee', false, 0.2).expression, 'relieved');
  for (const seed of [101, 202, 303, 404, 505]) {
    const plan = resolveSongScenePlan({
      seed, moodId: 'galau_hujan', cast: 'girl', slots: buildTestSlots(18, seed), plugins: VCLIP_ACTIONS_PLUGINS,
    });
    for (const cappedId of ['smash_guitar', 'drop_umbrella', 'pack_suitcase'] as const) {
      const count = plan.filter((s) => s.actionId === cappedId).length;
      assert.ok(count <= 1, `seed ${seed}: ${cappedId} exceeded maxPerSong=1 (${count})`);
    }
  }
});

test('Fase 4 memory_duo interlude plugins register cleanly, enforce duoOnly and maxPerSong=1', () => {
  const fase4Ids = [
    'duo_argue', 'duo_back_to_back', 'duo_walk_away', 'duo_wave_goodbye',
    'duo_umbrella', 'duo_hold_hands', 'duo_cinema', 'duo_horse_ride', 'duo_hug',
  ] as const;
  const pluginMap = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  for (const id of fase4Ids) {
    const p = pluginMap.get(id);
    assert.ok(p, `missing Fase 4 plugin in registry: ${id}`);
    assert.equal(p.role, 'memory_duo', `expected memory_duo role for ${id}`);
    assert.equal(p.duoOnly, true, `expected duoOnly=true for ${id}`);
  }
  assert.equal(evaluateCharacterActing(1, 'verse', 'duo_argue', false, 0.4).expression, 'angry');
  assert.equal(evaluateCharacterActing(1, 'verse', 'duo_umbrella', false, 0.2).expression, 'shy');
  assert.equal(evaluateCharacterActing(1, 'verse', 'duo_hug', false, 0.2).expression, 'relieved');
  for (const seed of [111, 222, 333, 444, 555]) {
    const plan = resolveSongScenePlan({
      seed, moodId: 'senja_nostalgia', cast: 'girl', slots: buildTestSlots(18, seed), plugins: VCLIP_ACTIONS_PLUGINS,
    });
    for (const cappedId of ['duo_argue', 'duo_wave_goodbye', 'duo_cinema', 'duo_horse_ride', 'duo_hug'] as const) {
      assert.ok(plan.filter((s) => s.actionId === cappedId).length <= 1, `seed ${seed}: ${cappedId} exceeded maxPerSong=1`);
    }
    const duoSlots = plan.filter((s) => s.role === 'memory_duo');
    assert.ok(duoSlots.length >= 2, `seed ${seed}: expected >= 2 mandatory duo interludes`);
    assert.ok(duoSlots.every((s) => s.isDuoInterlude), 'solo cast duo slots must be flagged as isDuoInterlude');
  }
});

import { buildVClipFingerprint, evaluateDirectorFrame, buildUniqueDirectorSettings } from './director.ts';
import { resolveChaosScenePlan } from './chaosDirector.ts';
import { buildDefaultVClipStoryboard, evaluateVClipFrameState } from './storyboard.ts';
import { DEFAULT_BOY_STYLE, DEFAULT_GIRL_STYLE } from './presets.ts';

test('Fase 5 fingerprint encodes role sequence, opening, and duo interlude, and director flags solo duo veil', () => {
  const segs = buildDefaultVClipStoryboard(120, 'galau_hujan', 'girl');
  segs[0] = { ...segs[0], action: 'duo_umbrella' };
  const cfg = {
    title: 'Kenangan', artist: 'Studio', moodId: 'galau_hujan' as const, cast: 'girl' as const,
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#374151',
    letterbox: true, lyricPosition: 'bottom_center' as const, showTitleCard: true,
    lyrics: [], segments: segs, durationSec: 120, bpm: 78, beatTimesSec: [0, 0.77, 1.54],
    director: { ...buildUniqueDirectorSettings(77701), chaosMode4s: true },
  };
  const plan = resolveChaosScenePlan(cfg);
  assert.ok(plan.some((p) => p.role === 'memory_duo'));
  const fp = buildVClipFingerprint(cfg);
  const parts = fp.split('|');
  assert.equal(parts.length, 13, 'fingerprint must include roleSeq, openAct, and firstDuo fields');
  assert.match(parts[10], /^[ASDE]+$/);
  const manualCfg = { ...cfg, director: { ...cfg.director, chaosMode4s: false } };
  const dSoloDuo = evaluateDirectorFrame(manualCfg, evaluateVClipFrameState(manualCfg, 1));
  assert.equal(dSoloDuo.isDuoInterlude, true, 'solo cast playing duo_* scene must enable flashback veil');
});
