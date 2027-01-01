import test from 'node:test';
import assert from 'node:assert/strict';
import { VCLIP_ACTIONS_PLUGINS } from '../../vclip/registry.generated.ts';
import type { VClipActionManifest } from './pluginTypes.ts';
import {
  extractRoleSequence,
  isKnownVClipAction,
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

import { applyDropUmbrella } from '../../vclip/actions/drop_umbrella/index.ts';
import { applyPackSuitcase } from '../../vclip/actions/pack_suitcase/index.ts';
import { applyPickFlower } from '../../vclip/actions/pick_flower/index.ts';
import { applySmashGuitar } from '../../vclip/actions/smash_guitar/index.ts';
import { applyDuoWalkAway } from '../../vclip/actions/duo_walk_away/index.ts';

function makeMockRig() {
  const vec = () => ({ x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } });
  const node = () => ({ position: vec(), rotation: vec() });
  return {
    hips: node(), spine: node(), head: node(),
    leftShoulder: node(), leftElbow: node(), rightShoulder: node(), rightElbow: node(),
    leftHip: node(), leftKnee: node(), rightHip: node(), rightKnee: node(),
    hairTail: node(), coatTail: node(),
  } as unknown as Parameters<typeof applySmashGuitar>[0];
}

test('duo_motor_ride registers as memory_duo and one-shot actions do not loop back to wind-up', () => {
  const motor = VCLIP_ACTIONS_PLUGINS.find((p) => p.id === 'duo_motor_ride');
  assert.ok(motor, 'duo_motor_ride plugin must exist in registry');
  assert.equal(motor.role, 'memory_duo');
  assert.equal(motor.duoOnly, true);
  assert.equal(isKnownVClipAction('duo_motor_ride'), true);
  assert.equal(evaluateCharacterActing(1, 'chorus', 'duo_motor_ride', false, 0.5).expression, 'happy');

  // smash_guitar must wind up at lt=0.4s (< -1.5) and stay settled upright at lt=3.5s & lt=8.0s (> -0.2)
  const gWind = makeMockRig(); applySmashGuitar(gWind, 0.4, 0, 0, 0, 0.4);
  const gAfterA = makeMockRig(); applySmashGuitar(gAfterA, 3.5, 0, 0, 0, 3.5);
  const gAfterB = makeMockRig(); applySmashGuitar(gAfterB, 8.0, 0, 0, 0, 8.0);
  assert.ok(gWind.rightShoulder.rotation.x < -1.5);
  assert.ok(gAfterA.rightShoulder.rotation.x > -0.2);
  assert.ok(gAfterB.rightShoulder.rotation.x > -0.2);

  // drop_umbrella must stay released at lt=3.5s & lt=7.2s (never snaps back up to -1.12)
  const uAfterA = makeMockRig(); applyDropUmbrella(uAfterA, 3.5, 0, 0, 0, 3.5);
  const uAfterB = makeMockRig(); applyDropUmbrella(uAfterB, 7.2, 0, 0, 0, 7.2);
  assert.ok(uAfterA.rightShoulder.rotation.x > -0.2);
  assert.ok(uAfterB.rightShoulder.rotation.x > -0.2);

  // pick_flower bends once at lt=0.8s and stays standing admiring at lt=3.0s & lt=7.0s
  const fPick = makeMockRig(); applyPickFlower(fPick, 0.8, 0, 0, 0, 0.8);
  const fHoldA = makeMockRig(); applyPickFlower(fHoldA, 3.0, 0, 0, 0, 3.0);
  const fHoldB = makeMockRig(); applyPickFlower(fHoldB, 7.0, 0, 0, 0, 7.0);
  assert.ok(fPick.hips.position.y < 0.7);
  assert.ok(fHoldA.hips.position.y > 0.85);
  assert.ok(fHoldB.hips.position.y > 0.85);

  // pack_suitcase crouches while packing (lt=0.8s) and stays standing after closing (lt=5.0s)
  const sPack = makeMockRig(); applyPackSuitcase(sPack, 0.8, 0, 0, 0, 0.8);
  const sDone = makeMockRig(); applyPackSuitcase(sDone, 5.0, 0, 0, 0, 5.0);
  assert.ok(sPack.hips.position.y < 0.72);
  assert.ok(sDone.hips.position.y > 0.85);

  // duo_walk_away leaving actor stops walking after 5.6s
  const wStop = makeMockRig(); applyDuoWalkAway(wStop, 7.0, 0, 1.35, 0, 7.0);
  assert.equal(wStop.leftHip.rotation.x, 0);
  assert.ok(wStop.head.rotation.y > 0.3, 'should gently look back after pausing');
});

import { applyReleaseLantern } from '../../vclip/actions/release_lantern/index.ts';
import { applyThrowStone } from '../../vclip/actions/throw_stone/index.ts';
import { applyPaperPlane } from '../../vclip/actions/paper_plane/index.ts';
import { applyDuoGiveFlower } from '../../vclip/actions/duo_give_flower/index.ts';
import { applyDuoMakeUp } from '../../vclip/actions/duo_make_up/index.ts';

test('Batch 3 solo & duo plugins register cleanly and one-shot actions stay settled', () => {
  const soloIds = ['release_lantern', 'throw_stone', 'hug_knees', 'play_guitar_solo', 'paper_plane'] as const;
  const duoIds = ['duo_campfire', 'duo_slow_dance', 'duo_give_flower', 'duo_stargaze', 'duo_make_up'] as const;
  const map = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  for (const id of soloIds) {
    assert.equal(map.get(id)?.role, 'memory_solo', `expected memory_solo for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  for (const id of duoIds) {
    const p = map.get(id);
    assert.equal(p?.role, 'memory_duo', `expected memory_duo for ${id}`);
    assert.equal(p?.duoOnly, true, `expected duoOnly for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const lan = makeMockRig(); applyReleaseLantern(lan, 6.0, 0, 0, 0, 6.0);
  assert.ok(lan.head.rotation.x < -0.3, 'should keep looking up after releasing lantern');
  const st = makeMockRig(); applyThrowStone(st, 5.0, 0, 0, 0, 5.0);
  assert.ok(st.rightShoulder.rotation.x > -0.2, 'stone throw arm stays relaxed after throw');
  const pp = makeMockRig(); applyPaperPlane(pp, 5.0, 0, 0, 0, 5.0);
  assert.ok(pp.head.rotation.x < -0.15, 'keeps watching paper plane after toss');
  const gf = makeMockRig(); applyDuoGiveFlower(gf, 4.0, 0, 0, 0, 4.0);
  assert.ok(gf.rightElbow.rotation.x < -0.5, 'receiver keeps holding bouquet');
  const mu = makeMockRig(); applyDuoMakeUp(mu, 4.0, 0, 0, 0, 4.0);
  assert.ok(mu.rightShoulder.rotation.x < -0.5, 'stays in warm reconciliation reach');
});

import { applyLookPhoto } from '../../vclip/actions/look_photo/index.ts';
import { applyTearLetter } from '../../vclip/actions/tear_letter/index.ts';
import { applyDuoShareScarf } from '../../vclip/actions/duo_share_scarf/index.ts';
import { applyDuoBirthday } from '../../vclip/actions/duo_birthday/index.ts';

test('Batch 4 solo & duo plugins register cleanly and one-shot actions stay settled', () => {
  const map = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  const soloRoles: Record<string, string> = {
    look_photo: 'memory_solo', tear_letter: 'emotion_burst', water_plant: 'memory_solo',
    listen_headphones: 'memory_solo', hold_sparkler: 'memory_solo',
  };
  for (const [id, role] of Object.entries(soloRoles)) {
    assert.equal(map.get(id)?.role, role, `expected ${role} for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const duoIds = ['duo_watch_sunset', 'duo_share_scarf', 'duo_picnic', 'duo_birthday', 'duo_comfort'] as const;
  for (const id of duoIds) {
    assert.equal(map.get(id)?.role, 'memory_duo', `expected memory_duo for ${id}`);
    assert.equal(map.get(id)?.duoOnly, true, `expected duoOnly for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const lp = makeMockRig(); applyLookPhoto(lp, 5.0, 0, 0, 0, 5.0);
  assert.ok(lp.head.rotation.x > 0.2, 'keeps looking softly at photo after tucking');
  const tl = makeMockRig(); applyTearLetter(tl, 5.0, 0, 0, 0, 5.0);
  assert.ok(tl.rightShoulder.rotation.x > -0.3, 'arms drop down after tearing letter once');
  const ss = makeMockRig(); applyDuoShareScarf(ss, 5.0, 0, 0, 0, 5.0);
  assert.ok(ss.leftElbow.rotation.x < -0.5, 'receiver holds draped scarf warmly');
  const bd = makeMockRig(); applyDuoBirthday(bd, 5.0, 0, 0, 0, 5.0);
  assert.ok(bd.spine.rotation.x < 0.05, 'rises back up cheering after blowing out candles');
});

import { applyTakePhoto } from '../../vclip/actions/take_photo/index.ts';
import { applyDuoSelfie } from '../../vclip/actions/duo_selfie/index.ts';

test('Batch 5 solo & duo plugins register cleanly and one-shot actions stay settled', () => {
  const map = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  const soloRoles: Record<string, string> = {
    take_photo: 'memory_solo', paint_canvas: 'memory_solo', sit_swing: 'memory_solo',
    check_watch: 'memory_solo', cover_face: 'emotion_burst',
  };
  for (const [id, role] of Object.entries(soloRoles)) {
    assert.equal(map.get(id)?.role, role, `expected ${role} for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const duoIds = ['duo_selfie', 'duo_cafe_date', 'duo_duet_music', 'duo_play_rain', 'duo_happy_wave'] as const;
  for (const id of duoIds) {
    assert.equal(map.get(id)?.role, 'memory_duo', `expected memory_duo for ${id}`);
    assert.equal(map.get(id)?.duoOnly, true, `expected duoOnly for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const tp = makeMockRig(); applyTakePhoto(tp, 5.0, 0, 0, 0, 5.0);
  assert.ok(tp.head.rotation.x > 0.1, 'looks down admiring photo after shutter flash');
  const ds = makeMockRig(); applyDuoSelfie(ds, 5.0, 0, 1.0, 0, 5.0);
  assert.ok(ds.rightShoulder.rotation.x > -1.0, 'relaxes arm after selfie flash');
});

import { applySweepDesk } from '../../vclip/actions/sweep_desk/index.ts';
import { applyPoundTable } from '../../vclip/actions/pound_table/index.ts';
import { applyCloseDoor } from '../../vclip/actions/close_door/index.ts';
import { applyPlaceRing } from '../../vclip/actions/place_ring/index.ts';
import { applyDuoChaseStay } from '../../vclip/actions/duo_chase_stay/index.ts';

test('Batch 6 solo & duo plugins register cleanly and one-shot actions stay settled', () => {
  const map = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  const soloRoles: Record<string, string> = {
    sweep_desk: 'emotion_burst', pound_table: 'emotion_burst',
    look_mirror: 'memory_solo', close_door: 'memory_solo', place_ring: 'memory_solo',
  };
  for (const [id, role] of Object.entries(soloRoles)) {
    assert.equal(map.get(id)?.role, role, `expected ${role} for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const duoIds = ['duo_rowboat', 'duo_return_box', 'duo_awkward_meet', 'duo_quiet_bench', 'duo_chase_stay'] as const;
  for (const id of duoIds) {
    assert.equal(map.get(id)?.role, 'memory_duo', `expected memory_duo for ${id}`);
    assert.equal(map.get(id)?.duoOnly, true, `expected duoOnly for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const sd = makeMockRig(); applySweepDesk(sd, 5.0, 0, 0, 0, 5.0);
  assert.ok(sd.rightShoulder.rotation.x > -0.5, 'arm settles after sweeping desk');
  const pt = makeMockRig(); applyPoundTable(pt, 5.0, 0, 0, 0, 5.0);
  assert.ok(pt.spine.rotation.x > 0.25, 'remains bowed on table after single pound');
  const cd = makeMockRig(); applyCloseDoor(cd, 5.0, 0, 0, 0, 5.0);
  assert.ok(cd.rightShoulder.rotation.x > -0.2, 'arm drops after closing door');
  const pr = makeMockRig(); applyPlaceRing(pr, 5.0, 0, 0, 0, 5.0);
  assert.ok(pr.head.rotation.x > 0.25, 'looks down quietly after setting ring');
  const cs = makeMockRig(); applyDuoChaseStay(cs, 5.0, 0, 0, 0, 5.0);
  assert.ok(cs.spine.rotation.y > 1.5, 'partner turns back after stopping');
});

import { applyRipDiary } from '../../vclip/actions/rip_diary/index.ts';
import { applyOpenCurtain } from '../../vclip/actions/open_curtain/index.ts';

test('Batch 7 final solo & duo plugins register cleanly and one-shot actions stay settled', () => {
  const map = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  const soloRoles: Record<string, string> = {
    stand_pier: 'memory_solo', rip_diary: 'emotion_burst', walk_tracks: 'memory_solo',
    kick_sand: 'memory_solo', open_curtain: 'memory_solo', smile_ahead: 'memory_solo',
  };
  for (const [id, role] of Object.entries(soloRoles)) {
    assert.equal(map.get(id)?.role, role, `expected ${role} for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const duoIds = ['duo_road_trip', 'duo_train_ride', 'duo_amusement_park', 'duo_jealous'] as const;
  for (const id of duoIds) {
    assert.equal(map.get(id)?.role, 'memory_duo', `expected memory_duo for ${id}`);
    assert.equal(map.get(id)?.duoOnly, true, `expected duoOnly for ${id}`);
    assert.equal(isKnownVClipAction(id), true);
  }
  const rd = makeMockRig(); applyRipDiary(rd, 5.0, 0, 0, 0, 5.0);
  assert.ok(rd.rightShoulder.rotation.x > -0.6, 'arms settle down after ripping diary page once');
  const oc = makeMockRig(); applyOpenCurtain(oc, 5.0, 0, 0, 0, 5.0);
  assert.ok(oc.spine.rotation.x < -0.04, 'stays open smiling into sunlight after pulling curtains');
});

test('Fase 6 two-stage roulette keeps 168/168 scenes active with balanced role ratios across 200 songs', () => {
  const moods = ['galau_hujan', 'senja_nostalgia', 'night_drive_neon', 'ceria_musim_semi'] as const;
  const counts = new Map<string, number>();
  for (const p of VCLIP_ACTIONS_PLUGINS) counts.set(p.id, 0);
  const roleTotals: Record<string, number> = { anchor: 0, memory_solo: 0, memory_duo: 0, emotion_burst: 0 };

  let totalSlots = 0;
  for (let m = 0; m < moods.length; m++) {
    for (let s = 0; s < 50; s++) {
      const seed = 10000 + m * 1000 + s * 37;
      const slots = buildTestSlots(16, seed);
      const plan = resolveSongScenePlan({
        seed,
        moodId: moods[m],
        cast: 'girl',
        slots,
        plugins: VCLIP_ACTIONS_PLUGINS,
      });
      // Every song obeys mandatory duo rules & determinism
      const replay = resolveSongScenePlan({ seed, moodId: moods[m], cast: 'girl', slots, plugins: VCLIP_ACTIONS_PLUGINS });
      assert.deepEqual(plan, replay);
      assert.ok(plan.filter((x) => x.role === 'memory_duo').length >= 2);
      for (let i = 1; i < plan.length; i++) {
        assert.notEqual(plan[i].actionId, plan[i - 1].actionId);
        assert.ok(!(plan[i].role === 'memory_duo' && plan[i - 1].role === 'memory_duo'));
      }
      for (const r of plan) {
        counts.set(r.actionId, (counts.get(r.actionId) ?? 0) + 1);
        roleTotals[r.role]++;
        totalSlots++;
      }
    }
  }

  const dead = [...counts.entries()].filter(([, c]) => c === 0).map(([id]) => id);
  assert.deepEqual(dead, [], `expected 0 dead scenes across 200 songs, found: ${dead.join(', ')}`);

  const pct = (k: string) => (roleTotals[k] / totalSlots) * 100;
  assert.ok(pct('anchor') >= 28 && pct('anchor') <= 38, `anchor out of range: ${pct('anchor').toFixed(1)}%`);
  assert.ok(pct('memory_solo') >= 28 && pct('memory_solo') <= 40, `memory_solo out of range: ${pct('memory_solo').toFixed(1)}%`);
  assert.ok(pct('memory_duo') >= 15 && pct('memory_duo') <= 22, `memory_duo out of range: ${pct('memory_duo').toFixed(1)}%`);
  assert.ok(pct('emotion_burst') >= 11 && pct('emotion_burst') <= 20, `emotion_burst out of range: ${pct('emotion_burst').toFixed(1)}%`);

  // No single scene dominates the catalog (> 10% of all slots)
  for (const [id, c] of counts.entries()) {
    assert.ok(c / totalSlots < 0.1, `scene ${id} dominated: ${c}/${totalSlots}`);
  }
});
