import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPLASH_COLORS,
  buildBatch1SceneSpec,
  buildTourMomentsPlan,
  createVarietyBag,
  extractTourVarietyHistory,
  mulberry32,
  rerollTourMomentsForLoop,
} from './index.ts';
import type { CustomQuizItemMeta } from '../customQuiz/types.ts';

const BASE = {
  segmentIndex: 0,
  x: 10,
  z: 20,
  rotY: 0.4,
  distAlongTour: 100,
  segmentLength: 50,
  adExclusionRadiusM: 10,
};

test('color_splash avoids runner initial color and never repeats consecutive colors', () => {
  const initHex = SPLASH_COLORS[0].hex;
  const bag = createVarietyBag(undefined, initHex);
  const rng = mulberry32(4242);
  let prevHex = initHex;
  const seen = new Set<string>();

  for (let i = 0; i < SPLASH_COLORS.length * 2; i += 1) {
    const spec = buildBatch1SceneSpec(`c_${i}`, 'color_splash', BASE, rng, undefined, bag);
    assert.ok(spec.colorHex, 'color_splash must include colorHex');
    assert.notEqual(
      spec.colorHex.toLowerCase(),
      prevHex.toLowerCase(),
      `step ${i} repeated color ${spec.colorHex}`,
    );
    seen.add(spec.colorHex.toLowerCase());
    prevHex = spec.colorHex;
  }
  assert.ok(seen.size >= SPLASH_COLORS.length - 1, `expected broad palette coverage, got ${seen.size}`);
});

test('garage_match rotates across all 8 splash colors instead of only the first 4', () => {
  const bag = createVarietyBag();
  const rng = mulberry32(9001);
  const seen = new Set<string>();
  for (let i = 0; i < 8; i += 1) {
    const spec = buildBatch1SceneSpec(`g_${i}`, 'garage_match', BASE, rng, undefined, bag);
    assert.ok(spec.colorNameEn);
    seen.add(spec.colorNameEn.toLowerCase());
  }
  assert.equal(seen.size, SPLASH_COLORS.length);
});

test('shadow_stop and sound_mystery draw without repeating until the pool is exhausted', () => {
  const bag = createVarietyBag();
  const rng = mulberry32(1337);
  const seen = new Set<string>();
  let prevAsset = '';

  for (let i = 0; i < 15; i += 1) {
    const kind = i % 2 === 0 ? 'shadow_stop' : 'sound_mystery';
    const spec = buildBatch1SceneSpec(`q_${i}`, kind, BASE, rng, undefined, bag);
    assert.ok(spec.targetAssetId, `${kind} must have targetAssetId`);
    assert.notEqual(spec.targetAssetId, prevAsset, 'consecutive quiz items must differ');
    assert.equal(seen.has(spec.targetAssetId), false, `duplicate ${spec.targetAssetId} before pool exhausted`);
    seen.add(spec.targetAssetId);
    prevAsset = spec.targetAssetId;
  }
  assert.equal(seen.size, 15);

  // Next draw recycles cleanly without immediate repeat
  const next = buildBatch1SceneSpec('q_wrap', 'sound_mystery', BASE, rng, undefined, bag);
  assert.ok(next.targetAssetId);
  assert.notEqual(next.targetAssetId, prevAsset);
});

test('single custom quiz item is not repeated across back-to-back quiz stops', () => {
  const singleCustom: CustomQuizItemMeta[] = [
    {
      id: 'cust_one',
      label: 'Gitar',
      hint: 'Alat musik petik',
      soundCue: 'STRUM',
      target: 'both',
      accentColor: '#f59e0b',
      hasImage: true,
      hasAudio: true,
      createdAt: 1,
    },
  ];
  const bag = createVarietyBag();
  const rng = () => 0.1; // always prefers custom when eligible
  const first = buildBatch1SceneSpec('c1', 'sound_mystery', BASE, rng, singleCustom, bag);
  assert.equal(first.customItemId, 'cust_one');
  const second = buildBatch1SceneSpec('c2', 'shadow_stop', BASE, rng, singleCustom, bag);
  assert.notEqual(second.customItemId, 'cust_one');
  assert.ok(second.targetAssetId, 'should fall back to built-in catalog when custom exhausted');
});

test('rerollTourMomentsForLoop changes color, shadow, and sound payloads across laps in A-Z and Shape modes', () => {
  const waypoints = Array.from({ length: 12 }, (_, i) => ({ x: i * 160, y: 0, z: 0 }));
  for (const kind of ['az', 'shapes'] as const) {
    const plan0 = buildTourMomentsPlan({
      kind,
      lang: 'id',
      runnerId: 'runner_1',
      waypoints,
      initialColorHex: '#ef4444',
      wordRoutes: [
        {
          word: 'TEST',
          wordIndex: 0,
          wordTotal: 1,
          interludeSegmentIndex: 2,
          interludeKinds: ['color_splash', 'shadow_stop', 'sound_mystery', 'garage_match'],
        },
      ],
      seed: 5150,
      seq: 1,
    });
    const mColor0 = plan0.moments.find((m) => m.kind === 'color_splash')!;
    const mShadow0 = plan0.moments.find((m) => m.kind === 'shadow_stop')!;
    const mSound0 = plan0.moments.find((m) => m.kind === 'sound_mystery')!;
    assert.notEqual(mColor0.colorHex?.toLowerCase(), '#ef4444');
    assert.notEqual(mShadow0.targetAssetId, mSound0.targetAssetId);

    const plan1 = rerollTourMomentsForLoop(plan0, 1, { currentColorHex: mColor0.colorHex });
    const mColor1 = plan1.moments.find((m) => m.kind === 'color_splash')!;
    const mShadow1 = plan1.moments.find((m) => m.kind === 'shadow_stop')!;
    const mSound1 = plan1.moments.find((m) => m.kind === 'sound_mystery')!;

    assert.equal(mColor1.id, mColor0.id);
    assert.equal(mColor1.x, mColor0.x);
    assert.equal(mColor1.z, mColor0.z);
    assert.notEqual(mColor1.colorHex?.toLowerCase(), mColor0.colorHex?.toLowerCase());
    assert.notEqual(mShadow1.targetAssetId, mShadow0.targetAssetId);
    assert.notEqual(mSound1.targetAssetId, mSound0.targetAssetId);
    assert.notEqual(mShadow1.targetAssetId, mSound1.targetAssetId);

    // Cross-episode history avoids repeating the previous plan's picks
    const hist = extractTourVarietyHistory(plan1);
    assert.ok(hist.recentColors && hist.recentColors.length >= 1);
    assert.ok(hist.recentMysteryAssets && hist.recentMysteryAssets.length >= 2);
  }
});
