import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_IDS } from '../../maps/registry.generated.ts';
import { getVClipUniversalMapIds, isVClipUniversalMap, VCLIP_EXCLUDED_MAP_IDS } from './mapPool.ts';
import {
  classifyVClipMapObject,
  getAllowedCameoEntitiesForMap,
  getAllowedVehiclesForMap,
  VCLIP_SPECIAL_VEHICLE_IDS,
  VCLIP_UNIVERSAL_VEHICLE_IDS,
} from './worldCatalog.ts';

test('Fase 15A: universal map pool excludes kids, dino, and mega_ramp without deleting MAP_IDS', () => {
  assert.equal(MAP_IDS.length, 31);
  const universal = getVClipUniversalMapIds();
  assert.equal(universal.length, 25);
  for (const blocked of VCLIP_EXCLUDED_MAP_IDS) {
    assert.ok(MAP_IDS.includes(blocked), `${blocked} must stay in src/maps/`);
    assert.equal(isVClipUniversalMap(blocked), false);
    assert.equal(universal.includes(blocked), false);
  }
  assert.equal(isVClipUniversalMap('lembah_sakura'), true);
  assert.equal(isVClipUniversalMap('perempatan_shibuya'), true);
});

test('Fase 15A: arena/game props and theme-mismatched props are excluded', () => {
  for (const id of ['physics_ball', 'ring_gate', 'trampoline', 'swing_gate', 'wobble_bridge', 'ramp']) {
    assert.equal(classifyVClipMapObject({ assetId: id, kind: 'prop' }), 'exclude');
  }
  assert.equal(classifyVClipMapObject({ assetId: 'barn', kind: 'prop' }, 'kota_cyberpunk'), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'barn', kind: 'prop' }, 'ladang'), 'scenic');
  assert.equal(classifyVClipMapObject({ assetId: 'traffic_cone', kind: 'prop' }, 'lembah_sakura'), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'traffic_cone', kind: 'prop' }, 'kota_mini'), 'scenic');
});

test('Fase 15A: special vehicles & wild animals stay separated from universal pools', () => {
  const stdVehicles = getAllowedVehiclesForMap('lembah_sakura', false);
  assert.deepEqual(stdVehicles, [...VCLIP_UNIVERSAL_VEHICLE_IDS]);
  for (const sp of VCLIP_SPECIAL_VEHICLE_IDS) {
    assert.equal(stdVehicles.includes(sp), false);
  }
  const cityCameos = getAllowedCameoEntitiesForMap('perempatan_shibuya');
  assert.equal(cityCameos.includes('lion'), false);
  assert.equal(cityCameos.includes('elephant'), false);
  const forestCameos = getAllowedCameoEntitiesForMap('hutan_kunang');
  assert.equal(forestCameos.includes('lion'), true);
});
