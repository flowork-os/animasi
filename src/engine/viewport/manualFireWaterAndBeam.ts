import * as THREE from 'three';
import {
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
} from '../../sim/battle.ts';
import { applyDamageTick } from '../../sim/traffic.ts';
import { findWeaponTargetInCone, type WeaponSpec } from '../../sim/weapons.ts';
import type { WeaponFireProfile } from '../../sim/weaponVisuals.ts';
import type { SceneObject } from '../../sim/types.ts';
import { updateRigColor, type ModelRig } from '../models.ts';
import type { SimulatorViewportProps } from './types.ts';
import type { ManualFireSubDeps, ManualFireSubState } from './manualFireSniper.ts';

export function fireManualWaterJet(
  deps: ManualFireSubDeps,
  state: ManualFireSubState,
  curP: SimulatorViewportProps,
  targetId: string,
  muzzleVec: THREE.Vector3,
  spawnDir: { x: number; y: number; z: number },
  fireProf: WeaponFireProfile,
  clockElapsed: number,
): void {
  state.manualWaterJetUntil = clockElapsed + 0.55;
  state.manualWaterJetOrigin.copy(muzzleVec);
  state.manualWaterJetTarget.set(muzzleVec.x + spawnDir.x * 18, Math.max(0.6, muzzleVec.y - 1.8 + spawnDir.y * 18), muzzleVec.z + spawnDir.z * 18);
  deps.realisticVfx.emitFlame(muzzleVec, fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
  deps.realisticVfx.emitSparks(muzzleVec, fireProf.muzzleSparkCount, 1.0, fireProf.emberColor);
  deps.realisticVfx.emitMist(state.manualWaterJetTarget, '#e0f2fe', 5, 1.35);
  deps.realisticVfx.emitFlame(state.manualWaterJetTarget, 0.55, 0.65, fireProf.flameColor);
  deps.rigMap.forEach((o, oid) => {
    if (oid === targetId || o.rig.root.position.distanceTo(state.manualWaterJetTarget) >= 9.5) return;
    if (o.meta.interaction !== 'vehicle' && o.meta.interaction !== 'aircraft') return;
    const prevDmg = deps.damageMap.get(oid) ?? 0;
    if (prevDmg > 0) {
      const nextDmg = Math.max(0, prevDmg - 0.35);
      deps.damageMap.set(oid, nextDmg);
      const fs = deps.fireStateMap.get(oid);
      if (fs) {
        fs.damage = nextDmg;
        if (nextDmg < 1) fs.respawnAt = null;
        if (nextDmg < 0.28) { fs.stage = 'intact'; fs.burning = false; fs.fireIntensity = 0; }
        else if (nextDmg < 0.56) { fs.stage = 'smoking'; fs.burning = false; fs.fireIntensity = 0.2; }
      }
      if (nextDmg === 0) {
        deps.fireStateMap.delete(oid);
        deps.damageMap.delete(oid);
        o.rig.bodyGroup.scale.set(1, 1, 1);
        o.rig.bodyGroup.rotation.set(0, 0, 0);
        updateRigColor(o.rig, o.meta.color);
        deps.realisticVfx.emitSmoke(o.rig.root.position, '#f1f5f9', 6, 1.35, 0.55);
        curP.onPlaygroundEvent?.('water', `API ${o.meta.name} DIPADAMKAN!`, '#38bdf8');
      }
    }
    const od = deps.dynMap.get(oid);
    if (od) od.speed *= 0.4;
  });
}

export function fireManualRadialWave(
  deps: ManualFireSubDeps,
  state: ManualFireSubState,
  curP: SimulatorViewportProps,
  targetId: string,
  entry: { rig: ModelRig; meta: SceneObject },
  origin: { x: number; y: number; z: number },
  spec: WeaponSpec,
  fireProf: WeaponFireProfile,
  clockElapsed: number,
): void {
  const center = new THREE.Vector3(origin.x, origin.y, origin.z);
  deps.weaponFx.spawnWave(center, spec.blastRadius, spec.ttlSec, fireProf.waveColor);
  deps.realisticVfx.emitFlame(center, fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
  deps.realisticVfx.emitSparks(center, fireProf.muzzleSparkCount, 1.35, fireProf.emberColor);
  if (spec.effectKind === 'heal') {
    deps.damageMap.delete(targetId);
    deps.fireStateMap.delete(targetId);
    entry.rig.bodyGroup.scale.set(1, 1, 1);
    entry.rig.bodyGroup.rotation.set(0, 0, 0);
    updateRigColor(entry.rig, entry.meta.color);
    deps.realisticVfx.emitMist(center, '#6ee7b7', 10, 1.45);
    deps.rigMap.forEach((o, oid) => {
      if ((o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') && o.rig.root.position.distanceTo(center) <= spec.blastRadius) {
        deps.damageMap.delete(oid);
        deps.fireStateMap.delete(oid);
        o.rig.bodyGroup.scale.set(1, 1, 1);
        o.rig.bodyGroup.rotation.set(0, 0, 0);
        updateRigColor(o.rig, o.meta.color);
        deps.realisticVfx.emitMist(o.rig.root.position, '#6ee7b7', 6, 1.2);
      }
    });
    curP.onPlaygroundEvent?.('heal', `${spec.weaponName} AKTIF!`, fireProf.waveColor);
    return;
  }
  deps.realisticVfx.emitSmoke(center, fireProf.smokeColor, 8, 1.7, 0.65);
  if (entry.meta.isMainVehicle) state.cameraShake = Math.max(state.cameraShake, 0.36);
  deps.rigMap.forEach((o, oid) => {
    if (oid === targetId || o.rig.root.position.distanceTo(center) > spec.blastRadius) return;
    const dx = o.rig.root.position.x - origin.x;
    const dz = o.rig.root.position.z - origin.z;
    const len = Math.hypot(dx, dz) || 1;
    if (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft') {
      const od = deps.dynMap.get(oid);
      if (od) {
        od.position.x += (dx / len) * Math.min(4.5, spec.knockback * 0.16);
        od.position.z += (dz / len) * Math.min(4.5, spec.knockback * 0.16);
        od.speed = spec.effectKind === 'electric' ? 0 : -spec.knockback * 0.5;
        o.rig.root.position.set(od.position.x, od.position.y, od.position.z);
      }
      deps.trafficAgentMap.delete(oid);
      const prevDmg = deps.damageMap.get(oid) ?? 0;
      const dmgDelta = Math.max(0.05, spec.damage);
      const nextD = Math.min(1, prevDmg + dmgDelta);
      deps.damageMap.set(oid, nextD);
      if (nextD >= 0.55 || spec.effectKind === 'fire') {
        const prevFire = deps.fireStateMap.get(oid) ?? {
          stage: 'intact' as const, damage: prevDmg, burning: false, fireIntensity: 0,
          extinguishedAt: null, burnStartedAt: null, respawnAt: null,
        };
        const nextFire = applyDamageTick(prevFire, dmgDelta, clockElapsed);
        deps.fireStateMap.set(oid, nextFire);
        deps.damageMap.set(oid, nextFire.damage);
      }
    } else if (o.meta.interaction === 'destructible' || o.meta.assetId === 'crate' || o.meta.assetId === 'barrier') {
      o.rig.root.position.x += (dx / len) * 2.2;
      o.rig.root.position.z += (dz / len) * 2.2;
    } else if (o.meta.interaction === 'character' && o.meta.assetId === 'roblox_avatar') {
      const bag = deps.battleAgentMap.get(oid);
      if (bag && bag.respawnAt === null && spec.damage > 0) {
        const res = applyBattleDamage(bag.hp, false, spec.damage, clockElapsed, o.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC, Boolean(o.meta.isMainVehicle));
        bag.hp = res.nextHp;
        bag.respawnAt = res.respawnAt;
        if (res.justKo) {
          deps.realisticVfx.emitExplosionPlume(o.rig.root.position);
          curP.audioEngine.playExplosion(0.55);
          if (o.meta.isMainVehicle) deps.battleStats.deaths += 1;
          else if (entry.meta.isMainVehicle) { deps.battleStats.heroKos += 1; deps.battleStats.lastEvent = `KO ${o.meta.name}!`; }
        }
      }
    }
  });
  if (!curP.battleSettings?.active) curP.onPlaygroundEvent?.('weapon', `${spec.weaponName.toUpperCase()}!`, spec.color);
}

export function fireManualBeam(
  deps: ManualFireSubDeps,
  targetId: string,
  entry: { rig: ModelRig; meta: SceneObject },
  spawnPos: { x: number; y: number; z: number },
  spawnDir: { x: number; y: number; z: number },
  muzzleVec: THREE.Vector3,
  otherVehCandidates: { id: string; pos: { x: number; y: number; z: number } }[],
  spec: WeaponSpec,
  fireProf: WeaponFireProfile,
  clockElapsed: number,
): void {
  const yaw = Math.atan2(-spawnDir.x, -spawnDir.z);
  const flatCandidates = otherVehCandidates.map((c) => ({ id: c.id, x: c.pos.x, y: c.pos.y, z: c.pos.z, pos: c.pos }));
  const hit = findWeaponTargetInCone(spawnPos, yaw, flatCandidates, 48, 0.85);
  const endPt = hit
    ? new THREE.Vector3(hit.pos.x, hit.pos.y + 1.1, hit.pos.z)
    : new THREE.Vector3(spawnPos.x + spawnDir.x * 42, Math.max(0.4, spawnPos.y + spawnDir.y * 42), spawnPos.z + spawnDir.z * 42);
  deps.weaponFx.showLaser(muzzleVec, endPt, fireProf.flameColor, 0.32);
  deps.weaponFx.spawnWave(endPt, 6.8, 0.38, fireProf.waveColor);
  deps.realisticVfx.emitFlame(muzzleVec, fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
  deps.realisticVfx.emitFireExplosion(endPt, fireProf.impactFlameScale, fireProf.impactSparkCount, fireProf.flameColor);
  for (let bStep = 1; bStep <= 3; bStep++) {
    deps.realisticVfx.emitFlame(muzzleVec.clone().lerp(endPt, bStep / 4), 0.65, 0.35, fireProf.flameColor);
  }
  if (!hit) return;
  const target = deps.rigMap.get(hit.id);
  if (!target) return;
  if (target.meta.interaction === 'character' && target.meta.assetId === 'roblox_avatar') {
    const bag = deps.battleAgentMap.get(hit.id);
    if (bag && bag.respawnAt === null) {
      const res = applyBattleDamage(bag.hp, false, spec.damage, clockElapsed, target.meta.isMainVehicle ? BATTLE_HERO_RESPAWN_SEC : BATTLE_RIVAL_RESPAWN_SEC, Boolean(target.meta.isMainVehicle));
      bag.hp = res.nextHp;
      bag.respawnAt = res.respawnAt;
      if (res.justKo) {
        deps.realisticVfx.emitExplosionPlume(endPt);
        if (target.meta.isMainVehicle) deps.battleStats.deaths += 1;
        else if (entry.meta.isMainVehicle) { deps.battleStats.heroKos += 1; deps.battleStats.lastEvent = `KO ${target.meta.name}!`; }
      }
    }
  } else {
    const od = deps.dynMap.get(hit.id);
    if (od) od.speed *= -0.3;
    const prevDmg = deps.damageMap.get(hit.id) ?? 0;
    const nextD = Math.min(1, prevDmg + spec.damage);
    deps.damageMap.set(hit.id, nextD);
    if (nextD >= 0.55) {
      const prevFire = deps.fireStateMap.get(hit.id) ?? {
        stage: 'intact' as const, damage: prevDmg, burning: false, fireIntensity: 0,
        extinguishedAt: null, burnStartedAt: null, respawnAt: null,
      };
      const nextFire = applyDamageTick(prevFire, spec.damage, clockElapsed);
      deps.fireStateMap.set(hit.id, nextFire);
      deps.damageMap.set(hit.id, nextFire.damage);
    }
  }
  deps.realisticVfx.emitSmoke(endPt, '#3f3f46', 4, 1.1, 0.6);
}
