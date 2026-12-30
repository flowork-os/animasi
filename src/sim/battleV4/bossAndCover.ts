import type { Vec3 } from '../types.ts';

export type BossTelegraphKind = 'ground_slam' | 'sweep_lane';

export interface BossTelegraphAttack {
  id: string;
  kind: BossTelegraphKind;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  radius: number;
  length: number;
  width: number;
  startAt: number;
  windupSec: number;
  damage: number;
  detonated: boolean;
}

export function createBossTelegraphAttack(
  bossPos: Vec3,
  targetPos: Vec3,
  nowSec: number,
  seed = 1,
  kindOverride?: BossTelegraphKind,
): BossTelegraphAttack {
  const pickLane = kindOverride ? kindOverride === 'sweep_lane' : Math.sin(seed * 12.9898) >= 0;
  const dx = targetPos.x - bossPos.x;
  const dz = targetPos.z - bossPos.z;
  const len = Math.hypot(dx, dz) || 1;
  const dirX = dx / len;
  const dirZ = dz / len;

  if (pickLane) {
    return {
      id: `tele_${Math.round(nowSec * 100)}_${Math.abs(Math.round(seed * 10))}`,
      kind: 'sweep_lane',
      x: bossPos.x,
      z: bossPos.z,
      dirX,
      dirZ,
      radius: 0,
      length: 34,
      width: 6.2,
      startAt: nowSec,
      windupSec: 1.55,
      damage: 0.42,
      detonated: false,
    };
  }
  return {
    id: `tele_${Math.round(nowSec * 100)}_${Math.abs(Math.round(seed * 10))}`,
    kind: 'ground_slam',
    x: targetPos.x,
    z: targetPos.z,
    dirX,
    dirZ,
    radius: 11.5,
    length: 0,
    width: 0,
    startAt: nowSec,
    windupSec: 1.65,
    damage: 0.48,
    detonated: false,
  };
}

export function stepBossTelegraph(
  attack: BossTelegraphAttack,
  nowSec: number,
): { progress: number; phase: 'warning' | 'detonate' | 'done' } {
  const elapsed = Math.max(0, nowSec - attack.startAt);
  const progress = Math.max(0, Math.min(1, elapsed / Math.max(0.2, attack.windupSec)));
  if (attack.detonated) return { progress: 1, phase: 'done' };
  if (progress >= 1) return { progress: 1, phase: 'detonate' };
  return { progress, phase: 'warning' };
}

export function isPointInTelegraph(pt: Vec3, attack: BossTelegraphAttack): boolean {
  if (attack.kind === 'ground_slam') {
    return Math.hypot(pt.x - attack.x, pt.z - attack.z) <= attack.radius;
  }
  const rx = pt.x - attack.x;
  const rz = pt.z - attack.z;
  const along = rx * attack.dirX + rz * attack.dirZ;
  if (along < 0 || along > attack.length) return false;
  const perp = Math.abs(-rx * attack.dirZ + rz * attack.dirX);
  return perp <= attack.width * 0.5;
}

export type CoverDamageStage = 'intact' | 'cracked' | 'critical' | 'destroyed';

export interface DestructibleCoverState {
  hp: number;
  maxHp: number;
  stage: CoverDamageStage;
}

export function createCoverState(maxHp = 100): DestructibleCoverState {
  const safeMax = Math.max(10, maxHp);
  return { hp: safeMax, maxHp: safeMax, stage: 'intact' };
}

export function getCoverStage(hp: number, maxHp: number): CoverDamageStage {
  if (hp <= 0) return 'destroyed';
  const ratio = hp / Math.max(1, maxHp);
  if (ratio <= 0.35) return 'critical';
  if (ratio <= 0.72) return 'cracked';
  return 'intact';
}

export function getCoverColorForStage(stage: CoverDamageStage): string {
  switch (stage) {
    case 'critical': return '#ef4444';
    case 'cracked': return '#f59e0b';
    case 'destroyed': return '#1e293b';
    default: return '#94a3b8';
  }
}

export function applyCoverDamage(
  state: DestructibleCoverState,
  damage: number,
): { next: DestructibleCoverState; justDestroyed: boolean; stageChanged: boolean } {
  if (state.stage === 'destroyed') {
    return { next: state, justDestroyed: false, stageChanged: false };
  }
  const nextHp = Math.max(0, state.hp - Math.max(0, damage));
  const nextStage = getCoverStage(nextHp, state.maxHp);
  return {
    next: { hp: nextHp, maxHp: state.maxHp, stage: nextStage },
    justDestroyed: nextStage === 'destroyed',
    stageChanged: nextStage !== state.stage,
  };
}
