import test from 'node:test';
import assert from 'node:assert/strict';
import { VCLIP_ACTIONS, VCLIP_MOOD_LIST } from './presets.ts';
import { FASE12_VCLIP_ACTIONS } from './presetsFase12.ts';
import { FASE12_ACTION_EXPRESSIONS } from './fase12ActionExpressions.ts';
import { VCLIP_EXPRESSION_SPECS } from './expressions.ts';
import { resolveActionExpression } from './actionExpressions.ts';
import { resolveSongScenePlan } from './sceneSelector.ts';
import { VCLIP_ACTIONS_PLUGINS } from '../../vclip/registry.generated.ts';
import { FASE12_DUO_ACTIONS } from '../../vclip/actions/fase12DuoActions.ts';
import { FASE12_SOLO_ACTIONS } from '../../vclip/actions/fase12SoloActions.ts';
import type { VClipCharacterRig } from '../../vclip/characters/index.ts';

function makeMockRig(): VClipCharacterRig {
  const vec = () => ({ x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } });
  const node = () => ({ position: vec(), rotation: vec() });
  return {
    hips: node(), spine: node(), head: node(),
    leftShoulder: node(), leftElbow: node(),
    rightShoulder: node(), rightElbow: node(),
    leftHip: node(), leftKnee: node(),
    rightHip: node(), rightKnee: node(),
  } as unknown as VClipCharacterRig;
}

const ONE_SHOT_IDS = [
  'duo_claw_machine', 'duo_share_earphone', 'duo_love_lock', 'duo_wish_ribbon',
  'duo_wipe_rain', 'duo_share_jacket', 'duo_draw_sand', 'duo_release_lantern',
  'duo_grab_hand', 'duo_throw_ring', 'duo_door_apart', 'duo_brush_past', 'duo_turn_off_light',
  'duo_pinky_promise', 'duo_pull_train', 'duo_walk_gate', 'duo_release_balloon',
  'foggy_window_write', 'look_calendar', 'toss_phone_bed', 'push_chair',
  'crumple_paper', 'drop_photo_frame', 'kneel_exhausted', 'play_vinyl',
  'light_candle', 'feed_stray_cat', 'open_gate_out', 'climb_rooftop_stairs',
  'tag_suitcase', 'turn_on_lamp',
] as const;

test('Fase 12 adds 59 new plugins (34 duo + 25 solo) reaching 148 total actions', () => {
  assert.equal(FASE12_VCLIP_ACTIONS.length, 59);
  assert.equal(Object.keys(FASE12_DUO_ACTIONS).length, 34);
  assert.equal(Object.keys(FASE12_SOLO_ACTIONS).length, 25);
  assert.equal(VCLIP_ACTIONS.length, 168);
  assert.equal(VCLIP_ACTIONS_PLUGINS.length, 168);

  const pluginMap = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  for (const act of FASE12_VCLIP_ACTIONS) {
    const plugin = pluginMap.get(act.id);
    assert.ok(plugin, `Missing generated plugin manifest for ${act.id}`);
    assert.equal(Boolean(plugin.duoOnly), Boolean(act.duoOnly), `duoOnly mismatch for ${act.id}`);
    assert.ok(act.id in FASE12_ACTION_EXPRESSIONS, `Missing expression mapping for ${act.id}`);
    const expr = resolveActionExpression(act.id, 'verse', false);
    assert.ok(expr in VCLIP_EXPRESSION_SPECS, `Invalid expression ${expr} for ${act.id}`);
  }
});

test('Fase 12 one-shot [SEKALI] actions remain settled and do not rewind or loop', () => {
  const allFns = { ...FASE12_DUO_ACTIONS, ...FASE12_SOLO_ACTIONS };
  for (const id of ONE_SHOT_IDS) {
    const fn = allFns[id];
    assert.ok(fn, `Missing pose function for ${id}`);
    const rA = makeMockRig(); fn(rA, 12.0, 0, 0, 0, 12.0);
    const rB = makeMockRig(); fn(rB, 12.0, 0, 0, 0, 28.0);
    // Same t, different large localSec: core settled joints must match identically
    assert.equal(rA.hips.position.y, rB.hips.position.y, `${id} hips rewound between 12s and 28s`);
    assert.equal(rA.spine.rotation.x, rB.spine.rotation.x, `${id} spine rewound between 12s and 28s`);
    assert.equal(rA.rightShoulder.rotation.x, rB.rightShoulder.rotation.x, `${id} rightShoulder rewound between 12s and 28s`);
  }
});

test('Fase 12 actions work smoothly inside deterministic sceneSelector across all 8 moods', () => {
  const slots = Array.from({ length: 16 }, (_, i) => ({
    slotIndex: i, intervalSec: i % 3 === 0 ? 4 : i % 2 === 0 ? 8 : 12,
    energy01: i >= 8 && i <= 11 ? 0.9 : 0.4, isChorus: i >= 8 && i <= 11,
  }));
  for (const mood of VCLIP_MOOD_LIST) {
    const plan = resolveSongScenePlan({
      seed: 202612, moodId: mood.id, cast: 'girl', slots, plugins: VCLIP_ACTIONS_PLUGINS,
    });
    assert.equal(plan.length, 16);
    for (let i = 1; i < plan.length; i++) {
      assert.notEqual(plan[i].actionId, plan[i - 1].actionId);
      assert.ok(!(plan[i].role === 'memory_duo' && plan[i - 1].role === 'memory_duo'));
    }
  }
});
