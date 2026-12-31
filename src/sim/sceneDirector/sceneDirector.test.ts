import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUR_SCENE_LIST, TOUR_SCENE_MANIFESTS } from '../../scenes/registry.generated.ts';
import {
  detectSegmentContext,
  scoreSceneForContext,
  selectTourScenes,
  type SceneSegmentContextInput,
} from './index.ts';

function makeSegments(count: number, len = 34): SceneSegmentContextInput[] {
  let d = 0;
  return Array.from({ length: count }, (_, i) => {
    const seg: SceneSegmentContextInput = {
      index: i,
      ax: i * len,
      az: 0,
      bx: (i + 1) * len,
      bz: 0,
      len,
      startDist: d,
      totalDist: count * len,
    };
    d += len;
    return seg;
  });
}

test('scene plugin registry contains all 33 roadmap scene plugin manifests with valid adExclusionRadiusM', () => {
  const expected = [
    'animal_crossing',
    'ball_pit_drop',
    'billboard_flythrough',
    'bridge_count',
    'car_wash',
    'color_splash',
    'crane_drop',
    'delivery_dropoff',
    'domino_chain',
    'drawbridge_boat',
    'drive_thru_order',
    'falling_boulder_dodge',
    'fragile_bridge',
    'garage_match',
    'hide_and_seek_peek',
    'ice_slide_drift',
    'jump_ramp_ring',
    'magnet_collect',
    'mud_pit',
    'mystery_box_smash',
    'pattern_train',
    'pit_stop_refuel',
    'rail_crossing',
    'rocket_countdown',
    'shadow_stop',
    'size_gate',
    'sound_mystery',
    'speed_bump_bounce',
    'spot_the_impostor',
    'squeeze_gate',
    'toll_gate_count',
    'traffic_light',
    'tunnel_surprise',
  ];
  assert.deepEqual(TOUR_SCENE_LIST.map((m) => m.id), expected);
  for (const m of TOUR_SCENE_LIST) {
    assert.ok(m.adExclusionRadiusM >= 8, `${m.id} must reserve reklame clearance`);
    assert.ok(m.weight > 0);
    assert.ok(m.durationSec > 0);
  }
});

test('water_gap strongly boosts bridge_count and chain rule mud_pit strongly boosts car_wash', () => {
  const bridge = TOUR_SCENE_MANIFESTS.bridge_count;
  const wash = TOUR_SCENE_MANIFESTS.car_wash;
  const waterScore = scoreSceneForContext(bridge, ['water_gap'], null, 1, 0, false, true);
  const flatScore = scoreSceneForContext(bridge, ['wide_flat'], null, 1, 0, false, true);
  assert.ok(waterScore > flatScore * 4, `expected water boost (${waterScore}) >> flat (${flatScore})`);

  const chainedWash = scoreSceneForContext(wash, ['wide_flat'], 'mud_pit', 1, 0, false, true);
  const normalWash = scoreSceneForContext(wash, ['wide_flat'], null, 1, 0, false, true);
  assert.ok(chainedWash > normalWash * 3, 'mud_pit -> car_wash chain must multiply weight');

  const tags = detectSegmentContext({
    index: 1, ax: 0, az: 0, bx: 30, bz: 0, len: 30, startDist: 80, totalDist: 160,
    hasWaterGap: true, slopeDelta: 2.5,
  });
  assert.ok(tags.includes('water_gap'));
  assert.ok(tags.includes('slope'));
  assert.ok(tags.includes('long_straight'));
  assert.ok(tags.includes('mid_tour'));
});

test('selectTourScenes produces varied non-modulus sequences across seeds and respects anti-repeat openings', () => {
  const segs = makeSegments(20, 32);
  const signatures = new Set<string>();
  for (let seed = 1; seed <= 12; seed += 1) {
    const res = selectTourScenes({ tourKind: 'az', segments: segs, seed: seed * 137 + 19, targetCount: 5 });
    assert.ok(res.picks.length >= 2);
    // No back-to-back duplicates unless pool exhausted
    for (let i = 1; i < res.picks.length; i += 1) {
      assert.notEqual(res.picks[i].sceneId, res.picks[i - 1].sceneId);
    }
    signatures.add(res.picks.map((p) => p.sceneId).join('>'));
  }
  assert.ok(signatures.size >= 8, `expected high episode variety, got ${signatures.size}`);

  // Anti-repeat opening penalty check
  let repeatedCount = 0;
  for (let s = 1; s <= 20; s += 1) {
    const res = selectTourScenes({
      tourKind: 'shapes',
      segments: segs,
      seed: s * 31 + 7,
      recentOpeningIds: ['car_wash'],
      moodId: 'classic_variety',
    });
    if (res.openingSceneId === 'car_wash') repeatedCount += 1;
  }
  assert.ok(repeatedCount <= 2, `anti-repeat should suppress recent opening scene (got ${repeatedCount}/20)`);
});

test('scene chains trigger sound_mystery after animal_crossing with high probability', () => {
  const segs = makeSegments(12, 30);
  let mysteryFirst = 0;
  for (let s = 1; s <= 100; s += 1) {
    const res = selectTourScenes({
      tourKind: 'az',
      segments: segs,
      seed: s * 53,
      initialPrevSceneId: 'animal_crossing',
      moodId: 'classic_variety',
    });
    if (res.picks[0]?.sceneId === 'sound_mystery') mysteryFirst += 1;
  }
  assert.ok(mysteryFirst >= 10, `expected animal_crossing -> sound_mystery chain boost >= 3x uniform (got ${mysteryFirst}/100)`);
});
