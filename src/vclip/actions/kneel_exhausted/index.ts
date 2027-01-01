import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Berlutut Kehabisan Tenaga.
 */
export function applyKneelExhausted(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const down = Math.min(1, Math.max(0, (lt - 0.25) / 1.15));
  rig.hips.position.y = 0.88 - down * 0.42;
  rig.leftHip.rotation.x = -0.82 * down; rig.leftKnee.rotation.x = 1.95 * down;
  rig.rightHip.rotation.x = -0.82 * down; rig.rightKnee.rotation.x = 1.95 * down;
  rig.spine.rotation.x = 0.42 * down + Math.sin(t * 2.2) * 0.03 * down;
  rig.head.rotation.x = 0.36 * down;
  rig.leftShoulder.rotation.set(-0.7 * down, 0.16, 0.16); rig.rightShoulder.rotation.set(-0.7 * down, -0.16, -0.16);
}
