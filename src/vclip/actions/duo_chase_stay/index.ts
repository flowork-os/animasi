import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot chase & hold back: chaser strides reaching out ONCE (0..1.3s),
 * departing partner slows & turns back to listen without looping.
 */
export function applyDuoChaseStay(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const chaser = phaseOffset > 0.5;
  const run = Math.min(1, Math.max(0, lt / 1.15));
  const stop = Math.min(1, Math.max(0, (lt - 1.35) / 0.7));
  const stride = Math.sin(lt * 9.5) * (1 - stop);
  rig.hips.position.y = 0.88 + Math.abs(stride) * 0.04;
  if (chaser) {
    rig.spine.rotation.x = 0.22 * (1 - stop * 0.5);
    rig.head.rotation.x = -0.08;
    rig.rightShoulder.rotation.set(-1.35 * run, -0.1, -0.14);
    rig.rightElbow.rotation.x = -0.18;
    rig.leftHip.rotation.x = stride * 0.45; rig.rightHip.rotation.x = -stride * 0.45;
  } else {
    rig.spine.rotation.y = stop * 2.15;
    rig.head.rotation.y = stop * 0.45;
    rig.leftHip.rotation.x = -stride * 0.35; rig.rightHip.rotation.x = stride * 0.35;
  }
}
