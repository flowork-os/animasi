import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_COLOR_TUNNEL_PALETTE,
  DEFAULT_COLOR_TUNNEL_SETTINGS,
  buildColorExitPhrase,
  buildColorTunnelLayout,
  buildSingleBoothLayout,
  computeTunnelSprayProgress,
  formatPaintTunnelDecal,
  isPointNearCorridor,
  parsePaintTunnelSpec,
  pickLegDurationSec,
  pickNextBoothColor,
  resolveActiveColorList,
} from './colorTunnel.ts';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('formatPaintTunnelDecal and parsePaintTunnelSpec round-trip cleanly', () => {
  const decal = formatPaintTunnelDecal({
    id: 'blue',
    hex: '#3B82F6',
    nameEn: 'Blue',
    nameId: 'Biru',
  });
  const parsed = parsePaintTunnelSpec(decal);
  assert.deepEqual(parsed, {
    id: 'blue',
    hex: '#3b82f6',
    nameEn: 'Blue',
    nameId: 'Biru',
  });
  assert.equal(parsePaintTunnelSpec(''), null);
  assert.equal(parsePaintTunnelSpec('ABC'), null);
});

test('resolveActiveColorList supports custom colors and falls back safely when empty', () => {
  const custom = {
    id: 'custom_teal',
    hex: '#14b8a6',
    nameEn: 'Teal',
    nameId: 'Toska Tua',
    isCustom: true,
  };
  const resolved = resolveActiveColorList({
    selectedColorIds: ['red', 'custom_teal', 'missing_id', 'red'],
    customColors: [custom],
  });
  assert.equal(resolved.length, 2);
  assert.equal(resolved[0].id, 'red');
  assert.equal(resolved[1].id, 'custom_teal');

  const fallback = resolveActiveColorList({ selectedColorIds: [], customColors: [] });
  assert.ok(fallback.length >= 2);
});

test('pickNextBoothColor cycles sequentially and avoids immediate repeats in random mode', () => {
  const subset = BUILTIN_COLOR_TUNNEL_PALETTE.slice(0, 3);
  const s1 = pickNextBoothColor(subset, 0, subset[0].hex, 'sequential');
  assert.equal(s1.color.id, 'blue');
  assert.equal(s1.nextIndex, 1);

  const s2 = pickNextBoothColor(subset, 2, subset[2].hex, 'sequential');
  assert.equal(s2.color.id, 'red');
  assert.equal(s2.nextIndex, 0);

  const r = pickNextBoothColor(subset, 0, subset[0].hex, 'random', () => 0.4);
  assert.notEqual(r.color.hex, subset[0].hex);
});

test('pickLegDurationSec honors fixed seconds and random min-max range', () => {
  const fixed = pickLegDurationSec({
    intervalSec: 12,
    randomInterval: false,
    intervalMinSec: 5,
    intervalMaxSec: 15,
  });
  assert.equal(fixed, 12);

  const rLow = pickLegDurationSec(
    { intervalSec: 10, randomInterval: true, intervalMinSec: 6, intervalMaxSec: 14 },
    () => 0,
  );
  const rHigh = pickLegDurationSec(
    { intervalSec: 10, randomInterval: true, intervalMinSec: 6, intervalMaxSec: 14 },
    () => 0.99,
  );
  assert.equal(rLow, 6);
  assert.ok(rHigh > 13 && rHigh <= 14);
});

test('buildColorTunnelLayout scatters booths truly randomly across center, mid, and edges on 720m map', () => {
  const rng = makeSeededRng(1234);
  const res = buildColorTunnelLayout(
    {
      ...DEFAULT_COLOR_TUNNEL_SETTINGS,
      layoutMode: 'spread',
      selectedColorIds: ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink', 'cyan'],
      intervalMinSec: 6,
      intervalMaxSec: 14,
      randomInterval: true,
      speed: 12,
    },
    720,
    () => 0,
    rng,
  );
  assert.equal(res.layoutMode, 'spread');
  assert.equal(res.tunnels.length, 8);
  assert.equal(res.legDurationsSec.length, 8);

  const minDist = (() => {
    let min = Infinity;
    for (let i = 0; i < res.tunnels.length; i++) {
      for (let j = i + 1; j < res.tunnels.length; j++) {
        const d = Math.hypot(res.tunnels[i].x - res.tunnels[j].x, res.tunnels[i].z - res.tunnels[j].z);
        if (d < min) min = d;
      }
    }
    return min;
  })();
  assert.ok(minDist >= 42, `Expected spread booths minDist >= 42m, got ${minDist.toFixed(1)}m`);

  const xs = res.tunnels.map((t) => t.x);
  const zs = res.tunnels.map((t) => t.z);
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 180, 'Tunnels must span wide X range on 720m map');
  assert.ok(Math.max(...zs) - Math.min(...zs) >= 180, 'Tunnels must span wide Z range on 720m map');
  assert.ok(res.legDurationsSec.every((sec) => sec >= 6 && sec <= 14));
  // Ensure booths are NOT all trapped on an outer ring (some sit in inner/mid region)
  const radii = res.tunnels.map((t) => Math.hypot(t.x, t.z));
  assert.ok(radii.some((r) => r < 185), `Expected some booths in inner/mid map, got radii ${radii.map((r) => r.toFixed(0)).join(',')}`);
  assert.ok(res.tunnels.every((t) => Math.abs(t.x) <= 360 && Math.abs(t.z) <= 360));
});

test('buildSingleBoothLayout places one central booth and a wide roaming loop across the map', () => {
  const rng = makeSeededRng(77);
  const res = buildSingleBoothLayout(
    { ...DEFAULT_COLOR_TUNNEL_SETTINGS, layoutMode: 'single', intervalSec: 16, randomInterval: false, speed: 12 },
    360,
    () => 0,
    0,
    0,
    rng,
  );
  assert.equal(res.layoutMode, 'single');
  assert.equal(res.tunnels.length, 1);
  assert.equal(res.booth.x, 0);
  assert.equal(res.booth.z, 0);
  assert.ok(parsePaintTunnelSpec(res.booth.decalText) !== null);
  assert.ok(res.waypoints.some((w) => Math.abs(w.x) < 0.01 && Math.abs(w.z) < 2.5));
  assert.ok(res.waypoints.some((w) => Math.abs(w.x) > 45));

  // Verify spline smoothness: consecutive segment turn angles stay gentle everywhere
  let maxTurnDeg = 0;
  for (let i = 1; i < res.waypoints.length - 1; i++) {
    const a = res.waypoints[i - 1];
    const b = res.waypoints[i];
    const c = res.waypoints[i + 1];
    const v1x = b.x - a.x;
    const v1z = b.z - a.z;
    const v2x = c.x - b.x;
    const v2z = c.z - b.z;
    const l1 = Math.hypot(v1x, v1z);
    const l2 = Math.hypot(v2x, v2z);
    if (l1 < 0.01 || l2 < 0.01) continue;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / (l1 * l2)));
    const deg = (Math.acos(dot) * 180) / Math.PI;
    if (deg > maxTurnDeg) maxTurnDeg = deg;
  }
  assert.ok(maxTurnDeg < 18, `Expected smooth turn angles < 18deg, got ${maxTurnDeg.toFixed(1)}deg`);
});

test('computeTunnelSprayProgress tracks entrance, center, and exit in booth space', () => {
  const before = computeTunnelSprayProgress(0, 8, 0, 0, 0, 4.3, 5.2);
  assert.equal(before.inside, false);
  const mid = computeTunnelSprayProgress(0, 0, 0, 0, 0, 4.3, 5.2);
  assert.equal(mid.inside, true);
  assert.ok(Math.abs(mid.depthProgress - 0.5) < 0.01);
  const after = computeTunnelSprayProgress(0, -8, 0, 0, 0, 4.3, 5.2);
  assert.equal(after.inside, false);
  assert.equal(after.depthProgress, 1);
});

test('buildColorExitPhrase formats EN, ID, and bilingual phrases cleanly', () => {
  const spec = { nameEn: 'Blue', nameId: 'Biru' };
  assert.equal(buildColorExitPhrase(spec, 'en', 'color'), 'Blue!');
  assert.equal(buildColorExitPhrase(spec, 'id', 'color'), 'Biru!');
  assert.equal(buildColorExitPhrase(spec, 'both', 'color'), 'Blue! Biru!');
  assert.equal(buildColorExitPhrase(spec, 'en', 'color_vehicle', 'Bus', 'Bus'), 'Blue Bus!');
  assert.equal(buildColorExitPhrase(spec, 'id', 'color_vehicle', 'Bus', 'Bus'), 'Bus Biru!');
});

test('isPointNearCorridor detects points inside route clearance', () => {
  const wps = [
    { x: 0, y: 0, z: 20 },
    { x: 0, y: 0, z: -20 },
  ];
  assert.equal(isPointNearCorridor(4, 0, wps, 10), true);
  assert.equal(isPointNearCorridor(25, 0, wps, 10), false);
});

test('buildColorTunnelLayout places booths across center AND all 4 corners', () => {
  const rng = makeSeededRng(99);
  const res = buildColorTunnelLayout(
    {
      ...DEFAULT_COLOR_TUNNEL_SETTINGS,
      layoutMode: 'spread',
      selectedColorIds: ['red', 'blue', 'yellow', 'green', 'pink', 'purple', 'orange', 'cyan'],
    },
    720,
    () => 0,
    rng,
  );
  const hasCenter = res.tunnels.some((t) => Math.hypot(t.x, t.z) < 40);
  const hasNW = res.tunnels.some((t) => t.x < -100 && t.z < -100);
  const hasNE = res.tunnels.some((t) => t.x > 100 && t.z < -100);
  const hasSW = res.tunnels.some((t) => t.x < -100 && t.z > 100);
  const hasSE = res.tunnels.some((t) => t.x > 100 && t.z > 100);
  assert.equal(hasCenter, true, 'Must place a booth in center');
  assert.equal(hasNW, true, 'Must place a booth in NW corner');
  assert.equal(hasNE, true, 'Must place a booth in NE corner');
  assert.equal(hasSW, true, 'Must place a booth in SW corner');
  assert.equal(hasSE, true, 'Must place a booth in SE corner');
});
