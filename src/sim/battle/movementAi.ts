import type { Vec3 } from '../types.ts';
import type { BattleMoveMode, BattleMoveResult } from './types.ts';

function wrapAngleRad(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

/**
 * Dynamic full-map run-and-gun combat steering (`chase`, `roam_fire`, `retreat_fire`).
 * Forward convention matches FLOW-ANIMATION: (-sin(yaw), 0, -cos(yaw)).
 */
export function computeBattleMovement(
  selfPos: Vec3,
  selfYaw: number,
  targetPos: Vec3 | null,
  patrolPos: { x: number; z: number },
  strafeDir: 1 | -1,
  cruiseSpeed: number,
  dt: number,
  arenaLimit: number,
  shootRange = 46,
  moveMode: BattleMoveMode = 'chase',
): BattleMoveResult {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const lim = Math.max(20, arenaLimit);

  if (!targetPos) {
    const dx = patrolPos.x - selfPos.x;
    const dz = patrolPos.z - selfPos.z;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = dist > 0.5 ? Math.atan2(-dx, -dz) : selfYaw;
    const dYaw = wrapAngleRad(desiredYaw - selfYaw);
    const nextYaw = selfYaw + Math.max(-4.5 * safeDt, Math.min(4.5 * safeDt, dYaw));
    const speed = dist > 1.5 ? cruiseSpeed * 1.05 : 0;
    const nx = Math.max(-lim, Math.min(lim, selfPos.x - Math.sin(nextYaw) * speed * safeDt));
    const nz = Math.max(-lim, Math.min(lim, selfPos.z - Math.cos(nextYaw) * speed * safeDt));
    return {
      x: nx,
      z: nz,
      rotationY: nextYaw,
      aimYaw: desiredYaw,
      speed,
      distToTarget: Infinity,
      shouldShoot: false,
    };
  }

  const dx = targetPos.x - selfPos.x;
  const dz = targetPos.z - selfPos.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const toX = dx / dist;
  const toZ = dz / dist;
  const rightX = -toZ * strafeDir;
  const rightZ = toX * strafeDir;

  const px = patrolPos.x - selfPos.x;
  const pz = patrolPos.z - selfPos.z;
  const pDist = Math.hypot(px, pz) || 1;
  const toPatrolX = px / pDist;
  const toPatrolZ = pz / pDist;

  const smoothstep01 = (edge0: number, edge1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  let moveX = 0;
  let moveZ = 0;
  let desiredSpeed = cruiseSpeed;

  if (moveMode === 'roam_fire') {
    moveX = toPatrolX * 0.88 + rightX * 0.25;
    moveZ = toPatrolZ * 0.88 + rightZ * 0.25;
    desiredSpeed = cruiseSpeed * 1.28;
  } else if (moveMode === 'retreat_fire') {
    moveX = -toX * 0.72 + toPatrolX * 0.35 + rightX * 0.35;
    moveZ = -toZ * 0.72 + toPatrolZ * 0.35 + rightZ * 0.35;
    desiredSpeed = cruiseSpeed * 1.32;
  } else {
    const closeW = 1 - smoothstep01(11, 17, dist);
    const farW = smoothstep01(24, 33, dist);
    const midW = Math.max(0, 1 - closeW - farW);

    moveX = (toX + rightX * 0.28) * farW + (rightX * 0.88 + toPatrolX * 0.32) * midW + (-toX * 0.85 + rightX * 0.55) * closeW;
    moveZ = (toZ + rightZ * 0.28) * farW + (rightZ * 0.88 + toPatrolZ * 0.32) * midW + (-toZ * 0.85 + rightZ * 0.55) * closeW;
    desiredSpeed = cruiseSpeed * (1.24 * farW + 1.06 * midW + 1.18 * closeW);
  }

  const moveLen = Math.hypot(moveX, moveZ) || 1;
  const nx = Math.max(-lim, Math.min(lim, selfPos.x + (moveX / moveLen) * desiredSpeed * safeDt));
  const nz = Math.max(-lim, Math.min(lim, selfPos.z + (moveZ / moveLen) * desiredSpeed * safeDt));

  const aimYaw = Math.atan2(-toX, -toZ);
  const dYaw = wrapAngleRad(aimYaw - selfYaw);
  const yawStep = dYaw * (1 - Math.exp(-8.5 * safeDt));
  const maxStep = 6.8 * safeDt;
  const nextYaw = selfYaw + Math.max(-maxStep, Math.min(maxStep, yawStep));
  const facingAligned = Math.abs(wrapAngleRad(aimYaw - nextYaw)) < 1.05;

  return {
    x: nx,
    z: nz,
    rotationY: nextYaw,
    aimYaw,
    speed: desiredSpeed,
    distToTarget: dist,
    shouldShoot: dist <= shootRange && dist >= 2.2 && facingAligned,
  };
}

/** Compute slight upward pitch compensation for gravity-affected projectiles */
export function computeAimPitch(
  fromPos: Vec3,
  toPos: Vec3,
  gravity: number,
  speed: number,
): number {
  const dx = toPos.x - fromPos.x;
  const dz = toPos.z - fromPos.z;
  const horizDist = Math.hypot(dx, dz) || 1;
  const dy = toPos.y - fromPos.y;
  const flightT = speed > 1 ? Math.min(1.6, horizDist / speed) : 0;
  const leadY = dy + 0.5 * gravity * flightT * flightT * 0.65;
  const pitch = Math.atan2(leadY, horizDist);
  return Math.max(-0.55, Math.min(0.65, pitch));
}
