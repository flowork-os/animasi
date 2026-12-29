import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAIN_HERO_ASSET_IDS,
  canTriggerMeleeParry,
  computeEliminationRaceWaypoints,
  computeMonsterStompPose,
  pickFallbackMainActor,
  resolveActorSurfaceY,
  resolveCharacterAnimKind,
  shouldAutoTrafficMoveActor,
} from './actorModes.ts';
import { OBJECT_PLUGIN_MAP } from '../objects/registry.ts';
import { canBeBattleHero, pickBattleTarget, type BattleTargetCandidate, DEFAULT_BATTLE_SETTINGS } from './battle.ts';
import { getWeaponForAsset } from './weapons.ts';
import { buildConvoyEscapeLayout } from './challengeModes.ts';

test('all 29 main objects exist in registry, can be battle hero, and have valid weapons', () => {
  assert.equal(MAIN_HERO_ASSET_IDS.length, 29);
  for (const id of MAIN_HERO_ASSET_IDS) {
    const def = OBJECT_PLUGIN_MAP.get(id);
    assert.ok(def, `Missing object plugin definition for ${id}`);
    assert.equal(
      canBeBattleHero({ assetId: id, interaction: def.interaction }),
      true,
      `${id} must be eligible as battle hero / main actor`,
    );
    const weapon = getWeaponForAsset(id);
    assert.ok(weapon && weapon.weaponId, `${id} must resolve to a valid weapon`);
  }
});

test('all 29 main objects can participate in battle targeting across ffa, team, boss, chase, derby, koth', () => {
  const modes = ['ffa', 'team', 'boss', 'chase', 'derby', 'koth'] as const;
  for (const id of MAIN_HERO_ASSET_IDS) {
    const def = OBJECT_PLUGIN_MAP.get(id)!;
    const hero: BattleTargetCandidate = {
      id: 'hero',
      assetId: id,
      interaction: def.interaction,
      name: def.name,
      x: 0,
      y: 0,
      z: 0,
      alive: true,
      isMainHero: true,
      battleTeam: 'hero',
    };
    const enemyMonster: BattleTargetCandidate = {
      id: 'm1',
      assetId: 'monster_titan',
      interaction: 'character',
      name: 'Boss Monster',
      x: 20,
      y: 0,
      z: 0,
      alive: true,
      isMainHero: false,
      battleTeam: 'enemy',
      isBoss: true,
    };
    for (const mode of modes) {
      const picked = pickBattleTarget(
        hero,
        [hero, enemyMonster],
        { ...DEFAULT_BATTLE_SETTINGS, active: true, battleMode: mode },
        1.23,
      );
      assert.ok(picked && picked.id === 'm1', `${id} failed to acquire target in mode ${mode}`);
    }
  }
});

test('aircraft hover above ground and boat floats on water across spelling, run, and battle', () => {
  for (const mode of ['spelling', 'run', 'battle'] as const) {
    for (const airId of ['helicopter', 'light_jet', 'prop_plane']) {
      const res = resolveActorSurfaceY({
        assetId: airId,
        interaction: 'aircraft',
        baseGroundY: 2,
        waterVisible: true,
        waterBaseY: 0,
        clockSec: 1.5,
        mode,
      });
      assert.equal(res.isAirborne, true, `${airId} must be airborne in ${mode}`);
      assert.ok(res.y > 4.5, `${airId} must fly above ground in ${mode} (got ${res.y})`);
    }
    const boat = resolveActorSurfaceY({
      assetId: 'kapal_laut',
      interaction: 'vehicle',
      baseGroundY: -3,
      waterVisible: true,
      waterBaseY: 0,
      clockSec: 1.2,
      mode,
    });
    assert.equal(boat.isBoatOnWater, true);
    assert.ok(boat.y > -0.5 && boat.y < 0.5, `kapal_laut must float near water surface in ${mode} (got ${boat.y})`);
  }
});

test('monster_titan uses opposite-phase stomp pose and valid melee parry', () => {
  const pose = computeMonsterStompPose(1.0, 12, 0, null);
  assert.ok(Math.abs(pose.legLX + pose.legRX) < 1e-6, 'Legs must swing opposite');
  assert.ok(pose.bodyY >= 0, 'Body stomp bounce must stay non-negative');
  const slamPose = computeMonsterStompPose(1.0, 6, 0, 0.35);
  assert.ok(slamPose.armRX > 1.5, 'Monster arm must raise during slam windup');
  assert.equal(resolveCharacterAnimKind({ assetId: 'monster_titan', interaction: 'character' }), 'monster_stomp');
  assert.equal(canTriggerMeleeParry('monster_titan'), true);
  assert.equal(canTriggerMeleeParry('ninja_unit'), true);
  assert.equal(canTriggerMeleeParry('roblox_avatar'), true);
});

test('all 8 hero character rigs resolve to hero_rig animation', () => {
  const heroes = [
    'roblox_avatar',
    'ninja_unit',
    'robot_unit',
    'citizen',
    'satria_bintang',
    'penjaga_lampion',
    'penjelajah_aurora',
    'siluman_rubah',
  ];
  for (const id of heroes) {
    assert.equal(resolveCharacterAnimKind({ assetId: id, interaction: 'character' }), 'hero_rig');
  }
});

test('shouldAutoTrafficMoveActor prevents dual-AI conflict during battle and wakes main without waypoints in RUN', () => {
  // Battle combatant vehicle (e.g. Police Chase cop / Convoy Escort) must NOT be double-moved by autoTraffic
  assert.equal(
    shouldAutoTrafficMoveActor(
      { id: 'cop1', assetId: 'police_car', interaction: 'vehicle', battleTeam: 'enemy', visible: true, waypoints: [] },
      { battleActive: true, runActive: false, isPlayMode: true, activeControlId: 'hero' },
    ),
    false,
  );
  // Main object with NO waypoints in RUN mode SHOULD patrol autonomously
  assert.equal(
    shouldAutoTrafficMoveActor(
      { id: 'hero', assetId: 'supercar_svj', interaction: 'vehicle', visible: true, waypoints: [] },
      { battleActive: false, runActive: true, isPlayMode: true, activeControlId: 'hero', isMainVehicle: true },
    ),
    true,
  );
  // Main character with NO waypoints in RUN mode SHOULD also patrol autonomously
  assert.equal(
    shouldAutoTrafficMoveActor(
      { id: 'heroChar', assetId: 'satria_bintang', interaction: 'character', visible: true, waypoints: [] },
      { battleActive: false, runActive: true, isPlayMode: true, activeControlId: 'heroChar', isMainVehicle: true },
    ),
    true,
  );
  // Non-combatant vehicle keeps roaming in battle
  assert.equal(
    shouldAutoTrafficMoveActor(
      { id: 'bus1', assetId: 'city_bus', interaction: 'vehicle', visible: true, waypoints: [] },
      { battleActive: true, runActive: false, isPlayMode: true, activeControlId: 'hero' },
    ),
    true,
  );
});

test('pickFallbackMainActor falls back across vehicle, aircraft, and character', () => {
  assert.equal(
    pickFallbackMainActor([
      { isMainVehicle: false, assetId: 'light_jet', interaction: 'aircraft', visible: true },
    ])?.assetId,
    'light_jet',
  );
  assert.equal(
    pickFallbackMainActor([
      { isMainVehicle: false, assetId: 'ninja_unit', interaction: 'character', visible: true },
    ])?.assetId,
    'ninja_unit',
  );
});

test('convoy escape spawns real monster_titan boss and elimination race generates forward waypoints', () => {
  const convoy = buildConvoyEscapeLayout({ x: 0, z: 0 }, 0, 106);
  const boss = convoy.pursuers.find((p) => p.name.includes('Boss'));
  assert.ok(boss && boss.assetId === 'monster_titan', 'Convoy Escape boss must use monster_titan');
  assert.ok(OBJECT_PLUGIN_MAP.has(boss.assetId), 'Boss asset must exist in registry');

  const wps = computeEliminationRaceWaypoints(0, 0, 0, 106, 96);
  assert.ok(wps.length >= 2);
  assert.ok(wps[wps.length - 1].z < wps[0].z, 'At yaw 0 waypoints must progress toward -Z');
});
