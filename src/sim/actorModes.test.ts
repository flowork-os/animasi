import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAIN_HERO_ASSET_IDS,
  PARKABLE_VEHICLE_ASSET_IDS,
  canBoardVehicle,
  canTriggerMeleeParry,
  computeEliminationRaceWaypoints,
  computeMonsterStompPose,
  getBoardingPromptEn,
  isPrimaryRoleEligible,
  pickFallbackMainActor,
  pickPlayMainCharacter,
  resolveActorSurfaceY,
  resolveCharacterAnimKind,
  resolveTourMainActor,
  shouldAutoTrafficMoveActor,
} from './actorModes.ts';
import { OBJECT_PLUGIN_MAP } from '../objects/registry.ts';
import { KIDS_MAP_PLUGINS, STANDARD_MAP_PLUGINS } from '../maps/registry.ts';
import { createTerrainForPreset } from './physics.ts';
import { canBeBattleHero, pickBattleTarget, type BattleTargetCandidate, DEFAULT_BATTLE_SETTINGS } from './battle.ts';
import { getWeaponForAsset } from './weapons.ts';
import { buildConvoyEscapeLayout } from './challengeModes.ts';

test('all 33 main objects exist in registry, can be battle hero, and have valid weapons', () => {
  assert.equal(MAIN_HERO_ASSET_IDS.length, 33);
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

test('all 33 main objects can participate in battle targeting across ffa, team, boss, chase, derby, koth', () => {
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

test('PUBG-style role separation allows only characters as primary and builds English F prompts', () => {
  assert.equal(isPrimaryRoleEligible({ interaction: 'character' }), true);
  assert.equal(isPrimaryRoleEligible({ interaction: 'vehicle' }), false);
  assert.equal(isPrimaryRoleEligible({ interaction: 'aircraft' }), false);

  assert.equal(canBoardVehicle({ interaction: 'character' }, { interaction: 'vehicle' }), true);
  assert.equal(canBoardVehicle({ interaction: 'character' }, { interaction: 'aircraft' }), true);
  assert.equal(canBoardVehicle({ interaction: 'vehicle' }, { interaction: 'vehicle' }), false);

  const picked = pickPlayMainCharacter([
    { id: 'truck', isMainVehicle: true, interaction: 'vehicle' as const, visible: true },
    { id: 'hero', isMainVehicle: false, interaction: 'character' as const, visible: true },
  ]);
  assert.equal(picked?.id, 'hero');

  assert.deepEqual(getBoardingPromptEn('M1A2 Abrams', null), {
    action: 'enter',
    targetName: 'M1A2 Abrams',
    text: 'Press [F] to Enter M1A2 Abrams',
  });
  assert.deepEqual(getBoardingPromptEn(null, 'M1A2 Abrams'), {
    action: 'exit',
    targetName: 'M1A2 Abrams',
    text: 'Press [F] to Exit M1A2 Abrams',
  });
  assert.equal(getBoardingPromptEn(null, null), null);
});

test('resolveTourMainActor honors chosen vehicle/aircraft for Eja Kata, Auto A-Z & Shape Tour', () => {
  const scene = [
    { id: 'hero', assetId: 'citizen', isMainVehicle: true, interaction: 'character' as const, visible: true },
    { id: 'parked_tank_abrams', assetId: 'tank_abrams', isMainVehicle: false, interaction: 'vehicle' as const, visible: true },
    { id: 'parked_helicopter', assetId: 'helicopter', isMainVehicle: false, interaction: 'aircraft' as const, visible: true },
  ];
  assert.equal(resolveTourMainActor(scene, 'parked_tank_abrams')?.id, 'parked_tank_abrams');
  assert.equal(resolveTourMainActor(scene, 'parked_helicopter')?.id, 'parked_helicopter');
  assert.equal(resolveTourMainActor(scene, 'missing_id')?.id, 'hero');
  assert.equal(resolveTourMainActor(scene, null)?.id, 'hero');
});

test('parked scattered vehicles stay stationary under autoTraffic and exist across all 25 maps', () => {
  assert.equal(PARKABLE_VEHICLE_ASSET_IDS.length, 24);
  for (const id of PARKABLE_VEHICLE_ASSET_IDS) {
    const def = OBJECT_PLUGIN_MAP.get(id);
    assert.ok(def, `Missing parkable asset ${id}`);
    assert.ok(def.interaction === 'vehicle' || def.interaction === 'aircraft');
  }

  assert.equal(
    shouldAutoTrafficMoveActor(
      { id: 'parked_sport_car', assetId: 'sport_car', interaction: 'vehicle', visible: true, waypoints: [], isParked: true },
      { battleActive: false, runActive: false, isPlayMode: true, activeControlId: 'hero' },
    ),
    false,
  );

  for (const m of STANDARD_MAP_PLUGINS) {
    const objs = m.buildObjects();
    const present = new Set(objs.map((o) => o.assetId));
    for (const vid of PARKABLE_VEHICLE_ASSET_IDS) {
      assert.ok(present.has(vid), `Standard map ${m.id} missing parked/active vehicle ${vid}`);
    }
    const parked = objs.filter((o) => o.isParked);
    assert.ok(parked.length >= 1, `Standard map ${m.id} should contain parked scattered vehicles`);
    for (const p of parked) {
      assert.equal(p.waypoints.length, 0);
      assert.equal(p.isMainVehicle, false);
    }
  }

  for (const k of KIDS_MAP_PLUGINS) {
    const built = k.buildScene((presetId) => createTerrainForPreset(presetId));
    const present = new Set(built.objects.map((o) => o.assetId));
    for (const vid of PARKABLE_VEHICLE_ASSET_IDS) {
      assert.ok(present.has(vid), `Kids map ${k.id} missing parked/active vehicle ${vid}`);
    }
  }
});


