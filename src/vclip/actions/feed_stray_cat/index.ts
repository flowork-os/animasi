import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Beri Makan Kucing Taman.
 */
export function applyFeedStrayCat(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const crouch = Math.min(1, Math.max(0, (lt - 0.15) / 0.8));
  const pat = Math.min(1, Math.max(0, (lt - 1.1) / 1.0));
  rig.hips.position.y = 0.88 - crouch * 0.36;
  rig.leftHip.rotation.x = -0.95 * crouch; rig.leftKnee.rotation.x = 1.65 * crouch;
  rig.rightHip.rotation.x = -0.95 * crouch; rig.rightKnee.rotation.x = 1.65 * crouch;
  rig.spine.rotation.x = 0.34 * crouch;
  rig.rightShoulder.rotation.set(-0.95 * crouch, -0.12, -0.1 + Math.sin(pat * Math.PI * 2) * 0.08);
  rig.head.rotation.x = 0.24 * crouch;
}
