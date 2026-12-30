import * as THREE from 'three';
import {
  NINJA_CLOSE_JUMP_HEIGHT,
  NINJA_FINISHER_HEIGHT,
  isHeroCharacter,
  nextNinjaComboStep,
} from '../../sim/battle.ts';
import {
  SNIPER_WEAPON,
  canFireWeapon,
  computeWeaponSpawn,
  findWeaponTargetInCone,
  getWeaponForObject,
} from '../../sim/weapons.ts';
import { getWeaponFireProfile } from '../../sim/weaponVisuals.ts';
import type { NinjaLeapState, NinjaSlashState } from './robloxWalkPoseStep.ts';
import type { SimulatorViewportProps } from './types.ts';
import { fireManualSniperShot, type ManualFireSubDeps, type ManualFireSubState } from './manualFireSniper.ts';
import { fireManualBeam, fireManualRadialWave, fireManualWaterJet } from './manualFireWaterAndBeam.ts';

export interface ManualFireCoreDeps extends ManualFireSubDeps {
  weaponCooldownMap: Map<string, number>;
  robloxRecoilUntilMap: Map<string, number>;
  monsterSlamUntilMap: Map<string, number>;
  ninjaLeapMap: Map<string, NinjaLeapState>;
  ninjaSlashMap: Map<string, NinjaSlashState>;
  brokenSet: Set<string>;
}

export interface ManualFireCoreState extends ManualFireSubState {
  battleHeroLastShotAt: number;
}

export function fireActiveWeaponImpl(
  deps: ManualFireCoreDeps,
  state: ManualFireCoreState,
  curP: SimulatorViewportProps,
  activeControlId: string | null,
  battleLockedTargetId: string | null,
  clockElapsed: number,
): void {
  if (curP.mode !== 'play') return;
  const targetId = activeControlId ?? curP.selectedId;
  if (!targetId) return;
  const entry = deps.rigMap.get(targetId);
  if (!entry) return;
  const battleSniperOn = Boolean(
    curP.battleSettings?.active && (curP.battleSettings.sniperMode || curP.battleSettings.cameraPreset === 'sniper'),
  );
  const baseSpec = getWeaponForObject(entry.meta);
  const spec = battleSniperOn
    ? {
        ...SNIPER_WEAPON,
        assetId: entry.meta.assetId,
        vehicleName: entry.meta.name,
        muzzleOffsetY: baseSpec.muzzleOffsetY,
        muzzleOffsetForward: baseSpec.muzzleOffsetForward,
      }
    : baseSpec;
  if (!canFireWeapon(deps.weaponCooldownMap.get(targetId) ?? -99, clockElapsed, spec)) return;
  deps.weaponCooldownMap.set(targetId, clockElapsed);
  if (curP.battleSettings?.active && targetId === (activeControlId ?? curP.selectedId)) {
    state.battleHeroLastShotAt = clockElapsed;
  }

  const origin = { x: entry.rig.root.position.x, y: entry.rig.root.position.y, z: entry.rig.root.position.z };
  const yaw = entry.rig.root.rotation.y;
  const pitch = deps.dynMap.get(targetId)?.pitch ?? 0;

  if (battleSniperOn) {
    fireManualSniperShot(deps, state, curP, targetId, entry, origin, yaw, spec, battleLockedTargetId, clockElapsed);
    return;
  }

  const fireProf = getWeaponFireProfile(spec.weaponId);
  curP.audioEngine.playWeaponFire(spec.weaponId, { priority: true, distanceScale: 1 });
  if (isHeroCharacter(entry.meta)) {
    deps.robloxRecoilUntilMap.set(targetId, clockElapsed + 0.28);
    const fX = -Math.sin(yaw), fZ = -Math.cos(yaw), rX = Math.cos(yaw), rZ = -Math.sin(yaw);
    const frontPos = new THREE.Vector3(origin.x + rX * 0.78 + fX * 2.1, origin.y + 2.12, origin.z + rZ * 0.78 + fZ * 2.1);
    deps.realisticVfx.emitFlame(frontPos, fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
    deps.realisticVfx.emitSparks(frontPos, fireProf.muzzleSparkCount, 1.05, fireProf.emberColor);
    if (spec.weaponId === 'bazoka_blok' || spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket' || spec.weaponId === 'raptor_baja_rocket') {
      const backPos = new THREE.Vector3(origin.x + rX * 0.78 - fX * 1.45, origin.y + 2.08, origin.z + rZ * 0.78 - fZ * 1.45);
      deps.realisticVfx.emitSmoke(frontPos, '#e2e8f0', 4, 1.1, 0.52);
      deps.realisticVfx.emitFlame(backPos, 1.15, 0.62, fireProf.flameColor);
      deps.realisticVfx.emitSmoke(backPos, '#94a3b8', 6, 1.35, 0.62);
      if (entry.meta.isMainVehicle) state.cameraShake = Math.max(state.cameraShake, 0.34);
    }
  }

  const otherVehCandidates: { id: string; pos: { x: number; y: number; z: number } }[] = [];
  deps.rigMap.forEach((o, oid) => {
    if (oid !== targetId && (o.meta.interaction === 'vehicle' || o.meta.interaction === 'aircraft' || o.meta.interaction === 'character')) {
      otherVehCandidates.push({ id: oid, pos: o.rig.root.position });
    }
  });

  const spawnC = computeWeaponSpawn(origin, yaw, pitch, spec, 0);
  const muzzleVec = new THREE.Vector3(spawnC.pos.x, spawnC.pos.y, spawnC.pos.z);

  if (spec.mode === 'water_stream') {
    fireManualWaterJet(deps, state, curP, targetId, muzzleVec, spawnC.dir, fireProf, clockElapsed);
    return;
  }
  if (spec.mode === 'radial_wave') {
    fireManualRadialWave(deps, state, curP, targetId, entry, origin, spec, fireProf, clockElapsed);
    return;
  }
  if (spec.mode === 'beam') {
    fireManualBeam(deps, targetId, entry, spawnC.pos, spawnC.dir, muzzleVec, otherVehCandidates, spec, fireProf, clockElapsed);
    return;
  }

  if (spec.mode === 'melee_slash') {
    const comboStep = nextNinjaComboStep(deps.ninjaLeapMap.get(targetId)?.comboStep ?? -1);
    const flip = comboStep === 1;
    let fX = -Math.sin(yaw), fZ = -Math.cos(yaw), slashYaw = yaw, lockDist = 11.5, bestScore = Infinity;
    let lockTargetId: string | null = null;
    deps.rigMap.forEach((cand, cid) => {
      if (cid === targetId || !cand.rig.root.visible || deps.brokenSet.has(cid)) return;
      if (!['character', 'vehicle', 'aircraft', 'destructible'].includes(cand.meta.interaction)) return;
      const dx = cand.rig.root.position.x - entry.rig.root.position.x;
      const dz = cand.rig.root.position.z - entry.rig.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.2 || d > 24) return;
      const dot = (dx / d) * fX + (dz / d) * fZ;
      if (dot < 0.15) return;
      const score = d * (1.25 - dot * 0.45);
      if (score < bestScore) {
        bestScore = score; lockTargetId = cid; lockDist = d; fX = dx / d; fZ = dz / d;
        slashYaw = Math.atan2(-fX, -fZ);
        entry.rig.root.rotation.y = slashYaw;
        const odSelf = deps.dynMap.get(targetId);
        if (odSelf) odSelf.rotationY = slashYaw;
      }
    });
    const duration = comboStep === 2 ? 0.68 : comboStep === 1 ? 0.6 : 0.56;
    const peak = comboStep === 2 ? NINJA_FINISHER_HEIGHT : Math.min(5.2, Math.max(NINJA_CLOSE_JUMP_HEIGHT, lockDist * 0.28));
    const dashSpeed = lockTargetId ? Math.max(15, Math.min(34, (lockDist - 1.2) / 0.42)) : 16.5;
    deps.ninjaSlashMap.set(targetId, { startedAt: clockElapsed, duration: 0.34, flip });
    deps.ninjaLeapMap.set(targetId, {
      startedAt: clockElapsed, duration, lastLeapAt: clockElapsed, peak, dirX: fX, dirZ: fZ,
      comboStep, impactDone: false, landingDone: false, targetId: lockTargetId, dashSpeed,
    });
    const lp = entry.rig.root.position.clone();
    deps.weaponFx.spawnSlashArc(lp, slashYaw, 3.8, fireProf.flameColor, 0.28, flip, comboStep === 2 ? 0.5 : 0.2);
    deps.realisticVfx.emitFlame(new THREE.Vector3(lp.x + fX * 1.3, lp.y + 1.3, lp.z + fZ * 1.3), fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
    deps.realisticVfx.emitMist(lp, '#fb923c', 5, 1.05);
    deps.realisticVfx.emitSparks(new THREE.Vector3(lp.x + fX * 1.4, lp.y + 1.35, lp.z + fZ * 1.4), fireProf.muzzleSparkCount, 1.05, fireProf.emberColor);
    return;
  }

  const homingTarget = spec.mode === 'homing' ? findWeaponTargetInCone(spawnC.pos, spawnC.dir, otherVehCandidates, 72, 0.35) : null;
  for (const side of spec.mode === 'dual_projectile' ? [-0.95, 0.95] : [0]) {
    const sp = computeWeaponSpawn(origin, yaw, pitch, spec, side);
    const mPos = new THREE.Vector3(sp.pos.x, sp.pos.y, sp.pos.z);
    deps.weaponFx.spawnProjectile(mPos, new THREE.Vector3(sp.vel.x, sp.vel.y, sp.vel.z), spec, targetId, homingTarget?.id ?? null);
    deps.realisticVfx.emitFlame(mPos, fireProf.muzzleFlameIntensity, fireProf.muzzleFlameSpread, fireProf.flameColor);
    deps.realisticVfx.emitSparks(mPos, fireProf.muzzleSparkCount, 0.95, fireProf.emberColor);
    deps.realisticVfx.emitSmoke(mPos, fireProf.smokeColor, fireProf.isFireball ? 2 : 1, 0.65, 0.42);
  }
  if (spec.weaponId === 'lava_breath') {
    deps.monsterSlamUntilMap.set(targetId, clockElapsed + 0.62);
    deps.weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 10.5, 0.48, '#ff4500');
    if (entry.meta.isMainVehicle) state.cameraShake = Math.max(state.cameraShake, 0.32);
  } else if (spec.weaponId === 'citizen_blaster') {
    deps.weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 6.8, 0.36, '#ff7700');
    if (entry.meta.isMainVehicle) state.cameraShake = Math.max(state.cameraShake, 0.18);
  } else if (fireProf.isFireball) {
    deps.weaponFx.spawnWave(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 4.6, 0.32, fireProf.waveColor);
    if (entry.meta.isMainVehicle) state.cameraShake = Math.max(state.cameraShake, 0.16);
  } else if (entry.meta.isMainVehicle) {
    state.cameraShake = Math.max(state.cameraShake, spec.damage > 0.35 ? 0.16 : 0.06);
  }
}
