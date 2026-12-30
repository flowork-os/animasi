import {
  computeNinjaJumpSlashFrame,
  type NinjaComboStep,
} from '../../sim/battle.ts';
import {
  getNaturalGaitStyle,
  isNaturalCharacterId,
  stepNaturalCharacterPose,
} from '../../sim/naturalMotion.ts';
import type { ModelRig } from '../models.ts';
import type { NaturalAnimEntry } from './ambientObjectsStep.ts';
import type { SceneRigEntry } from './objectSync.ts';

export interface NinjaLeapState {
  startedAt: number;
  duration: number;
  lastLeapAt: number;
  peak: number;
  dirX: number;
  dirZ: number;
  comboStep: NinjaComboStep;
  impactDone: boolean;
  landingDone: boolean;
  targetId: string | null;
  dashSpeed: number;
}

export interface NinjaSlashState {
  startedAt: number;
  duration: number;
  flip: boolean;
}

export interface RobloxWalkPoseDeps {
  rigMap: Map<string, SceneRigEntry>;
  robloxWalkPhaseMap: Map<string, number>;
  robloxRecoilUntilMap: Map<string, number>;
  robloxPunchUntilMap: Map<string, number>;
  ninjaSlashMap: Map<string, NinjaSlashState>;
  ninjaLeapMap: Map<string, NinjaLeapState>;
  getNaturalAnimEntry: (rig: ModelRig, seedKey: string) => NaturalAnimEntry | null;
}

export function stepRobloxWalkPose(
  deps: RobloxWalkPoseDeps,
  rig: ModelRig,
  id: string,
  speedAbs: number,
  celebrating: boolean,
  isNinjaPose: boolean,
  naturalFrameTick: number,
  dt: number,
  clockElapsed: number,
): void {
  // Multi-joint articulated natural animation override for Penjaga Lampion, Penjelajah Aurora & Kitsune Cahaya
  const nat = deps.getNaturalAnimEntry(rig, id);
  if (nat) {
    const metaAssetId = deps.rigMap.get(id)?.meta.assetId;
    const style = getNaturalGaitStyle(isNaturalCharacterId(metaAssetId) ? metaAssetId : undefined);
    const pose = stepNaturalCharacterPose(nat.state, style, speedAbs, dt, rig.root.rotation.y, celebrating);
    nat.lastTick = naturalFrameTick;
    const b = nat.bones;
    if (b.pelvis) {
      b.pelvis.position.y = b.pelvisBaseY + pose.pelvisY;
      b.pelvis.position.x = pose.pelvisX;
      b.pelvis.rotation.set(pose.pelvisPitch, pose.pelvisYaw, pose.pelvisRoll);
    }
    if (b.spine) {
      b.spine.rotation.set(pose.spinePitch, pose.spineYaw, pose.spineRoll);
      b.spine.scale.y = pose.spineScaleY;
    }
    if (b.head) b.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
    if (b.thighL) b.thighL.rotation.x = pose.thighLX;
    if (b.thighR) b.thighR.rotation.x = pose.thighRX;
    if (b.shinL) b.shinL.rotation.x = pose.shinLX;
    if (b.shinR) b.shinR.rotation.x = pose.shinRX;
    if (b.footL) b.footL.rotation.x = pose.footLX;
    if (b.footR) b.footR.rotation.x = pose.footRX;
    if (b.upperArmL) {
      b.upperArmL.rotation.x = pose.upperArmLX;
      b.upperArmL.rotation.z = pose.upperArmLZ;
    }
    const recoilUntil = deps.robloxRecoilUntilMap.get(id) ?? -99;
    const recoilBoost = clockElapsed < recoilUntil ? 0.35 : 0;
    if (b.upperArmR) {
      b.upperArmR.rotation.x = pose.upperArmRX + recoilBoost;
      b.upperArmR.rotation.z = pose.upperArmRZ;
    }
    if (b.forearmL) b.forearmL.rotation.x = pose.forearmLX;
    if (b.forearmR) b.forearmR.rotation.x = pose.forearmRX;
    if (b.propSwing) {
      b.propSwing.rotation.x = -(pose.upperArmRX + recoilBoost + pose.forearmRX) + pose.propSwingX;
      b.propSwing.rotation.z = pose.propSwingZ;
    }
    if (b.tail1) { b.tail1.rotation.x = pose.tail1X; b.tail1.rotation.z = pose.tail1Z; }
    if (b.tail2) { b.tail2.rotation.x = pose.tail2X; b.tail2.rotation.z = pose.tail2Z; }
    if (b.foxTail1) { b.foxTail1.rotation.x = pose.foxTail1X; b.foxTail1.rotation.y = pose.foxTail1Y; }
    if (b.foxTail2) { b.foxTail2.rotation.x = pose.foxTail2X; b.foxTail2.rotation.y = pose.foxTail2Y; }
    if (b.earL) { b.earL.rotation.x = pose.earLX; b.earL.rotation.z = pose.earLZ; }
    if (b.earR) { b.earR.rotation.x = pose.earRX; b.earR.rotation.z = pose.earRZ; }
    return;
  }

  const moving = speedAbs > 0.25;
  const freq = Math.max(6.0, Math.min(12.5, speedAbs * 0.72));
  const prevPhase = deps.robloxWalkPhaseMap.get(id) ?? 0;
  const phase = prevPhase + (moving ? dt * freq : 0);
  deps.robloxWalkPhaseMap.set(id, phase > Math.PI * 200 ? phase % (Math.PI * 2) : phase);
  const swingAmp = moving ? Math.min(0.78, speedAbs * 0.065) : 0;
  const targetSwing = moving ? Math.sin(phase) * swingAmp : 0;
  const blend = 1 - Math.exp(-16 * dt);
  const [legL, legR, armL, armR] = rig.limbs;
  if (celebrating) {
    if (legL) legL.rotation.x += (Math.sin(phase * 1.1) * 0.28 - legL.rotation.x) * blend;
    if (legR) legR.rotation.x += (-Math.sin(phase * 1.1) * 0.28 - legR.rotation.x) * blend;
    if (armL) armL.rotation.x += (2.6 + Math.sin(phase * 1.2) * 0.35 - armL.rotation.x) * blend;
    if (armR) armR.rotation.x += (1.46 - armR.rotation.x) * blend;
    const celY = Math.abs(Math.sin(phase)) * 0.42;
    rig.bodyGroup.position.y += (celY - rig.bodyGroup.position.y) * blend;
    rig.bodyGroup.rotation.set(0, 0, Math.sin(phase * 0.6) * 0.06);
    return;
  }
  if (legL) legL.rotation.x += (targetSwing - legL.rotation.x) * blend;
  if (legR) legR.rotation.x += (-targetSwing - legR.rotation.x) * blend;
  if (armL) armL.rotation.x += (-targetSwing - armL.rotation.x) * blend;
  const slashState = deps.ninjaSlashMap.get(id);
  const slashActive = slashState && clockElapsed - slashState.startedAt < slashState.duration;
  const leapState = deps.ninjaLeapMap.get(id);
  const leapActive = isNinjaPose && Boolean(leapState && clockElapsed - leapState.startedAt < leapState.duration);
  const leapProgress =
    leapActive && leapState
      ? Math.max(0, Math.min(1, (clockElapsed - leapState.startedAt) / leapState.duration))
      : 0;
  const leapFrame =
    leapActive && leapState
      ? computeNinjaJumpSlashFrame(leapProgress, leapState.peak, leapState.comboStep)
      : null;

  // Dynamic crimson headband scarf flutter for Ninja & cape flutter for Superhero Petir
  if (isNinjaPose) {
    const tailL = rig.bodyGroup.getObjectByName('ninja_tail_l');
    const tailR = rig.bodyGroup.getObjectByName('ninja_tail_r');
    const flutterAmp = leapActive ? 0.34 : moving ? 0.2 : 0.05;
    const flutterFreq = leapActive ? 24 : moving ? 14 : 3.2;
    const baseTailX = leapActive ? 1.15 : moving ? 0.92 : 0.62;
    if (tailL) tailL.rotation.x = baseTailX + Math.sin(clockElapsed * flutterFreq) * flutterAmp;
    if (tailR) tailR.rotation.x = baseTailX + 0.14 + Math.cos(clockElapsed * flutterFreq + 0.8) * flutterAmp;
  }
  const cape = rig.bodyGroup.getObjectByName('hero_cape');
  if (cape) {
    cape.rotation.x = (moving ? 0.52 : 0.22) + Math.sin(clockElapsed * (moving ? 12 : 3.2)) * (moving ? 0.14 : 0.04);
  }

  // Full cinematic Ninja jump-slash aerial choreography
  if (isNinjaPose && leapActive && leapFrame && leapState) {
    const isFinisher = leapState.comboStep === 2;
    if (leapFrame.phase === 'coil') {
      if (legL) legL.rotation.x += (-0.65 - legL.rotation.x) * 0.45;
      if (legR) legR.rotation.x += (0.48 - legR.rotation.x) * 0.45;
      if (armL) armL.rotation.x += (0.85 - armL.rotation.x) * 0.45;
      if (armR) {
        armR.rotation.x += (-1.95 - armR.rotation.x) * 0.5;
        armR.rotation.z += (0.35 - armR.rotation.z) * 0.5;
      }
      rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.55;
      rig.bodyGroup.rotation.x += (0.28 - rig.bodyGroup.rotation.x) * 0.45;
      rig.bodyGroup.rotation.y += (-0.35 - rig.bodyGroup.rotation.y) * 0.4;
      rig.bodyGroup.rotation.z += (0 - rig.bodyGroup.rotation.z) * 0.45;
    } else if (leapFrame.phase === 'ascend' || leapFrame.phase === 'apex') {
      const kneeTuck = leapFrame.phase === 'apex' ? -1.18 : -0.96;
      if (legL) legL.rotation.x += (kneeTuck - legL.rotation.x) * 0.42;
      if (legR) legR.rotation.x += (0.72 - legR.rotation.x) * 0.42;
      if (armL) armL.rotation.x += (-1.05 - armL.rotation.x) * 0.38;
      if (armR) {
        armR.rotation.x += ((isFinisher ? -2.55 : -2.28) - armR.rotation.x) * 0.48;
        armR.rotation.z += ((leapState.comboStep === 1 ? -0.58 : 0.42) - armR.rotation.z) * 0.4;
      }
      rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.45;
      rig.bodyGroup.rotation.x += ((leapFrame.phase === 'ascend' ? -0.22 : 0.14) - rig.bodyGroup.rotation.x) * 0.38;
      rig.bodyGroup.rotation.y = leapState.comboStep === 1 ? leapFrame.spinYaw : 0.25;
      rig.bodyGroup.rotation.z += ((leapState.comboStep === 1 ? 0.18 : 0) - rig.bodyGroup.rotation.z) * 0.38;
    } else if (leapFrame.phase === 'plunge') {
      const pU = Math.min(1, (leapProgress - 0.58) / 0.26);
      const sweepArm = isFinisher ? -2.4 + pU * 4.3 : -2.1 + pU * 3.95;
      if (legL) legL.rotation.x += (0.62 - legL.rotation.x) * 0.5;
      if (legR) legR.rotation.x += (-0.75 - legR.rotation.x) * 0.5;
      if (armL) armL.rotation.x += (-1.35 - armL.rotation.x) * 0.45;
      if (armR) {
        armR.rotation.x += (sweepArm - armR.rotation.x) * 0.72;
        armR.rotation.z = (leapState.comboStep === 1 ? -0.82 : 0.82) * Math.sin(pU * Math.PI);
      }
      rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.5;
      rig.bodyGroup.rotation.x += (0.42 - rig.bodyGroup.rotation.x) * 0.55;
      rig.bodyGroup.rotation.y = leapState.comboStep === 1 ? leapFrame.spinYaw : -0.78 * Math.sin(pU * Math.PI);
      rig.bodyGroup.rotation.z += (0 - rig.bodyGroup.rotation.z) * 0.5;
    } else {
      if (legL) legL.rotation.x += (-0.62 - legL.rotation.x) * 0.42;
      if (legR) legR.rotation.x += (0.58 - legR.rotation.x) * 0.42;
      if (armL) armL.rotation.x += (0.95 - armL.rotation.x) * 0.4;
      if (armR) {
        armR.rotation.x += (1.18 - armR.rotation.x) * 0.45;
        armR.rotation.z *= 0.78;
      }
      rig.bodyGroup.position.y += (leapFrame.bodyDipY - rig.bodyGroup.position.y) * 0.55;
      rig.bodyGroup.rotation.x += (0.22 - rig.bodyGroup.rotation.x) * 0.45;
      rig.bodyGroup.rotation.y *= 0.75;
      rig.bodyGroup.rotation.z *= 0.75;
    }
    return;
  }

  if (armR) {
    const punchUntil = deps.robloxPunchUntilMap.get(id) ?? -99;
    const recoilUntil = deps.robloxRecoilUntilMap.get(id) ?? -99;
    let targetArmR = isNinjaPose
      ? moving ? -0.35 + Math.sin(phase) * 0.14 : 0.52
      : 1.46 + (moving ? Math.sin(phase) * 0.05 : 0);
    if (slashActive && slashState) {
      const sT = Math.min(1, (clockElapsed - slashState.startedAt) / slashState.duration);
      const sweep = Math.sin(sT * Math.PI);
      targetArmR = slashState.flip ? -1.8 + sT * 3.8 : 2.1 - sT * 3.8;
      armR.rotation.z = (slashState.flip ? -0.9 : 0.9) * sweep;
    } else {
      armR.rotation.z *= 0.8;
      if (clockElapsed < punchUntil) {
        const pT = 1 - (punchUntil - clockElapsed) / 0.32;
        targetArmR = 1.46 + Math.sin(Math.min(1, pT) * Math.PI) * 0.46;
      } else if (clockElapsed < recoilUntil) {
        targetArmR = 1.84;
      }
    }
    armR.rotation.x += (targetArmR - armR.rotation.x) * (slashActive ? 0.65 : blend);
  }
  if (isNinjaPose && armL && moving && !slashActive) {
    armL.rotation.x += (-0.42 + Math.cos(phase) * 0.25 - armL.rotation.x) * blend;
  }
  const targetBob = moving ? Math.abs(Math.sin(phase)) * (isNinjaPose ? 0.11 : 0.14) : 0;
  rig.bodyGroup.position.y += (targetBob - rig.bodyGroup.position.y) * blend;
  const targetLeanX = moving ? (isNinjaPose ? 0.02 : 0.055) : 0;
  const targetLeanZ = moving ? (isNinjaPose ? 0 : Math.cos(phase) * 0.03) : 0;
  rig.bodyGroup.rotation.x += (targetLeanX - rig.bodyGroup.rotation.x) * blend;
  if (slashActive && slashState) {
    const sT = Math.min(1, (clockElapsed - slashState.startedAt) / slashState.duration);
    rig.bodyGroup.rotation.y = (slashState.flip ? -1 : 1) * Math.sin(sT * Math.PI) * 0.72;
  } else {
    rig.bodyGroup.rotation.y *= 0.78;
  }
  rig.bodyGroup.rotation.z += (targetLeanZ - rig.bodyGroup.rotation.z) * blend;
}
