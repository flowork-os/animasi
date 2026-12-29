import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCoverDamage,
  computeComboMultiplier,
  computeDerbyRamImpact,
  computeDerbyRingRadius,
  createBossTelegraphAttack,
  createCoverState,
  createHeroEvolutionState,
  createKothZoneState,
  isOutsideDerbyRing,
  isPointInTelegraph,
  pickNextKothAnchor,
  registerHeroKillEvolution,
  stepBossTelegraph,
  stepHeroEvolution,
  stepKothZone,
} from './battleV4';

test('combo multiplier and weapon evolution scale cleanly across kills and decay safely', () => {
  let evo = createHeroEvolutionState();
  assert.equal(evo.level, 1);
  assert.equal(evo.multiplier, 1);

  for (let i = 0; i < 3; i++) {
    const res = registerHeroKillEvolution(evo, 'rival');
    evo = res.next;
    if (i === 2) assert.equal(res.justEvolved, true);
  }
  assert.equal(evo.level, 2);
  assert.equal(evo.tierLabel, 'STRIKER');
  assert.equal(evo.comboCount, 3);
  assert.equal(computeComboMultiplier(evo.comboCount), 2);
  assert.ok(evo.damageMult > 1);
  assert.ok(evo.cooldownMult < 1);

  // Advance past combo decay window: combo resets, evolution level stays
  evo = stepHeroEvolution(evo, 10);
  assert.equal(evo.comboCount, 0);
  assert.equal(evo.multiplier, 1);
  assert.equal(evo.level, 2);

  // Reach APEX tier (12 kills)
  for (let i = 0; i < 9; i++) {
    evo = registerHeroKillEvolution(evo, i === 8 ? 'boss' : 'monster').next;
  }
  assert.equal(evo.level, 4);
  assert.equal(evo.tierLabel, 'APEX');
  assert.equal(evo.burstCount, 3);
  assert.equal(evo.progressPct, 100);
});

test('boss telegraph attacks detect hits for both ground slam and sweep lane', () => {
  const slam = createBossTelegraphAttack({ x: 0, y: 0, z: 0 }, { x: 20, y: 0, z: 0 }, 10, 1, 'ground_slam');
  assert.equal(isPointInTelegraph({ x: 20, y: 0, z: 0 }, slam), true);
  assert.equal(isPointInTelegraph({ x: 28, y: 0, z: 0 }, slam), true);
  assert.equal(isPointInTelegraph({ x: 40, y: 0, z: 0 }, slam), false);
  assert.equal(stepBossTelegraph(slam, 10.5).phase, 'warning');
  assert.equal(stepBossTelegraph(slam, 12.0).phase, 'detonate');

  const lane = createBossTelegraphAttack({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 10, 2, 'sweep_lane');
  assert.equal(isPointInTelegraph({ x: 15, y: 0, z: 1.5 }, lane), true);
  assert.equal(isPointInTelegraph({ x: 15, y: 0, z: 6 }, lane), false);
  assert.equal(isPointInTelegraph({ x: -3, y: 0, z: 0 }, lane), false);
});

test('destructible cover transitions intact -> cracked -> critical -> destroyed', () => {
  let cover = createCoverState(100);
  assert.equal(cover.stage, 'intact');

  const r1 = applyCoverDamage(cover, 35);
  cover = r1.next;
  assert.equal(cover.stage, 'cracked');
  assert.equal(r1.stageChanged, true);
  assert.equal(r1.justDestroyed, false);

  const r2 = applyCoverDamage(cover, 40);
  cover = r2.next;
  assert.equal(cover.stage, 'critical');

  const r3 = applyCoverDamage(cover, 30);
  cover = r3.next;
  assert.equal(cover.stage, 'destroyed');
  assert.equal(r3.justDestroyed, true);
});

test('demolition derby ring shrinks smoothly and computes ramming knockback', () => {
  const startR = computeDerbyRingRadius(0, 64, 22, 40);
  const midR = computeDerbyRingRadius(20, 64, 22, 40);
  const endR = computeDerbyRingRadius(50, 64, 22, 40);
  assert.equal(startR, 64);
  assert.ok(midR < startR && midR > endR);
  assert.equal(endR, 22);

  assert.equal(isOutsideDerbyRing({ x: 30, z: 0 }, { x: 0, z: 0 }, 22), true);
  assert.equal(isOutsideDerbyRing({ x: 10, z: 0 }, { x: 0, z: 0 }, 22), false);

  const ram = computeDerbyRamImpact({ x: 0, z: 0 }, { x: 2.5, z: 0 }, 24, 8);
  assert.equal(ram.hit, true);
  assert.ok(ram.damageToB > ram.damageToA);
  assert.ok(ram.knockback > 10);
});

test('king of the hill capture zone charges, contests, captures, and rotates anchor', () => {
  let zone = createKothZoneState(0, 0, 12);
  const contested = stepKothZone(zone, { x: 2, z: 0 }, [{ x: -3, z: 0 }], 1);
  assert.equal(contested.next.status, 'contested');
  assert.equal(contested.next.progressPct, 0);

  let captured = false;
  for (let i = 0; i < 20; i++) {
    const res = stepKothZone(zone, { x: 2, z: 0 }, [], 0.25);
    zone = res.next;
    if (res.justCaptured) captured = true;
  }
  assert.equal(captured, true);
  assert.equal(zone.capturesCount, 1);

  const nextSpot = pickNextKothAnchor(80, 7.3, zone.zoneIndex);
  assert.notEqual(nextSpot.zoneIndex, zone.zoneIndex);
});
