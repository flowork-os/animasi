import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_MODE_ORDER,
  AD_MODE_POLICY_TABLE,
  MRC_MIN_VIEWABLE_SEC,
  SHORTS_GATE_CLEARANCE_Y_M,
  SHORTS_GATE_DRIVE_HALF_SPAN_M,
  SHORTS_GATE_MAX_BOARD_W_M,
  extractMapAdAnchors,
  isAdCampaignActive,
  resolveEffectiveAdVideoFormat,
  resolveSideAnchorPlacement,
  validateAdPlacements,
} from './adPlatform.ts';
import {
  DEFAULT_AD_BILLBOARDS_CONFIG,
  computeAdBillboardPlacements,
  computeShortsGateMetrics,
  createDefaultAdItem,
  exportAdCampaignsJson,
  importAdCampaignsJson,
  shouldProtectAdBillboard,
} from './adBillboards.ts';
import {
  computeProjectedCoverageRatio,
  computeShortsNdcClipHalfX,
  createProofOfPlayStore,
  exportProofOfPlayCsv,
  recordVisibilitySample,
  summarizeProofOfPlay,
} from './adProofOfPlay.ts';

test('AD_MODE_POLICY_TABLE defines deterministic SSOT rules for all 7 modes', () => {
  assert.deepEqual(AD_MODE_ORDER, ['colors', 'spell', 'az', 'shapes', 'quiz', 'manual', 'vclip']);
  assert.equal(AD_MODE_POLICY_TABLE.colors.everyN, 1);
  assert.equal(AD_MODE_POLICY_TABLE.spell.everyN, 1);
  assert.equal(AD_MODE_POLICY_TABLE.spell.alternateSides, true);
  assert.equal(AD_MODE_POLICY_TABLE.az.everyN, 5);
  assert.equal(AD_MODE_POLICY_TABLE.az.cycleOffset, 4);
  assert.equal(AD_MODE_POLICY_TABLE.shapes.everyN, 5);
  assert.equal(AD_MODE_POLICY_TABLE.shapes.cycleOffset, 4);
  assert.equal(AD_MODE_POLICY_TABLE.quiz.everyN, 3);
  assert.equal(AD_MODE_POLICY_TABLE.quiz.maxBillboards, 12);
  assert.equal(AD_MODE_POLICY_TABLE.manual.respectPsychSpacing, true);
  assert.equal(AD_MODE_POLICY_TABLE.manual.protectByDefault, false);
  assert.equal(AD_MODE_POLICY_TABLE.vclip.protectByDefault, true);
  assert.equal(AD_MODE_POLICY_TABLE.vclip.maxBillboards, 4);
  for (const mk of AD_MODE_ORDER) {
    assert.ok(AD_MODE_POLICY_TABLE[mk].maxBillboards >= 1);
  }
});

test('resolveSideAnchorPlacement flips to opposite side around branding zones and skips only when both blocked', () => {
  const blockRight = [{ x: 12, z: -1.4, radius: 8 }];
  const flipped = resolveSideAnchorPlacement({
    targetX: 0,
    targetZ: 0,
    targetRotY: 0,
    objectHalfW: 4.2,
    localZOffset: -1.4,
    preferredSide: 1,
    boardWWorld: 9.36,
    safeHalf: 200,
    brandingZones: blockRight,
  });
  assert.ok(flipped !== null);
  assert.equal(flipped.side, -1);
  assert.equal(flipped.flipped, true);
  assert.ok(flipped.x < -8);
  assert.ok(flipped.rotY > 0); // tilted inward toward center

  const bothBlocked = resolveSideAnchorPlacement({
    targetX: 0,
    targetZ: 0,
    targetRotY: 0,
    objectHalfW: 4.2,
    localZOffset: -1.4,
    preferredSide: 1,
    boardWWorld: 9.36,
    safeHalf: 200,
    brandingZones: [{ x: 0, z: 0, radius: 46 }],
  });
  assert.equal(bothBlocked, null);
});

test('isAdCampaignActive honors pause toggle, date window, and mode targeting', () => {
  const now = new Date('2026-12-29T12:00:00Z').getTime();
  assert.equal(isAdCampaignActive({ paused: true }, now, 'colors'), false);
  assert.equal(isAdCampaignActive({ startAt: '2026-12-30' }, now, 'colors'), false);
  assert.equal(isAdCampaignActive({ endAt: '2026-12-28' }, now, 'colors'), false);
  assert.equal(isAdCampaignActive({ startAt: '2026-12-01', endAt: '2026-12-31' }, now, 'colors'), true);
  assert.equal(isAdCampaignActive({ targetModes: ['colors', 'spell'] }, now, 'az'), false);
  assert.equal(isAdCampaignActive({ targetModes: ['colors', 'spell'] }, now, 'spell'), true);
  assert.equal(isAdCampaignActive({}, now, 'manual'), true);
});

test('extractMapAdAnchors derives standardized anchors from any map objects and route', () => {
  const anchors = extractMapAdAnchors(
    [
      { id: 't1', assetId: 'color_tunnel', position: { x: 10, y: 0, z: 20 }, rotationY: 0.5 },
      { id: 'l1', assetId: 'letter_block', position: { x: -30, y: 0, z: 15 }, decalText: 'A' },
      { id: 'g1', assetId: 'ring_gate', position: { x: 50, y: 0, z: -40 } },
      { id: 'hidden', assetId: 'letter_block', position: { x: 0, y: 0, z: 0 }, visible: false },
    ],
    [
      { x: 0, z: 0 },
      { x: 0, z: -20 },
      { x: 0, z: -40 },
    ],
  );
  assert.ok(anchors.some((a) => a.kind === 'wash_station' && a.anchorId === 'anchor_wash_t1'));
  assert.ok(anchors.some((a) => a.kind === 'edu_target' && a.anchorId === 'anchor_edu_l1'));
  assert.ok(anchors.some((a) => a.kind === 'checkpoint' && a.anchorId === 'anchor_cp_g1'));
  assert.ok(anchors.some((a) => a.kind === 'roadside'));
  assert.ok(!anchors.some((a) => a.anchorId.includes('hidden')));
});

test('validateAdPlacements flags branding violations, out-of-bounds, and too-close quiz slots', () => {
  const report = validateAdPlacements(
    [
      { instanceId: 'a', x: 0, z: 0 },
      { instanceId: 'b', x: 20, z: 0 },
      { instanceId: 'c', x: 999, z: 0 },
    ],
    400,
    [{ x: 0, z: 0, radius: 46 }],
    'quiz',
  );
  assert.equal(report.ok, false);
  assert.ok(report.issues.some((i) => i.code === 'inside_branding'));
  assert.ok(report.issues.some((i) => i.code === 'out_of_bounds'));
  assert.ok(report.issues.some((i) => i.code === 'too_close'));

  const clean = validateAdPlacements(
    [
      { instanceId: 'p1', x: -120, z: 80 },
      { instanceId: 'p2', x: 120, z: 80 },
    ],
    400,
    [{ x: 0, z: 0, radius: 46 }],
    'quiz',
  );
  assert.equal(clean.ok, true);
  assert.equal(clean.issues.length, 0);
});

test('shouldProtectAdBillboard and campaign JSON import/export round-trip cleanly', () => {
  const cfg = {
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    protectInEdu: true,
    items: [
      createDefaultAdItem('text', {
        id: 'sp1',
        campaignId: 'brand_x',
        text: 'BRAND X',
        paused: true,
        protectedSlot: true,
        startAt: '2026-12-01',
        endAt: '2026-12-31',
        targetModes: ['colors', 'quiz'],
      }),
    ],
  };
  assert.equal(shouldProtectAdBillboard({}, cfg, 'colors'), true);
  assert.equal(shouldProtectAdBillboard({}, cfg, 'manual'), false);
  assert.equal(shouldProtectAdBillboard({ protectedSlot: true }, { protectInEdu: false }, 'manual'), true);
  assert.equal(shouldProtectAdBillboard({}, { protectInEdu: false }, 'colors'), false);

  const json = exportAdCampaignsJson(cfg);
  const restored = importAdCampaignsJson(json);
  assert.ok(restored !== null);
  assert.equal(restored.items.length, 1);
  assert.equal(restored.items[0].campaignId, 'brand_x');
  assert.equal(restored.items[0].paused, true);
  assert.equal(restored.items[0].protectedSlot, true);
  assert.deepEqual(restored.items[0].targetModes, ['colors', 'quiz']);
  assert.equal(importAdCampaignsJson('{invalid'), null);
});

test('Proof of Play counts IAB/MRC viewable impressions once per continuous >=1s pass and exports CSV', () => {
  assert.equal(computeProjectedCoverageRatio(-0.5, 0.5, -0.5, 0.5), 1);
  assert.ok(Math.abs(computeProjectedCoverageRatio(0.6, 1.4, -0.5, 0.5) - 0.5) < 1e-9);
  assert.ok(Math.abs(computeProjectedCoverageRatio(0.8, 1.8, -0.5, 0.5) - 0.2) < 1e-9);
  assert.equal(computeProjectedCoverageRatio(-0.5, 0.5, -0.5, 0.5, true), 0);

  const store = createProofOfPlayStore();
  let counted = 0;
  for (let i = 0; i < 6; i++) {
    const hit = recordVisibilitySample(store, {
      instanceId: 'slot_1',
      campaignId: 'camp_a',
      label: 'Kopi Santai',
      mode: 'colors',
      mapId: 'padang',
      coverageRatio: 0.72,
      dtSec: 0.25,
      nowIso: '2026-12-29T12:00:00Z',
    });
    if (hit) counted += 1;
  }
  assert.equal(counted, 1);
  assert.ok(store.entries['camp_a::colors::padang'].viewableSeconds >= MRC_MIN_VIEWABLE_SEC);

  // Brief exit resets continuity so next full >=1s pass counts as a 2nd impression
  recordVisibilitySample(store, {
    instanceId: 'slot_1',
    campaignId: 'camp_a',
    label: 'Kopi Santai',
    mode: 'colors',
    mapId: 'padang',
    coverageRatio: 0.1,
    dtSec: 0.25,
  });
  let countedSecond = 0;
  for (let i = 0; i < 5; i++) {
    if (
      recordVisibilitySample(store, {
        instanceId: 'slot_1',
        campaignId: 'camp_a',
        label: 'Kopi Santai',
        mode: 'colors',
        mapId: 'padang',
        coverageRatio: 0.8,
        dtSec: 0.25,
      })
    ) {
      countedSecond += 1;
    }
  }
  assert.equal(countedSecond, 1);

  const summary = summarizeProofOfPlay(store.entries);
  assert.equal(summary.length, 1);
  assert.equal(summary[0].totalImpressions, 2);

  const csv = exportProofOfPlayCsv(store.entries);
  assert.ok(csv.startsWith('campaign_id,label,mode,map_id,impressions_mrc,viewable_seconds,last_seen_at'));
  assert.ok(csv.includes('camp_a,Kopi Santai,colors,padang,2,'));
});

test('9:16 Shorts mode places pass-through gates and flat road decals centered on route with clean clearance', () => {
  assert.equal(resolveEffectiveAdVideoFormat('auto', '16:9'), '16:9');
  assert.equal(resolveEffectiveAdVideoFormat('auto', '9:16'), '9:16');
  assert.equal(resolveEffectiveAdVideoFormat('9:16', '16:9'), '9:16');
  assert.equal(resolveEffectiveAdVideoFormat('16:9', '9:16'), '16:9');

  const bigAd = createDefaultAdItem('text', { id: 'big_brand', scale: 1.5 });
  const gm = computeShortsGateMetrics(bigAd);
  assert.ok(gm.boardW <= SHORTS_GATE_MAX_BOARD_W_M);
  assert.ok(gm.elevY >= SHORTS_GATE_CLEARANCE_Y_M);
  assert.ok(gm.poleHalfSpan >= SHORTS_GATE_DRIVE_HALF_SPAN_M);

  const cfg = { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [bigAd] };
  const sampleY = () => 0;

  // Color tunnel in 9:16: places gate cleanly ahead of entrance + road decal further ahead
  const colorPlaced = computeAdBillboardPlacements(
    cfg,
    400,
    sampleY,
    [],
    {
      active: true,
      modeTag: 'colors',
      routeWaypoints: [],
      focalTargets: [],
      washStations: [{ id: 'ct1', assetId: 'color_tunnel', x: 40, y: 0, z: -20, rotationY: 0, scale: 1 }],
      brandingZones: [{ x: 0, z: 0, radius: 18 }],
    },
    '9:16',
  );
  const gates = colorPlaced.filter((p) => p.placementKind === 'shorts_gate');
  const decals = colorPlaced.filter((p) => p.placementKind === 'road_decal');
  assert.equal(gates.length, 1);
  assert.equal(decals.length, 1);
  assert.equal(gates[0].overhead, true);
  assert.ok((gates[0].poleHalfSpan ?? 0) >= SHORTS_GATE_DRIVE_HALF_SPAN_M);
  // Positioned cleanly outside tunnel tank clearance (~9.2m ahead)
  assert.ok(Math.hypot(gates[0].x - 40, gates[0].z - -20) >= 8.5);

  // Validator treats paired road_decal as secondary (placedCount === 1, ok === true)
  const report = validateAdPlacements(colorPlaced, 400, [{ x: 0, z: 0, radius: 18 }], 'colors', '9:16');
  assert.equal(report.ok, true);
  assert.equal(report.placedCount, 1);

  // Branding zone strictly blocks Shorts gates inside floworkos.com / FLOW KIDS TV radius
  const blocked = computeAdBillboardPlacements(
    cfg,
    400,
    sampleY,
    [],
    {
      active: true,
      modeTag: 'spell',
      routeWaypoints: [],
      focalTargets: [],
      orderedTargets: [{ x: 0, z: 0, label: 'A' }],
      brandingZones: [{ x: 0, z: 0, radius: 46 }],
    },
    '9:16',
  );
  assert.equal(blocked.length, 0);

  // 9:16 Proof of Play clips out side billboards outside vertical frame
  const clipHalfX = computeShortsNdcClipHalfX(16 / 9);
  assert.ok(clipHalfX > 0.3 && clipHalfX < 0.33);
  assert.equal(computeProjectedCoverageRatio(0.55, 0.9, -0.3, 0.3, false, clipHalfX), 0);
  assert.equal(computeProjectedCoverageRatio(-0.15, 0.15, -0.2, 0.2, false, clipHalfX), 1);
});
