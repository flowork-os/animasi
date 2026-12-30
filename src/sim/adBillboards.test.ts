import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_AD_BILLBOARDS_CONFIG,
  MAX_TOTAL_AD_BILLBOARDS,
  computeAdBillboardPlacements,
  createAdBillboardSmash,
  createDefaultAdItem,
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

test('computeAdBillboardPlacements scatters across center, mid, and edges on 720m map deterministically', () => {
  const cfg = normalizeAdBillboardsConfig({
    ...DEFAULT_AD_BILLBOARDS_CONFIG,
    enabled: true,
    pattern: 'random_all',
    seed: 12345,
    items: [
      createDefaultAdItem('text', { id: 'p1', text: 'BRAND A', copies: 4 }),
      createDefaultAdItem('text', { id: 'p2', text: 'BRAND B', copies: 4 }),
    ],
  });
  const pA = computeAdBillboardPlacements(cfg, 720, (x, z) => (x + z) * 0.001);
  const pB = computeAdBillboardPlacements(cfg, 720, (x, z) => (x + z) * 0.001);
  assert.equal(pA.length, 8);
  assert.deepEqual(pA, pB);

  // Different seed produces different layout
  const pC = computeAdBillboardPlacements({ ...cfg, seed: 99999 }, 720, (x, z) => (x + z) * 0.001);
  assert.notDeepEqual(pA[0], pC[0]);

  // Verify ring pattern stays near perimeter radius
  const ringPlacements = computeAdBillboardPlacements({ ...cfg, pattern: 'ring' }, 520, () => 0);
  assert.equal(ringPlacements.length, 8);
  for (const r of ringPlacements) {
    const dist = Math.hypot(r.x, r.z);
    assert.ok(dist > 100 && dist < 240, `Expected ring distance inside map, got ${dist}`);
  }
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

test('normalizeAdBillboardsConfig sanitizes invalid inputs safely', () => {
  const out = normalizeAdBillboardsConfig({
    enabled: true,
    pattern: 'weird_value',
    items: [
      { id: 'x', kind: 'video', frameColor: '#0f0', copies: 999, scale: 99 },
      null,
    ],
  });
  assert.equal(out.pattern, 'random_all');
  assert.equal(out.items.length, 1);
  assert.equal(out.items[0].frameColor, '#00ff00');
  assert.equal(out.items[0].copies, 12);
  assert.equal(out.items[0].scale, 1.65);
});
