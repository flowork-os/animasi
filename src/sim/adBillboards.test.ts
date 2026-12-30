import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_AD_BILLBOARDS_CONFIG,
  MAX_TOTAL_AD_BILLBOARDS,
  PSYCH_BASE_MIN_SPACING_M,
  computeAdBillboardPlacements,
  computeMediaContainScale,
  computeMediaCoverUv,
  computePsychMinBillboardSpacing,
  computeWashStationPlacements,
  createAdBillboardSmash,
  createDefaultAdItem,
  evaluateMediaFit,
  expandAdInstances,
  getAdBillboardCollider,
  normalizeAdBillboardsConfig,
  stepAdBillboardSmash,
} from './adBillboards.ts';

test('expandAdInstances preserves strictly 1 billboard = 1 fixed ad and caps at MAX_TOTAL_AD_BILLBOARDS', () => {
  const cfg = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    items: [
      createDefaultAdItem('text', { id: 'a1', text: 'KOPI SANTAI', copies: 3 }),
      createDefaultAdItem('image', { id: 'a2', text: 'TOKO ROTI', copies: 2 }),
      createDefaultAdItem('video', { id: 'a3', text: 'PROMO VIDEO', copies: 30 }), // clamped to 12
    ],
  });
  const expanded = expandAdInstances(cfg);
  assert.equal(expanded.length, 17); // 3 + 2 + 12
  assert.equal(expanded[0].item.text, 'KOPI SANTAI');
  assert.equal(expanded[2].item.id, 'a1');
  assert.equal(expanded[3].item.id, 'a2');
  assert.equal(expanded[5].item.id, 'a3');
  assert.equal(new Set(expanded.map((e) => e.instanceId)).size, expanded.length);

  // Disabled config produces zero instances
  assert.equal(expandAdInstances({ ...cfg, enabled: false }).length, 0);

  // Total across many ads never exceeds MAX_TOTAL_AD_BILLBOARDS
  const manyCfg = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    items: [
      createDefaultAdItem('text', { id: 'm1', copies: 12 }),
      createDefaultAdItem('text', { id: 'm2', copies: 12 }),
      createDefaultAdItem('text', { id: 'm3', copies: 12 }),
    ],
  });
  assert.equal(expandAdInstances(manyCfg).length, MAX_TOTAL_AD_BILLBOARDS);
});

test('computeAdBillboardPlacements scatters across 720m map honoring psychology anti-spam min spacing', () => {
  const minNonEdu = computePsychMinBillboardSpacing(720, false);
  assert.ok(minNonEdu >= PSYCH_BASE_MIN_SPACING_M && minNonEdu >= 110);
  const cfg = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'random_all',
    modeVersion: 2,
    seed: 12345,
    items: [
      createDefaultAdItem('text', { id: 'p1', text: 'BRAND A', copies: 4 }),
      createDefaultAdItem('text', { id: 'p2', text: 'BRAND B', copies: 4 }),
    ],
  });
  const pA = computeAdBillboardPlacements(cfg, 720, (x, z) => (x + z) * 0.001);
  const pB = computeAdBillboardPlacements(cfg, 720, (x, z) => (x + z) * 0.001);
  assert.ok(pA.length >= 4 && pA.length <= 8);
  assert.deepEqual(pA, pB);

  // Every pair must obey hardcoded psychology min spacing!
  for (let i = 0; i < pA.length; i++) {
    for (let j = i + 1; j < pA.length; j++) {
      const d = Math.hypot(pA[i].x - pA[j].x, pA[i].z - pA[j].z);
      assert.ok(d >= minNonEdu - 0.1, `Anti-spam violated: ${d.toFixed(1)} < ${minNonEdu}`);
    }
  }

  // Different seed produces different layout
  const pC = computeAdBillboardPlacements({ ...cfg, seed: 99999 }, 720, (x, z) => (x + z) * 0.001);
  assert.notDeepEqual(pA[0], pC[0]);

  // Verify ring pattern stays near perimeter radius and obeys min spacing
  const ringPlacements = computeAdBillboardPlacements({ ...cfg, pattern: 'ring' }, 520, () => 0);
  const minRing = computePsychMinBillboardSpacing(520, false);
  assert.ok(ringPlacements.length >= 3);
  for (const r of ringPlacements) {
    const dist = Math.hypot(r.x, r.z);
    assert.ok(dist > 100 && dist < 240, `Expected ring distance inside map, got ${dist}`);
  }
  for (let i = 0; i < ringPlacements.length; i++) {
    for (let j = i + 1; j < ringPlacements.length; j++) {
      const d = Math.hypot(ringPlacements[i].x - ringPlacements[j].x, ringPlacements[i].z - ringPlacements[j].z);
      assert.ok(d >= minRing - 0.1, `Ring anti-spam violated: ${d.toFixed(1)} < ${minRing}`);
    }
  }
});

test('branding exclusion zones block billboards near floworkos.com and FLOW KIDS TV in every mode', () => {
  const brandingZones = [
    { x: -20, z: -24, radius: 46 }, // floworkos.com
    { x: 20, z: -24, radius: 46 }, // FLOW KIDS TV
  ];
  const assertClearOfBranding = (placements: Array<{ x: number; z: number }>, label: string) => {
    for (const p of placements) {
      for (const z of brandingZones) {
        const d = Math.hypot(p.x - z.x, p.z - z.z);
        assert.ok(d >= z.radius - 0.05, `${label}: billboard (${p.x},${p.z}) too close to branding (${d.toFixed(1)}m < ${z.radius}m)`);
      }
    }
  };

  const cfgRandom = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'random_all',
    modeVersion: 2,
    items: [createDefaultAdItem('text', { id: 'b1', text: 'PROMO', copies: 10 })],
  });
  const randPlacements = computeAdBillboardPlacements(cfgRandom, 480, () => 0, [], {
    active: false,
    modeTag: 'none',
    routeWaypoints: [],
    focalTargets: [],
    brandingZones,
    washStations: [],
  });
  assertClearOfBranding(randPlacements, 'random_all');

  const cfgDefault = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'wash_only',
    modeVersion: 2,
    items: [],
  });

  const spellPlacements = computeAdBillboardPlacements(cfgDefault, 480, () => 0, [], {
    active: true,
    modeTag: 'spell',
    routeWaypoints: [],
    focalTargets: [],
    brandingZones,
    orderedTargets: [
      { id: 'inside', x: 0, z: -20, headingRotY: 0 }, // both sides inside branding sanctuary -> skipped
      { id: 'far1', x: -120, z: 80, headingRotY: 0 },
      { id: 'far2', x: 120, z: 80, headingRotY: 0 },
    ],
  });
  assert.equal(spellPlacements.length, 2);
  assertClearOfBranding(spellPlacements, 'spell');

  const colorNearBranding = computeAdBillboardPlacements(cfgDefault, 480, () => 0, [], {
    active: true,
    modeTag: 'colors',
    routeWaypoints: [],
    focalTargets: [],
    brandingZones,
    washStations: [
      { id: 'blocked', assetId: 'color_tunnel', x: 0, y: 0, z: -24, rotationY: 0, scale: 1 },
      { id: 'clear', assetId: 'color_tunnel', x: 140, y: 0, z: 90, rotationY: 0, scale: 1 },
    ],
  });
  assert.equal(colorNearBranding.length, 1);
  assertClearOfBranding(colorNearBranding, 'colors');
});

test('Eja Kata (spell) places a billboard at EVERY letter alternating Right then Left looping', () => {
  const cfgDefault = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'wash_only',
    modeVersion: 2,
    items: [],
  });
  const letters = ['A', 'R', 'K', 'A', 'S'].map((ch, idx) => ({
    id: `l_${idx}`,
    x: 100,
    z: 100 - idx * 32, // driving straight north (-Z), so right is +X, left is -X
    label: ch,
    headingRotY: 0,
  }));

  const placements = computeAdBillboardPlacements(cfgDefault, 520, () => 0, [], {
    active: true,
    modeTag: 'spell',
    routeWaypoints: [],
    focalTargets: [],
    orderedTargets: letters,
  });

  assert.equal(placements.length, 5);
  assert.ok(placements.every((p) => p.item.subtext.includes('ads@floworkos.com')));
  // 1st (0) Right (+X), 2nd (1) Left (-X), 3rd (2) Right (+X), 4th (3) Left (-X), 5th (4) Right (+X)
  for (let i = 0; i < 5; i++) {
    const expectedRight = i % 2 === 0;
    const dx = placements[i].x - letters[i].x;
    assert.ok(expectedRight ? dx > 8 : dx < -8, `Letter ${i} expected ${expectedRight ? 'RIGHT' : 'LEFT'}, got dx=${dx.toFixed(1)}`);
  }
});

test('A→Z (az) and Shape (shapes) copy Mode Warna side-by-side placement on every 5th object', () => {
  const cfgDefault = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'wash_only',
    modeVersion: 2,
    items: [],
  });

  const azTargets = Array.from({ length: 26 }, (_, i) => ({
    id: `az_${i}`,
    x: -160 + i * 12,
    z: 110,
    label: String.fromCharCode(65 + i),
  }));
  const azPlacements = computeAdBillboardPlacements(cfgDefault, 600, () => 0, [], {
    active: true,
    modeTag: 'az',
    routeWaypoints: [],
    focalTargets: [],
    orderedTargets: azTargets,
  });
  // Indices 4 (E), 9 (J), 14 (O), 19 (T), 24 (Y) => 5 grounded side billboards beside each block
  assert.equal(azPlacements.length, 5);
  for (const [k, targetIdx] of [4, 9, 14, 19, 24].entries()) {
    assert.ok(azPlacements[k].instanceId.startsWith(`edu_az_${targetIdx}__`));
    assert.ok(!azPlacements[k].overhead, 'Must use Mode Warna grounded side billboard (not overhead gantry)');
    const dist = Math.hypot(azPlacements[k].x - azTargets[targetIdx].x, azPlacements[k].z - azTargets[targetIdx].z);
    assert.ok(dist >= 9 && dist <= 20, `A→Z #${targetIdx + 1} side billboard dist=${dist.toFixed(2)}m`);
  }

  const shapeTargets = Array.from({ length: 12 }, (_, i) => ({
    id: `sh_${i}`,
    x: 100,
    z: -120 + i * 24,
    label: `shape_${i}`,
  }));
  const shapePlacements = computeAdBillboardPlacements(cfgDefault, 600, () => 0, [], {
    active: true,
    modeTag: 'shapes',
    routeWaypoints: [],
    focalTargets: [],
    orderedTargets: shapeTargets,
  });
  // Indices 4, 9 => 2 grounded side billboards beside each shape
  assert.equal(shapePlacements.length, 2);
  assert.ok(shapePlacements[0].instanceId.startsWith('edu_shapes_4__'));
  assert.ok(shapePlacements[1].instanceId.startsWith('edu_shapes_9__'));
  assert.ok(!shapePlacements[0].overhead);
  assert.ok(!shapePlacements[1].overhead);
  const s0Dist = Math.hypot(shapePlacements[0].x - shapeTargets[4].x, shapePlacements[0].z - shapeTargets[4].z);
  const s1Dist = Math.hypot(shapePlacements[1].x - shapeTargets[9].x, shapePlacements[1].z - shapeTargets[9].z);
  assert.ok(s0Dist >= 9 && s0Dist <= 20, `Shape #5 side billboard dist=${s0Dist.toFixed(2)}m`);
  assert.ok(s1Dist >= 9 && s1Dist <= 20, `Shape #10 side billboard dist=${s1Dist.toFixed(2)}m`);
});

test('Warna (colors) places a billboard beside EVERY tunnel without skipping close booths', () => {
  const cfgDefault = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'wash_only',
    modeVersion: 2,
    items: [],
  });
  const tunnels = [
    { id: 'c1', assetId: 'color_tunnel' as const, x: -120, y: 0, z: 80, rotationY: 0, scale: 1 },
    { id: 'c2', assetId: 'color_tunnel' as const, x: -90, y: 0, z: 80, rotationY: 0, scale: 1 },
    { id: 'c3', assetId: 'foam_car_wash' as const, x: -60, y: 0, z: 80, rotationY: 0, scale: 1 },
    { id: 'c4', assetId: 'color_tunnel' as const, x: 110, y: 0, z: 80, rotationY: 0, scale: 1 },
  ];
  const placed = computeAdBillboardPlacements(cfgDefault, 520, () => 0, [], {
    active: true,
    modeTag: 'colors',
    routeWaypoints: [],
    focalTargets: [],
    washStations: tunnels,
  });
  assert.equal(placed.length, 4);
  for (let i = 0; i < tunnels.length; i++) {
    const dist = Math.hypot(placed[i].x - tunnels[i].x, placed[i].z - tunnels[i].z);
    assert.ok(dist >= 10 && dist <= 22, `Tunnel ${i} billboard dist=${dist.toFixed(1)}m`);
  }
});

test('Find It! (quiz) alternates strictly (1 yes, 2 no) using Mode Warna side-by-side placement', () => {
  const cfgDefault = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'wash_only',
    modeVersion: 2,
    items: [],
  });
  const quizTargets = Array.from({ length: 10 }, (_, i) => ({
    id: `q_${i}`,
    x: Math.cos(i * 0.6) * 140,
    z: Math.sin(i * 0.6) * 140,
    label: `Q${i}`,
  }));
  const placed = computeAdBillboardPlacements(cfgDefault, 520, () => 0, [], {
    active: true,
    modeTag: 'quiz',
    routeWaypoints: [],
    focalTargets: [],
    orderedTargets: quizTargets,
  });
  // Indices 0, 3, 6, 9 => 4 grounded side billboards beside each target
  assert.equal(placed.length, 4);
  for (const [k, targetIdx] of [0, 3, 6, 9].entries()) {
    assert.ok(placed[k].instanceId.startsWith(`edu_quiz_${targetIdx}__`));
    assert.ok(!placed[k].overhead, 'Must use Mode Warna grounded side billboard (not overhead gantry)');
    const dist = Math.hypot(placed[k].x - quizTargets[targetIdx].x, placed[k].z - quizTargets[targetIdx].z);
    assert.ok(dist >= 9 && dist <= 20, `Quiz #${targetIdx + 1} side billboard dist=${dist.toFixed(2)}m`);
  }
});

test('evaluateMediaFit and UV/contain helpers compute exact fit ratios without stretching', () => {
  const ideal = evaluateMediaFit(1280, 640, 'videotron');
  assert.equal(ideal.status, 'ideal');
  const mismatch = evaluateMediaFit(1080, 1920, 'billboard');
  assert.equal(mismatch.status, 'mismatch');
  assert.equal(mismatch.suggestedStyle, 'totem');

  const contain = computeMediaContainScale(1080, 1920, 12, 5.4);
  assert.ok(contain.sx < 0.35 && contain.sy === 1);

  const cover = computeMediaCoverUv(1920, 1080, 13.6, 6.8);
  assert.equal(cover.repeatX, 1);
  assert.ok(cover.repeatY > 0.8 && cover.repeatY < 1);
});

test('createAdBillboardSmash and stepAdBillboardSmash topple flat on the ground and stay fallen by default', () => {
  const col = getAdBillboardCollider('billboard', 1);
  const smash = createAdBillboardSmash(
    { x: 10, y: 0, z: -20 },
    0,
    0,
    1,
    18,
    1.0,
    col.thickness,
    null,
  );
  assert.equal(smash.respawnAt, null);
  assert.equal(smash.tiltDir, 1);

  let status: 'falling' | 'fallen' | 'respawned' = 'falling';
  let t = 1.0;
  for (let i = 0; i < 200; i++) {
    t += 0.025;
    status = stepAdBillboardSmash(smash, 0.025, 0, 300, t);
    if (status === 'fallen') break;
  }
  assert.equal(status, 'fallen');
  assert.equal(smash.settled, true);
  assert.ok(Math.abs(Math.abs(smash.tiltRad) - Math.PI / 2) < 0.01, 'Billboard must settle flat on the ground');
  assert.ok(smash.y >= col.thickness - 0.01, 'Billboard must rest above ground plane');

  // With respawn enabled, returns respawned once timer passes
  const smashRespawn = createAdBillboardSmash({ x: 0, y: 0, z: 0 }, 0, -1, 0, 14, 0, col.thickness, 5);
  assert.equal(stepAdBillboardSmash(smashRespawn, 0.025, 0, 300, 6), 'respawned');
});

test('computeWashStationPlacements mounts reklame beside EVERY wash station and returns empty when none exist', () => {
  const cfgOneAd = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'wash_only',
    modeVersion: 2,
    items: [createDefaultAdItem('text', { id: 'w1', text: 'CUCI KINLONG', copies: 1 })],
  });

  const threeStations = [
    { id: 't1', assetId: 'color_tunnel' as const, x: 0, y: 0, z: 0, rotationY: 0, scale: 1 },
    { id: 't2', assetId: 'color_tunnel' as const, x: 100, y: 0, z: -80, rotationY: 1.2, scale: 1 },
    { id: 'f1', assetId: 'foam_car_wash' as const, x: -90, y: 0, z: 60, rotationY: -0.5, scale: 1 },
  ];

  const placed3 = computeWashStationPlacements(cfgOneAd, threeStations, 520, () => 0);
  assert.equal(placed3.length, 3);
  for (let i = 0; i < threeStations.length; i++) {
    const dist = Math.hypot(placed3[i].x - threeStations[i].x, placed3[i].z - threeStations[i].z);
    assert.ok(dist >= 10 && dist <= 22, `Expected reklame right beside station ${i}, got dist=${dist.toFixed(1)}`);
  }

  // Two distinct ads on ONE wash booth strictly keep ONLY 1 clean billboard (no anti-spam stacking!)
  const cfgTwoAds = normalizeAdBillboardsConfig({
    ...cfgOneAd,
    items: [
      createDefaultAdItem('text', { id: 'a', text: 'IKLAN A', copies: 1 }),
      createDefaultAdItem('text', { id: 'b', text: 'IKLAN B', copies: 1 }),
    ],
  });
  const singleBooth = computeWashStationPlacements(cfgTwoAds, [threeStations[0]], 520, () => 0);
  assert.equal(singleBooth.length, 1);

  // Two booths clustered too closely (< 90m) skip the duplicate billboard to prevent spamming
  const clustered = computeWashStationPlacements(
    cfgOneAd,
    [
      { id: 'c1', assetId: 'color_tunnel' as const, x: 0, y: 0, z: 0, rotationY: 0, scale: 1 },
      { id: 'c2', assetId: 'foam_car_wash' as const, x: 32, y: 0, z: 10, rotationY: 0, scale: 1 },
    ],
    520,
    () => 0,
  );
  assert.equal(clustered.length, 1);

  // Zero wash stations in wash_only mode yields zero billboards
  const none = computeAdBillboardPlacements(
    cfgOneAd,
    520,
    () => 0,
    [],
    { active: false, modeTag: 'none', routeWaypoints: [], focalTargets: [], washStations: [] },
  );
  assert.equal(none.length, 0);

  // Empty custom items in wash_only mode renders default ADVERTISE HERE / ads@floworkos.com on every wash station!
  const cfgEmpty = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'wash_only',
    modeVersion: 2,
    items: [],
  });
  const defaultPlaced = computeWashStationPlacements(cfgEmpty, threeStations, 520, () => 0);
  assert.equal(defaultPlaced.length, 3);
  assert.ok(defaultPlaced.every((p) => p.item.subtext.includes('ads@floworkos.com')));
  assert.ok(defaultPlaced.every((p) => p.item.text === 'ADVERTISE HERE'));

  // Disabled config still renders zero even on wash stations
  assert.equal(computeWashStationPlacements({ ...cfgEmpty, enabled: false }, threeStations, 520, () => 0).length, 0);
});

test('normalizeAdBillboardsConfig sanitizes invalid inputs and migrates legacy v1 configs to wash_only', () => {
  const legacy = normalizeAdBillboardsConfig({
    enabled: true,
    pattern: 'random_all',
    items: [
      { id: 'x', kind: 'video', frameColor: '#0f0', copies: 999, scale: 99 },
      null,
    ],
  });
  assert.equal(legacy.pattern, 'wash_only');
  assert.equal(legacy.modeVersion, 2);
  assert.equal(legacy.autoEduStrategic, true);
  assert.equal(legacy.items.length, 1);
  assert.equal(legacy.items[0].frameColor, '#00ff00');
  assert.equal(legacy.items[0].copies, 12);
  assert.equal(legacy.items[0].scale, 1.65);
  assert.equal(legacy.items[0].fitMode, 'cover');

  const v2Random = normalizeAdBillboardsConfig({
    enabled: true,
    pattern: 'random_all',
    modeVersion: 2,
    items: [],
  });
  assert.equal(v2Random.pattern, 'random_all');

  const v2Invalid = normalizeAdBillboardsConfig({
    enabled: true,
    pattern: 'weird_value',
    modeVersion: 2,
    items: [],
  });
  assert.equal(v2Invalid.pattern, 'wash_only');
});
