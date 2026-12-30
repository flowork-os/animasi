import * as THREE from 'three';
import {
  BATTLE_GANK_MAX_HP_SCALE,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_MONSTER_MAX_HP_SCALE,
  BATTLE_RIVAL_RESPAWN_SEC,
  applyBattleDamage,
  computeSniperAimPoint,
  isBattleCombatant,
  isGankMotorAsset,
  isMonsterAsset,
  type BattleAgentState,
} from '../../sim/battle.ts';
import { applyDamageTick, type TrafficAgentState, type VehicleFireState } from '../../sim/traffic.ts';
import type { WeaponSpec } from '../../sim/weapons.ts';
import { getWeaponFireProfile } from '../../sim/weaponVisuals.ts';
import type { SceneObject } from '../../sim/types.ts';
import { updateRigColor, type ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ManualFireSubDeps {
  camera: THREE.PerspectiveCamera;
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  damageMap: Map<string, number>;
  fireStateMap: Map<string, VehicleFireState>;
  battleAgentMap: Map<string, BattleAgentState>;
  trafficAgentMap: Map<string, TrafficAgentState>;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  battleStats: { heroKos: number; monsterKos: number; gankKos: number; carKos: number; deaths: number; lastEvent: string | null };
}

export interface ManualFireSubState {
  cameraShake: number;
  manualWaterJetUntil: number;
  manualWaterJetOrigin: THREE.Vector3;
  manualWaterJetTarget: THREE.Vector3;
}

export function fireManualSniperShot(
  deps: ManualFireSubDeps,
  state: ManualFireSubState,
  curP: SimulatorViewportProps,
  targetId: string,
  entry: { rig: ModelRig; meta: SceneObject },
  origin: { x: number; y: number; z: number },
  yaw: number,
  spec: WeaponSpec,
  battleLockedTargetId: string | null,
  clockElapsed: number,
): void {
  const camDir = new THREE.Vector3();
  deps.camera.getWorldDirection(camDir);
  const camPos = deps.camera.position.clone();
  let hitId: string | null = null;
  let hitEntry: { rig: ModelRig; meta: SceneObject } | undefined;

  if (battleLockedTargetId && battleLockedTargetId !== targetId) {
    const locked = deps.rigMap.get(battleLockedTargetId);
    if (locked && locked.meta.visible) {
      const lBag = isBattleCombatant(locked.meta) ? deps.battleAgentMap.get(battleLockedTargetId) : undefined;
      const lFs = !isBattleCombatant(locked.meta) ? deps.fireStateMap.get(battleLockedTargetId) : undefined;
      if (isBattleCombatant(locked.meta) ? !lBag || lBag.respawnAt === null : lFs?.stage !== 'exploded') {
        hitId = battleLockedTargetId;
        hitEntry = locked;
      }
    }
  }

  if (!hitEntry) {
    let bestScore = Infinity;
    deps.rigMap.forEach((cand, cid) => {
      if (cid === targetId || !cand.meta.visible) return;
      const isComb = isBattleCombatant(cand.meta);
      const isVeh = cand.meta.interaction === 'vehicle' || cand.meta.interaction === 'aircraft';
      if (!isComb && !isVeh) return;
      const cBag = isComb ? deps.battleAgentMap.get(cid) : undefined;
      const cFs = isVeh ? deps.fireStateMap.get(cid) : undefined;
      if (!(isComb ? !cBag || cBag.respawnAt === null : cFs?.stage !== 'exploded')) return;
      const toT = new THREE.Vector3(
        cand.rig.root.position.x - camPos.x,
        cand.rig.root.position.y + (isMonsterAsset(cand.meta) ? 2.5 : 1.35) - camPos.y,
        cand.rig.root.position.z - camPos.z,
      );
      const dist = toT.length();
      if (dist < 1 || dist > 260) return;
      const align = toT.divideScalar(dist).dot(camDir);
      if (align > 0.94 && (1 - align) * 200 + dist * 0.08 < bestScore) {
        bestScore = (1 - align) * 200 + dist * 0.08;
        hitId = cid;
        hitEntry = cand;
      }
    });
  }

  const inScopeCam = curP.battleSettings?.cameraPreset === 'sniper';
  const muzzleVec = new THREE.Vector3(
    origin.x + Math.cos(yaw) * 0.72 - Math.sin(yaw) * spec.muzzleOffsetForward,
    origin.y + spec.muzzleOffsetY,
    origin.z - Math.sin(yaw) * 0.72 - Math.cos(yaw) * spec.muzzleOffsetForward,
  );
  const endPt = hitEntry
    ? (() => {
        const pt = computeSniperAimPoint(hitEntry.rig.root.position, isMonsterAsset(hitEntry.meta));
        return new THREE.Vector3(pt.x, pt.y, pt.z);
      })()
    : camPos.clone().addScaledVector(camDir, 240);

  if (hitEntry) entry.rig.root.rotation.y = Math.atan2(-(endPt.x - origin.x), -(endPt.z - origin.z));
  const beamStart = inScopeCam
    ? camPos.clone().addScaledVector(endPt.clone().sub(camPos).normalize(), Math.min(4.2, endPt.distanceTo(camPos) * 0.2)).add(new THREE.Vector3(0, -0.06, 0))
    : muzzleVec;
  const sniperProf = getWeaponFireProfile('sniper_rail');
  curP.audioEngine.playWeaponFire('sniper_rail', { priority: true, distanceScale: 1 });
  deps.weaponFx.showLaser(beamStart, endPt, sniperProf.flameColor, 0.28, inScopeCam);
  deps.weaponFx.spawnWave(endPt, 6.8, 0.34, sniperProf.waveColor);
  deps.realisticVfx.emitFlame(beamStart, sniperProf.muzzleFlameIntensity * 0.72, sniperProf.muzzleFlameSpread, sniperProf.flameColor);
  deps.realisticVfx.emitSparks(endPt, sniperProf.impactSparkCount, 1.55, sniperProf.emberColor);
  deps.realisticVfx.emitFireExplosion(endPt, sniperProf.impactFlameScale * 0.85, 16, sniperProf.flameColor);
  state.cameraShake = Math.max(state.cameraShake, 0.16);

  if (!hitEntry || !hitId) return;
  const dmgMult = curP.battleSettings?.active ? BATTLE_HERO_DAMAGE_MULT : 1;
  if (isBattleCombatant(hitEntry.meta)) {
    const bag = deps.battleAgentMap.get(hitId);
    if (bag && bag.respawnAt === null) {
      const baseHpScale = isMonsterAsset(hitEntry.meta) ? BATTLE_MONSTER_MAX_HP_SCALE : isGankMotorAsset(hitEntry.meta) ? BATTLE_GANK_MAX_HP_SCALE : 1;
      const res = applyBattleDamage(bag.hp, false, spec.damage * dmgMult, clockElapsed, BATTLE_RIVAL_RESPAWN_SEC, false, baseHpScale === 1 ? undefined : baseHpScale);
      bag.hp = res.nextHp;
      bag.respawnAt = res.respawnAt;
      if (res.justKo) {
        deps.realisticVfx.emitExplosionPlume(endPt);
        curP.audioEngine.playExplosion(0.62, { priority: true, distanceScale: 1 });
        curP.onHeroHitMarker?.('kill');
        if (isMonsterAsset(hitEntry.meta)) deps.battleStats.monsterKos += 1;
        else if (isGankMotorAsset(hitEntry.meta)) deps.battleStats.gankKos += 1;
        else deps.battleStats.heroKos += 1;
      } else {
        curP.onHeroHitMarker?.('hit');
      }
    }
  } else if (hitEntry.meta.interaction === 'vehicle' || hitEntry.meta.interaction === 'aircraft') {
    const prevDmg = deps.damageMap.get(hitId) ?? 0;
    const prevStage = deps.fireStateMap.get(hitId)?.stage;
    const prevState = deps.fireStateMap.get(hitId) ?? {
      damage: prevDmg,
      stage: 'intact' as const,
      burning: false,
      fireIntensity: 0,
      extinguishedAt: null,
      burnStartedAt: null,
      respawnAt: null,
    };
    const next = applyDamageTick(prevState, Math.max(0.25, spec.damage * dmgMult), clockElapsed);
    const justExploded = prevStage !== 'exploded' && next.stage === 'exploded';
    deps.fireStateMap.set(hitId, next);
    deps.damageMap.set(hitId, next.damage);
    if (justExploded) {
      deps.realisticVfx.emitExplosionPlume(endPt);
      updateRigColor(hitEntry.rig, '#2b2d30');
      curP.audioEngine.playExplosion(0.85, { priority: true, distanceScale: 1 });
    }
    if (justExploded) deps.battleStats.carKos += 1;
  }
  deps.realisticVfx.emitSmoke(endPt, '#3f3f46', 4, 1.1, 0.55);
}
