import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANIMAL_ASSET_IDS,
  createLivingWanderState,
  getLivingCreatureSpeedProfile,
  isAnimalCreature,
  isLivingCreature,
  nudgeOutsideSpellingCorridor,
  shouldLivingCreatureRoam,
  stepLivingCreatureWander,
} from './livingWorld.ts';
import { computeSpellingLayout, isPointInSpellingCorridor } from './spelling.ts';
import type { SceneObject } from './types.ts';

const ALL_CHARACTER_ASSET_IDS = [
  'citizen',
  'monster_titan',
  'ninja_unit',
  'penjaga_lampion',
  'penjelajah_aurora',
  'roblox_avatar',
  'robot_unit',
  'satria_bintang',
  'siluman_rubah',
] as const;

function makeCreature(
  id: string,
  assetId: string,
  interaction: SceneObject['interaction'],
  overrides: Partial<SceneObject> = {},
): Pick<SceneObject, 'id' | 'assetId' | 'interaction' | 'battleTeam' | 'visible' | 'waypoints'> {
  return {
    id,
    assetId,
    interaction,
    battleTeam: undefined,
    visible: true,
    waypoints: [],
    ...overrides,
  };
}

test('identifies all 4 animal species and all 9 character types as living creatures', () => {
  for (const animalId of ANIMAL_ASSET_IDS) {
    const obj = makeCreature(`a_${animalId}`, animalId, 'animal');
    assert.equal(isAnimalCreature(obj), true, `${animalId} must be animal`);
    assert.equal(isLivingCreature(obj), true, `${animalId} must be living`);
    const profile = getLivingCreatureSpeedProfile(animalId, 'animal');
    assert.ok(profile.minSpeed > 0 && profile.maxSpeed >= profile.minSpeed);
  }
  for (const charId of ALL_CHARACTER_ASSET_IDS) {
    const obj = makeCreature(`c_${charId}`, charId, 'character');
    assert.equal(isAnimalCreature(obj), false, `${charId} must not be animal`);
    assert.equal(isLivingCreature(obj), true, `${charId} must be living`);
    const profile = getLivingCreatureSpeedProfile(charId, 'character');
    assert.ok(profile.minSpeed > 0 && profile.maxSpeed >= profile.minSpeed);
  }
  // Non-living objects must return false
  assert.equal(isLivingCreature(makeCreature('v1', 'sport_car', 'vehicle')), false);
  assert.equal(isLivingCreature(makeCreature('t1', 'oak_tree', 'static')), false);
});

test('shouldLivingCreatureRoam keeps all animals and non-runner characters alive in Spelling Mode', () => {
  const runnerId = 'c_roblox_avatar';
  const ctx = {
    paused: false,
    spellingActive: true,
    spellingRunnerId: runnerId,
    battleActive: false,
    runActive: false,
    isPlayMode: true,
    activeControlId: runnerId,
  };

  for (const animalId of ANIMAL_ASSET_IDS) {
    const animal = makeCreature(`a_${animalId}`, animalId, 'animal');
    assert.equal(shouldLivingCreatureRoam(animal, ctx), true, `${animalId} must walk in Spelling Mode`);
  }
  for (const charId of ALL_CHARACTER_ASSET_IDS) {
    const ch = makeCreature(`c_${charId}`, charId, 'character');
    if (ch.id === runnerId) {
      assert.equal(shouldLivingCreatureRoam(ch, ctx), false, 'Spelling runner must not be double-moved');
    } else {
      assert.equal(shouldLivingCreatureRoam(ch, ctx), true, `${charId} must walk in Spelling Mode`);
    }
  }
});

test('shouldLivingCreatureRoam respects Battle, Play, RUN waypoints, pause, and hidden/knockback guards', () => {
  const cow = makeCreature('cow_1', 'cow', 'animal');
  const hero = makeCreature('hero_1', 'roblox_avatar', 'character');
  const wpChar = makeCreature('wp_1', 'citizen', 'character', {
    waypoints: [
      { x: 0, y: 0, z: 0 },
      { x: 20, y: 0, z: 20 },
    ],
  });

  // Battle mode: animal still roams, combatant hero yields to battle loop
  const battleCtx = {
    paused: false,
    spellingActive: false,
    spellingRunnerId: null,
    battleActive: true,
    runActive: false,
    isPlayMode: false,
    activeControlId: null,
  };
  assert.equal(shouldLivingCreatureRoam(cow, battleCtx), true);
  assert.equal(shouldLivingCreatureRoam(hero, battleCtx), false);

  // Paused stops everyone
  assert.equal(shouldLivingCreatureRoam(cow, { ...battleCtx, paused: true }), false);

  // Active RUN skips waypoint actors so they follow their track
  assert.equal(shouldLivingCreatureRoam(wpChar, { ...battleCtx, battleActive: false, runActive: true }), false);
  assert.equal(shouldLivingCreatureRoam(cow, { ...battleCtx, battleActive: false, runActive: true }), true);

  // Hidden / knocked back / broken skip roaming
  assert.equal(shouldLivingCreatureRoam(cow, { ...battleCtx, hiddenIds: new Set(['cow_1']) }), false);
  assert.equal(shouldLivingCreatureRoam(cow, { ...battleCtx, knockedBackIds: new Set(['cow_1']) }), false);
  assert.equal(shouldLivingCreatureRoam(cow, { ...battleCtx, brokenIds: new Set(['cow_1']) }), false);
});

test('all animals and characters actually walk and advance position over time', () => {
  const creatures = [
    ...ANIMAL_ASSET_IDS.map((id) => ({ id: `a_${id}`, assetId: id, interaction: 'animal' as const })),
    ...ALL_CHARACTER_ASSET_IDS.map((id) => ({ id: `c_${id}`, assetId: id, interaction: 'character' as const })),
  ];

  for (let i = 0; i < creatures.length; i++) {
    const c = creatures[i];
    let x = (i - 6) * 4;
    let z = ((i % 4) - 2) * 8;
    let yaw = 0;
    const state = createLivingWanderState(c.id, x, z, c.assetId, c.interaction, 90, 0);
    const startX = x;
    const startZ = z;
    let maxSpeed = 0;

    for (let f = 1; f <= 60; f++) {
      const res = stepLivingCreatureWander(state, x, z, yaw, c.assetId, c.interaction, 90, 1 / 30, f / 30);
      x = res.x;
      z = res.z;
      yaw = res.rotationY;
      maxSpeed = Math.max(maxSpeed, res.speed);
      assert.ok(Math.abs(x) <= 90 && Math.abs(z) <= 90, `${c.assetId} must stay inside arenaLimit`);
    }
    const movedDist = Math.hypot(x - startX, z - startZ);
    assert.ok(movedDist > 1.5, `${c.assetId} must walk meaningfully (moved ${movedDist.toFixed(2)}m)`);
    assert.ok(maxSpeed > 1.0, `${c.assetId} speed must drive gait animation (${maxSpeed.toFixed(2)})`);
  }
});

test('nudgeOutsideSpellingCorridor and stepLivingCreatureWander stay clear of spelling corridor', () => {
  const layout = computeSpellingLayout('ARKA', { mapSize: 360, secondsPerLetter: 5, routeSeed: 4242 });
  const mid = layout.letters[1];
  assert.equal(isPointInSpellingCorridor(mid.x, mid.z, layout, 13.5), true);

  const nudged = nudgeOutsideSpellingCorridor(mid.x, mid.z, layout, 13.5, 95, 7);
  assert.equal(nudged.moved, true);
  assert.equal(isPointInSpellingCorridor(nudged.x, nudged.z, layout, 13.5), false);

  let x = nudged.x;
  let z = nudged.z;
  let yaw = 0;
  const state = createLivingWanderState('dog_spell', x, z, 'dog', 'animal', 95, 0, {
    corridorLayout: layout,
    corridorMargin: 13.5,
  });

  for (let f = 1; f <= 180; f++) {
    const res = stepLivingCreatureWander(state, x, z, yaw, 'dog', 'animal', 95, 1 / 30, f / 30, {
      corridorLayout: layout,
      corridorMargin: 13.5,
    });
    x = res.x;
    z = res.z;
    yaw = res.rotationY;
    assert.equal(
      isPointInSpellingCorridor(x, z, layout, 13.5),
      false,
      `dog wandered onto spelling corridor at frame ${f} (${x.toFixed(1)}, ${z.toFixed(1)})`,
    );
  }
});
