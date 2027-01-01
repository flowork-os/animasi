import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Naik Tangga Menuju Atap.
 */
export function applyClimbRooftopStairs(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const p = Math.min(1, Math.max(0, lt / 2.6));
  const st = p < 1 ? Math.sin(p * Math.PI * 5) : 0;
  rig.hips.position.y = 0.88 + p * 0.65;
  rig.spine.rotation.x = 0.14 * (1 - p) - 0.08 * p;
  rig.leftHip.rotation.x = st * 0.36; rig.leftKnee.rotation.x = Math.max(0, -st) * 0.45;
  rig.rightHip.rotation.x = -st * 0.36; rig.rightKnee.rotation.x = Math.max(0, st) * 0.45;
  rig.head.rotation.x = -0.22 * p;
}
