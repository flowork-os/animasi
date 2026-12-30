import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  KIDS_MAP_PLUGINS,
  MAP_PLUGINS,
  STANDARD_MAP_PLUGINS,
  getKidsMapPlugin,
  getStandardMapPlugin,
} from './registry.ts';
import { getMapAdSlotsFile, getMapAdSlotsForMode, getMapLanesFile, listMapIds } from './loader.ts';
import {
  DEFAULT_AD_BILLBOARDS_CONFIG,
  DEFAULT_EMPTY_WASH_AD_ITEM,
  computeAdBillboardPlacements,
} from '../sim/adBillboards.ts';
import { computeNeonPlanksLayout } from '../engine/neonPlanks.ts';

describe('All 25 Isolated Map Bundles & Precision Reklame', () => {
  it('registers 25 maps (21 standard + 4 kids) with calibrated dual-format adSlots and lanes', () => {
    const ids = listMapIds();
    assert.equal(ids.length, 25);
    assert.equal(MAP_PLUGINS.length, 25);
    assert.equal(STANDARD_MAP_PLUGINS.length, 21);
    assert.equal(KIDS_MAP_PLUGINS.length, 4);

    for (const id of ids) {
      const std = getStandardMapPlugin(id);
      const kids = getKidsMapPlugin(id);
      assert.ok(std || kids, `missing plugin for ${id}`);

      const adFile = getMapAdSlotsFile(id);
      assert.ok(adFile, `missing adSlots.json for ${id}`);
      assert.equal(adFile.mapId, id);
      assert.ok(adFile.brandingExclusionZones.length >= 2);
      assert.ok(adFile.slots.length >= 6, `${id} should have >= 6 precision slots`);

      const sideSlots = getMapAdSlotsForMode(id, '16:9', 'battle');
      const gateSlots = getMapAdSlotsForMode(id, '9:16', 'battle');
      assert.ok(sideSlots.length >= 4, `${id} missing 16:9 battle slots`);
      assert.ok(gateSlots.length >= 2, `${id} missing 9:16 battle gates`);

      // Verify zero branding zone collisions
      for (const slot of adFile.slots) {
        for (const bz of adFile.brandingExclusionZones) {
          const d = Math.hypot(slot.x - bz.x, slot.z - bz.z);
          assert.ok(d >= bz.radius, `${id}/${slot.id} intrudes ${bz.id} (${d.toFixed(1)} < ${bz.radius})`);
        }
      }

      // Verify lane pair references exist in adSlots.json
      const lanesFile = getMapLanesFile(id);
      assert.ok(lanesFile && lanesFile.lanes.length >= 1, `${id} missing lanes.json`);
      const slotIds = new Set(adFile.slots.map((s) => s.id));
      for (const ln of lanesFile.lanes) {
        assert.ok(ln.points.length >= 2);
        assert.ok(slotIds.has(ln.pair16x9SlotId), `${id}/${ln.id} missing pair16x9SlotId`);
        assert.ok(slotIds.has(ln.pair9x16SlotId), `${id}/${ln.id} missing pair9x16SlotId`);
      }
    }
  });

  it('guarantees reklame renders in Tempur (battle), Jalur (track), and Bebas (free) for both 16:9 & 9:16 even with empty items', () => {
    const adFile = getMapAdSlotsFile('sirkuit')!;
    const planks = computeNeonPlanksLayout(360);
    const brandingZones = [
      { x: planks.leftPlank.x, z: planks.leftPlank.z, radius: 46 },
      { x: planks.rightPlank.x, z: planks.rightPlank.z, radius: 46 },
    ];

    for (const surfaceMode of ['battle', 'track', 'free', 'manual'] as const) {
      for (const fmt of ['16:9', '9:16'] as const) {
        // Default config: pattern 'wash_only' + items: []
        const placedDefault = computeAdBillboardPlacements(
          { ...DEFAULT_AD_BILLBOARDS_CONFIG, enabled: true, pattern: 'wash_only', items: [] },
          360,
          () => 0,
          [],
          {
            active: false,
            modeTag: 'none',
            routeWaypoints: [],
            focalTargets: [],
            washStations: [],
            brandingZones,
            surfaceMode,
            mapAdSlots: adFile.slots,
          },
          fmt,
        );
        assert.ok(placedDefault.length > 0, `${surfaceMode}/${fmt} default wash_only returned 0 billboards`);
        assert.ok(
          placedDefault.every((p) => p.item.text === DEFAULT_EMPTY_WASH_AD_ITEM.text),
          `${surfaceMode}/${fmt} should show default ADVERTISE HERE slot`,
        );

        // Non-wash pattern with empty items also falls back to default ad slot (never invisible!)
        const placedRandom = computeAdBillboardPlacements(
          { ...DEFAULT_AD_BILLBOARDS_CONFIG, enabled: true, pattern: 'random_all', items: [] },
          360,
          () => 0,
          [],
          {
            active: false,
            modeTag: 'none',
            routeWaypoints: [],
            focalTargets: [],
            washStations: [],
            brandingZones,
            surfaceMode,
            mapAdSlots: adFile.slots,
          },
          fmt,
        );
        assert.ok(placedRandom.length > 0, `${surfaceMode}/${fmt} random_all with empty items returned 0 billboards`);
      }
    }
  });

  it('never returns 0 billboards across all 21 standard maps even when map color_tunnel sits in branding zone', () => {
    for (const map of STANDARD_MAP_PLUGINS) {
      const size = map.preset.terrainSize;
      const planks = computeNeonPlanksLayout(size);
      const br = Math.min(46, Math.max(24, size * 0.2));
      const brandingZones = [
        { x: planks.leftPlank.x, z: planks.leftPlank.z, radius: br },
        { x: planks.rightPlank.x, z: planks.rightPlank.z, radius: br },
      ];
      const objs = map.buildObjects();
      const washStations = objs
        .filter((o) => o.assetId === 'color_tunnel' || o.assetId === 'foam_car_wash')
        .map((o) => ({
          id: o.id,
          assetId: o.assetId as 'color_tunnel' | 'foam_car_wash',
          x: o.position.x,
          y: o.position.y,
          z: o.position.z,
          rotationY: o.rotationY ?? 0,
          scale: o.scale ?? 1,
        }));
      const slots = getMapAdSlotsFile(map.id)?.slots ?? [];

      for (const surfaceMode of ['battle', 'track', 'free', 'manual'] as const) {
        for (const fmt of ['16:9', '9:16'] as const) {
          // Case 1: clean surfaceMode ('none')
          const placedClean = computeAdBillboardPlacements(
            { ...DEFAULT_AD_BILLBOARDS_CONFIG, enabled: true, pattern: 'wash_only', items: [] },
            size,
            () => 0,
            [],
            { active: false, modeTag: 'none', routeWaypoints: [], focalTargets: [], washStations, brandingZones, surfaceMode, mapAdSlots: slots },
            fmt,
          );
          assert.ok(placedClean.length >= 2, `${map.id}/${surfaceMode}/${fmt} returned only ${placedClean.length}`);

          // Case 2: even if edu active=true modeTag='colors' yields empty wash stations, falls back to calibrated slots
          const placedFallback = computeAdBillboardPlacements(
            { ...DEFAULT_AD_BILLBOARDS_CONFIG, enabled: true, pattern: 'wash_only', items: [] },
            size,
            () => 0,
            [],
            { active: true, modeTag: 'colors', routeWaypoints: [], focalTargets: [], washStations, brandingZones, surfaceMode, mapAdSlots: slots },
            fmt,
          );
          assert.ok(placedFallback.length >= 2, `${map.id}/${surfaceMode}/${fmt} edu fallback returned only ${placedFallback.length}`);
        }
      }
    }
  });
});
