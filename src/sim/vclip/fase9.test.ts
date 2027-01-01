import test from 'node:test';
import assert from 'node:assert/strict';
import { createTerrainForPreset } from '../physics/terrain.ts';
import { getStandardMapPlugin } from '../../maps/registry.ts';
import { getMapLanesFile } from '../../maps/loader.ts';
import {
  filterMapSpots,
  generateMapSpotAnchors,
  hashMapSpotKey,
  isVClipCarAction,
  resolveMapSpotSelection,
  VCLIP_COMPASS_LABELS,
  VCLIP_SPOT_FILTER_OPTIONS,
} from './mapSpots.ts';

test('Fase 9 generates dozens of safe multi-zone spots across real maps', () => {
  const std = getStandardMapPlugin('lembah_sakura') ?? getStandardMapPlugin('darat');
  assert.ok(std, 'expected real standard map plugin');
  const terrain = createTerrainForPreset(std.id as Parameters<typeof createTerrainForPreset>[0]);
  const objects = std.buildObjects();
  const lanes = getMapLanesFile(std.id);
  const anchors = generateMapSpotAnchors(terrain, objects, lanes);

  assert.ok(anchors.length >= 20, `expected >= 20 spots, got ${anchors.length}`);
  const zones = new Set(anchors.map((a) => a.zone));
  assert.ok(zones.size >= 3, `expected >= 3 zones, got ${[...zones].join(', ')}`);
  assert.equal(VCLIP_COMPASS_LABELS.length, 8);
  assert.equal(VCLIP_SPOT_FILTER_OPTIONS.length, 7);
});

test('Fase 9 separates car lane spots and open non-car spots (no grey road strip on nature scenes)', () => {
  const std = getStandardMapPlugin('pesisir') ?? getStandardMapPlugin('darat');
  assert.ok(std);
  const terrain = createTerrainForPreset(std.id as Parameters<typeof createTerrainForPreset>[0]);
  const anchors = generateMapSpotAnchors(terrain, std.buildObjects(), getMapLanesFile(std.id));

  assert.equal(isVClipCarAction('drive_cruise'), true);
  assert.equal(isVClipCarAction('roll_car_window'), true);
  assert.equal(isVClipCarAction('walk_sad'), false);

  const carSpot = resolveMapSpotSelection({
    mapId: std.id, anchors, seed: 202609, slotIndex: 0, action: 'drive_cruise',
  });
  assert.equal(carSpot.showRoadStrip, true);
  assert.equal(carSpot.spot.zone, 'lane');

  const natureSpot = resolveMapSpotSelection({
    mapId: std.id, anchors, seed: 202609, slotIndex: 0, action: 'sit_think',
  });
  assert.equal(natureSpot.showRoadStrip, false);
  assert.notEqual(natureSpot.spot.zone, 'lane');

  const explicitLane = resolveMapSpotSelection({
    mapId: std.id, anchors, seed: 202609, slotIndex: 0, action: 'walk_normal', spotFilter: 'lane',
  });
  assert.equal(explicitLane.spot.zone, 'lane');
  assert.equal(explicitLane.showRoadStrip, true);
});

test('Fase 9 selection is deterministic, anti-repeating across consecutive slots, and responds to spotOffset', () => {
  const terrain = createTerrainForPreset('darat');
  const anchors = generateMapSpotAnchors(terrain, [], getMapLanesFile('darat'));

  const a1 = resolveMapSpotSelection({ mapId: 'darat', anchors, seed: 777, slotIndex: 2, action: 'walk_normal' });
  const a2 = resolveMapSpotSelection({ mapId: 'darat', anchors, seed: 777, slotIndex: 2, action: 'walk_normal' });
  assert.deepEqual(a1, a2);

  let prevKey = '';
  const distinctSpots = new Set<string>();
  const distinctYaws = new Set<number>();
  for (let i = 0; i < 16; i++) {
    const r = resolveMapSpotSelection({ mapId: 'darat', anchors, seed: 777, slotIndex: i, action: 'walk_normal' });
    const k = `${r.spotId}|${r.yawIndex}`;
    assert.notEqual(k, prevKey, `consecutive duplicate spot/yaw at slot ${i}`);
    prevKey = k;
    distinctSpots.add(r.spotId);
    distinctYaws.add(r.yawIndex);
  }
  assert.ok(distinctSpots.size >= 8, `expected diverse spots, got ${distinctSpots.size}`);
  assert.ok(distinctYaws.size >= 6, `expected diverse compass yaws, got ${distinctYaws.size}`);

  const s0 = resolveMapSpotSelection({ mapId: 'darat', anchors, seed: 777, slotIndex: 0, spotOffset: 0, action: 'look_sky' });
  const s1 = resolveMapSpotSelection({ mapId: 'darat', anchors, seed: 777, slotIndex: 0, spotOffset: 1, action: 'look_sky' });
  assert.notEqual(`${s0.spotId}|${s0.yawIndex}`, `${s1.spotId}|${s1.yawIndex}`);
  assert.notEqual(hashMapSpotKey(777, 0, 'darat'), hashMapSpotKey(777, 0, 'pesisir'));
});

test('Fase 9 waterfront filter finds shoreline spots on water map and falls back safely on dry map', () => {
  const waterPlugin = getStandardMapPlugin('pesisir');
  assert.ok(waterPlugin);
  const wTerrain = createTerrainForPreset('pesisir');
  const wAnchors = generateMapSpotAnchors(wTerrain, waterPlugin.buildObjects(), getMapLanesFile('pesisir'));
  const wFiltered = filterMapSpots(wAnchors, 'waterfront', false);
  assert.ok(wFiltered.length > 0);
  if (wAnchors.some((a) => a.zone === 'waterfront')) {
    assert.ok(wFiltered.every((a) => a.zone === 'waterfront'));
  }

  const emptyTerrain = { ...createTerrainForPreset('darat'), waterLevel: null };
  const emptyAnchors = generateMapSpotAnchors(emptyTerrain, [], null);
  assert.ok(emptyAnchors.length >= 8);
  const fallback = resolveMapSpotSelection({ mapId: 'darat', anchors: emptyAnchors, seed: 101, slotIndex: 0, spotFilter: 'waterfront' });
  assert.ok(fallback.spotId.length > 0);
});
