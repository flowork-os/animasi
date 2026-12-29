import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildConvoyEscapeLayout,
  buildEliminationRaceLayout,
  buildMeleeDuelLayout,
  buildObstacleChallengeLayout,
  buildPoliceChasePositions,
  pickEliminationLastPlace,
} from './challengeModes.ts';

test('buildObstacleChallengeLayout generates exactly 100 bounded obstacles ahead of hero', () => {
  const items = buildObstacleChallengeLayout({ x: 0, z: 0 }, 0, 106);
  assert.equal(items.length, 100);
  for (const it of items) {
    assert.ok(Math.abs(it.x) <= 100 && Math.abs(it.z) <= 100, `Out of bounds: ${it.name}`);
    assert.ok(it.z < 0, 'Obstacles must spawn ahead (-Z) at yaw 0');
  }
  assert.ok(items.some((it) => it.assetId === 'domino_block'));
  assert.ok(items.some((it) => it.assetId === 'physics_ball'));
  assert.ok(items.some((it) => it.isExplosiveBarrel));
  assert.ok(items.some((it) => it.assetId === 'ring_gate'));
});

test('buildPoliceChasePositions spawns patrol cars fanned behind the hero', () => {
  const squad = buildPoliceChasePositions({ x: 5, z: -10 }, 0, 106, 4);
  assert.equal(squad.length, 4);
  for (const cop of squad) {
    assert.equal(cop.assetId, 'police_car');
    assert.ok(cop.z > -10, 'Police cars must spawn behind (+Z) hero at yaw 0');
    assert.ok(Math.abs(cop.x) <= 98 && Math.abs(cop.z) <= 98);
  }
});

test('elimination race layout and last-place selector work accurately', () => {
  const layout = buildEliminationRaceLayout({ x: 0, z: 0 }, 0, 106);
  assert.equal(layout.racers.length, 6);
  assert.ok(layout.props.some((p) => p.assetId === 'ring_gate'));

  // At yaw = 0 forward is -Z, so largest Z (+Z) is trailing last place
  const last = pickEliminationLastPlace(
    [
      { id: 'first', x: 0, z: -40 },
      { id: 'mid', x: 2, z: -20 },
      { id: 'last', x: -1, z: -5 },
    ],
    0,
  );
  assert.equal(last?.id, 'last');
  assert.equal(pickEliminationLastPlace([{ id: 'solo', x: 0, z: 0 }], 0), null);
});

test('buildConvoyEscapeLayout spawns escorts ahead and Boss/Gank pursuers behind', () => {
  const layout = buildConvoyEscapeLayout({ x: 0, z: 0 }, 0, 106);
  assert.equal(layout.escorts.length, 2);
  assert.equal(layout.pursuers.length, 3);
  assert.ok(layout.pursuers.some((p) => p.assetId === 'monster_titan'));
  assert.ok(layout.escorts.every((e) => e.z < 0));
  assert.ok(layout.pursuers.every((p) => p.z > 0));
});

test('buildMeleeDuelLayout faces Ninja Katana and Roblox Juara symmetrically', () => {
  const duel = buildMeleeDuelLayout({ x: 0, z: 0 }, 0, 106);
  assert.equal(duel.ninja.assetId, 'ninja_unit');
  assert.equal(duel.roblox.assetId, 'roblox_avatar');
  assert.ok(duel.ninja.x < duel.roblox.x);
  assert.ok(duel.props.some((p) => p.assetId === 'ring_gate'));
});

