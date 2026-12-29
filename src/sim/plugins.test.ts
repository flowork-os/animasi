import assert from 'node:assert/strict';
import test from 'node:test';
import { OBJECT_PLUGINS, OBJECT_PLUGIN_MAP, getObjectPlugin } from '../objects/registry.ts';
import {
  KIDS_MAP_PLUGINS,
  MAP_PLUGINS,
  STANDARD_MAP_PLUGINS,
  getKidsMapPlugin,
  getStandardMapPlugin,
} from '../maps/registry.ts';
import { ASSET_CATALOG, MAP_PRESETS } from './catalog.ts';
import { KIDS_LIVE_PRESETS } from './kidsPresets.ts';

test('src/objects registry auto-discovers all 67 self-contained object plugins', () => {
  assert.equal(OBJECT_PLUGINS.length, 67);
  assert.equal(OBJECT_PLUGIN_MAP.size, 67);
  assert.equal(ASSET_CATALOG.length, OBJECT_PLUGINS.length);

  const ids = new Set<string>();
  for (const plugin of OBJECT_PLUGINS) {
    assert.ok(plugin.id.length > 0);
    assert.ok(!ids.has(plugin.id), `Duplicate object plugin id: ${plugin.id}`);
    ids.add(plugin.id);
    assert.equal(typeof plugin.name, 'string');
    assert.equal(typeof plugin.build3D, 'function');
    assert.ok(getObjectPlugin(plugin.id) === plugin);
  }
  assert.ok(OBJECT_PLUGIN_MAP.has('monster_titan'));
  assert.ok(OBJECT_PLUGIN_MAP.has('gank_motor'));
  assert.ok(OBJECT_PLUGIN_MAP.has('ninja_unit'));
  assert.ok(OBJECT_PLUGIN_MAP.has('satria_bintang'));
  assert.ok(OBJECT_PLUGIN_MAP.has('penjaga_lampion'));
  assert.ok(OBJECT_PLUGIN_MAP.has('penjelajah_aurora'));
  assert.ok(OBJECT_PLUGIN_MAP.has('siluman_rubah'));
  assert.ok(OBJECT_PLUGIN_MAP.has('tank_mini'));
  assert.ok(OBJECT_PLUGIN_MAP.has('monster_truck'));
  for (const id of ['supercar_svj', 'suv_g63', 'pickup_raptor', 'tank_abrams', 'tank_leopard', 'tank_t90', 'tank_merkava']) {
    const p = OBJECT_PLUGIN_MAP.get(id);
    assert.ok(p, `Missing vehicle plugin: ${id}`);
    assert.equal(p.category, 'kendaraan');
    assert.equal(p.interaction, 'vehicle');
  }
});

test('src/maps registry auto-discovers 21 standard maps and 4 kids live maps', () => {
  assert.equal(MAP_PLUGINS.length, 25);
  assert.equal(STANDARD_MAP_PLUGINS.length, 21);
  assert.equal(KIDS_MAP_PLUGINS.length, 4);
  assert.equal(MAP_PRESETS.length, STANDARD_MAP_PLUGINS.length);
  assert.equal(KIDS_LIVE_PRESETS.length, KIDS_MAP_PLUGINS.length);
  for (const id of [
    'pelabuhan_kontainer',
    'gunung_berapi',
    'kota_cyberpunk',
    'gurun_ngarai',
    'kota_terbengkalai',
    'kota_mini',
    'taman_dino',
    'mega_ramp',
    'lembah_sakura',
    'festival_lampion',
    'teluk_aurora',
    'hutan_kunang',
  ]) {
    assert.ok(getStandardMapPlugin(id), `Missing map plugin: ${id}`);
  }
  for (const id of ['festival_lampion', 'teluk_aurora', 'hutan_kunang']) {
    assert.equal(getStandardMapPlugin(id)?.preset.defaultTimeOfDay, 'malam');
  }

  for (const m of STANDARD_MAP_PLUGINS) {
    assert.equal(typeof m.buildObjects, 'function');
    assert.equal(typeof m.sampleTerrain, 'function');
    assert.ok(getStandardMapPlugin(m.id) === m);
    const sample = m.sampleTerrain!(0, 0, m.preset.terrainSize);
    assert.ok(Number.isFinite(sample.height));
  }

  for (const k of KIDS_MAP_PLUGINS) {
    assert.equal(typeof k.buildScene, 'function');
    assert.ok(getKidsMapPlugin(k.id) === k);
  }
});
