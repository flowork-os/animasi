import test from 'node:test';
import assert from 'node:assert/strict';
import { VCLIP_EXPRESSION_LIST, VCLIP_EXPRESSION_SPECS, type VClipExpressionId } from './expressions.ts';
import { resolveActionExpression } from './actionExpressions.ts';
import { evaluateCharacterActing } from './storyArc.ts';
import { VCLIP_ACTIONS, VCLIP_MOOD_LIST } from './presets.ts';
import { buildMoodEmotionPool, resolveSongScenePlan } from './sceneSelector.ts';
import { VCLIP_ACTIONS_PLUGINS } from '../../vclip/registry.generated.ts';

const CORE_12: readonly VClipExpressionId[] = [
  'neutral', 'happy', 'sad', 'singing', 'angry', 'fear',
  'surprise', 'shy', 'crying', 'determined', 'longing', 'relieved',
];

const FASE11_NEW_19: readonly VClipExpressionId[] = [
  'disgust',
  'love', 'awe', 'hopeful', 'proud', 'grateful', 'excited',
  'heartbroken', 'disappointed', 'lonely', 'regretful', 'empty', 'nostalgic',
  'anxious', 'jealous', 'suspicious', 'confused', 'frustrated', 'overwhelmed',
];

test('Fase 11: expression catalog has 31 unique valid expressions (12 core + 19 roadmap #44-#62)', () => {
  assert.equal(VCLIP_EXPRESSION_LIST.length, 31);
  assert.equal(Object.keys(VCLIP_EXPRESSION_SPECS).length, 31);

  const ids = VCLIP_EXPRESSION_LIST.map((e) => e.id);
  assert.equal(new Set(ids).size, 31);

  for (const id of [...CORE_12, ...FASE11_NEW_19]) {
    assert.ok(ids.includes(id), `Missing expression in list: ${id}`);
    const spec = VCLIP_EXPRESSION_SPECS[id];
    assert.ok(spec, `Missing visual spec for: ${id}`);
    assert.ok(Number.isFinite(spec.browTiltRad));
    assert.ok(Number.isFinite(spec.browOffsetY));
    assert.ok(Number.isFinite(spec.eyeScaleY) && spec.eyeScaleY > 0);
    assert.ok(Number.isFinite(spec.mouthScaleX) && spec.mouthScaleX > 0);
    assert.ok(Number.isFinite(spec.mouthScaleY) && spec.mouthScaleY > 0);
  }
});

test('Fase 11: every expression has a distinct visual spec signature and round-trips through evaluateCharacterActing', () => {
  const signatures = new Map<string, string>();
  for (const entry of VCLIP_EXPRESSION_LIST) {
    const s = VCLIP_EXPRESSION_SPECS[entry.id];
    const sig = [
      s.browTiltRad.toFixed(3),
      s.browOffsetY.toFixed(3),
      s.eyeScaleY.toFixed(3),
      s.mouthScaleX.toFixed(3),
      s.mouthScaleY.toFixed(3),
      (s.leftBrowTiltOffset ?? 0).toFixed(3),
      (s.rightBrowTiltOffset ?? 0).toFixed(3),
      (s.leftBrowOffsetYDelta ?? 0).toFixed(4),
      (s.rightBrowOffsetYDelta ?? 0).toFixed(4),
      (s.leftEyeScaleYMul ?? 1).toFixed(3),
      (s.rightEyeScaleYMul ?? 1).toFixed(3),
      (s.mouthOffsetX ?? 0).toFixed(4),
      (s.mouthTiltRad ?? 0).toFixed(3),
      (s.headPitchOffset ?? 0).toFixed(3),
      (s.blinkRateMul ?? 1).toFixed(2),
    ].join('|');
    assert.ok(!signatures.has(sig), `Duplicate visual spec signature between ${signatures.get(sig)} and ${entry.id}`);
    signatures.set(sig, entry.id);

    const state = evaluateCharacterActing(1.0, 'verse', 'walk_normal', false, 0.3, 0, entry.id);
    assert.equal(state.expression, entry.id);
    assert.equal(state.browTiltRad, s.browTiltRad);
    assert.equal(state.headPitchOffset, s.headPitchOffset ?? 0);
    assert.ok(state.mouthOpen01 >= 0 && state.mouthOpen01 <= 1);
  }
});

test('Fase 11: asymmetric expressions declare non-zero brow/eye/mouth asymmetry', () => {
  assert.notEqual(VCLIP_EXPRESSION_SPECS.disgust.leftEyeScaleYMul, VCLIP_EXPRESSION_SPECS.disgust.rightEyeScaleYMul);
  assert.ok((VCLIP_EXPRESSION_SPECS.disgust.mouthTiltRad ?? 0) < 0);

  assert.notEqual(VCLIP_EXPRESSION_SPECS.suspicious.leftBrowOffsetYDelta, VCLIP_EXPRESSION_SPECS.suspicious.rightBrowOffsetYDelta);
  assert.notEqual(VCLIP_EXPRESSION_SPECS.suspicious.leftEyeScaleYMul, VCLIP_EXPRESSION_SPECS.suspicious.rightEyeScaleYMul);

  assert.notEqual(VCLIP_EXPRESSION_SPECS.confused.leftBrowTiltOffset, VCLIP_EXPRESSION_SPECS.confused.rightBrowTiltOffset);
  assert.notEqual(VCLIP_EXPRESSION_SPECS.confused.leftBrowOffsetYDelta, VCLIP_EXPRESSION_SPECS.confused.rightBrowOffsetYDelta);

  assert.ok((VCLIP_EXPRESSION_SPECS.proud.mouthTiltRad ?? 0) > 0);
  assert.ok((VCLIP_EXPRESSION_SPECS.proud.headPitchOffset ?? 0) < 0);
  assert.ok((VCLIP_EXPRESSION_SPECS.jealous.mouthOffsetX ?? 0) !== 0);
  assert.ok((VCLIP_EXPRESSION_SPECS.jealous.mouthTiltRad ?? 0) < 0);
});

test('Fase 11: blink pacing accelerates when anxious/overwhelmed and slows when empty/lonely', () => {
  assert.ok((VCLIP_EXPRESSION_SPECS.anxious.blinkRateMul ?? 1) > 1.4);
  assert.ok((VCLIP_EXPRESSION_SPECS.overwhelmed.blinkRateMul ?? 1) > 1.2);
  assert.ok((VCLIP_EXPRESSION_SPECS.empty.blinkRateMul ?? 1) < 0.7);
  assert.ok((VCLIP_EXPRESSION_SPECS.lonely.blinkRateMul ?? 1) < 0.85);

  const anxiousPeriod = 3.85 / (VCLIP_EXPRESSION_SPECS.anxious.blinkRateMul ?? 1);
  const anxiousBlink = evaluateCharacterActing(anxiousPeriod - 0.2, 'verse', 'walk_normal', false, 0.2, 0, 'anxious');
  const emptyBlink = evaluateCharacterActing(anxiousPeriod - 0.2, 'verse', 'walk_normal', false, 0.2, 0, 'empty');
  assert.ok(anxiousBlink.blink01 > 0.5, `Expected anxious to blink around ${anxiousPeriod - 0.2}s`);
  assert.equal(emptyBlink.blink01, 0, 'Expected empty not to blink at fast anxious interval');
});

test('Fase 11: all 168 actions and all 8 moods map cleanly to valid expressions', () => {
  const mappedNew = new Set<VClipExpressionId>();
  for (const act of VCLIP_ACTIONS) {
    const expr = resolveActionExpression(act.id, 'verse', false, 'senja_nostalgia');
    assert.ok(expr in VCLIP_EXPRESSION_SPECS, `Action ${act.id} mapped to unknown expression ${expr}`);
    if (FASE11_NEW_19.includes(expr)) mappedNew.add(expr);
  }
  for (const id of FASE11_NEW_19) {
    assert.ok(mappedNew.has(id), `Expected at least one action to map to new expression: ${id}`);
  }

  // Intro no longer forces 'sad' across cheerful/peaceful moods
  assert.equal(resolveActionExpression('walk_normal', 'intro', false, 'ceria_musim_semi'), 'happy');
  assert.equal(resolveActionExpression('walk_normal', 'intro', false, 'fajar_damai'), 'relieved');
  assert.equal(resolveActionExpression('walk_normal', 'intro', false, 'senja_nostalgia'), 'longing');
  assert.equal(resolveActionExpression('walk_normal', 'intro', false, 'galau_hujan'), 'sad');

  // Specific new conflict/disgust mappings
  assert.equal(resolveActionExpression('sweep_desk', 'verse', false), 'disgust');
  assert.equal(resolveActionExpression('duo_jealous', 'verse', false), 'jealous');
  assert.equal(resolveActionExpression('duo_awkward_meet', 'verse', false), 'suspicious');
  assert.equal(resolveActionExpression('cover_face', 'verse', false), 'overwhelmed');

  // Every mood emotion pool contains only valid expression IDs and resolves cleanly in sceneSelector
  const slots = Array.from({ length: 10 }, (_, i) => ({
    slotIndex: i,
    intervalSec: i % 2 === 0 ? 6 : 8,
    energy01: i >= 6 ? 0.8 : 0.4,
    isChorus: i === 6 || i === 7,
  }));
  for (const mood of VCLIP_MOOD_LIST) {
    const pool = buildMoodEmotionPool(mood.id);
    assert.ok(pool.length >= 6, `Mood ${mood.id} emotion pool too small`);
    for (const tag of pool) {
      assert.ok(tag in VCLIP_EXPRESSION_SPECS, `Mood ${mood.id} references unknown emotion tag ${tag}`);
    }
    const plan = resolveSongScenePlan({
      seed: 1234,
      moodId: mood.id,
      cast: 'girl',
      slots,
      plugins: VCLIP_ACTIONS_PLUGINS,
    });
    assert.equal(plan.length, 10);
    for (const p of plan) {
      assert.ok(p.dominantEmotion in VCLIP_EXPRESSION_SPECS);
    }
  }
});
