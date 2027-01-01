import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot keepsake box return: giver hands over box ONCE (0.4..1.45s),
 * receiver holds it solemnly looking down without looping.
 */
export function applyDuoReturnBox(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const giver = phaseOffset > 0.5;
  const offer = Math.min(1, Math.max(0, (lt - 0.35) / 1.0));
  const done = Math.min(1, Math.max(0, (lt - 1.55) / 0.75));
  rig.hips.position.y = 0.875 + Math.sin(t * 1.8) * 0.006;
  if (giver) {
    rig.spine.rotation.x = 0.1 * offer * (1 - done * 0.5);
    rig.head.rotation.x = 0.22;
    rig.leftShoulder.rotation.set(-0.92 * offer + 0.65 * done, 0.2, 0.14);
    rig.rightShoulder.rotation.set(-0.92 * offer + 0.65 * done, -0.2, -0.14);
    rig.leftElbow.rotation.x = -0.58; rig.rightElbow.rotation.x = -0.58;
  } else {
    rig.spine.rotation.x = 0.08 * done;
    rig.head.rotation.x = 0.24 * done;
    rig.leftShoulder.rotation.set(-0.88 * done, 0.24, 0.16);
    rig.rightShoulder.rotation.set(-0.88 * done, -0.24, -0.16);
    rig.leftElbow.rotation.x = -0.78 * done; rig.rightElbow.rotation.x = -0.78 * done;
  }
}
