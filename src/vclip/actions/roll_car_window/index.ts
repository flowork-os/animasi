import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot seated car pose: taps door switch once to roll down side window,
 * then rests elbow comfortably on sill feeling the passing breeze.
 */
export function applyRollCarWindow(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const tap = Math.min(1, Math.max(0, (lt - 0.2) / 0.55));
  const rest = Math.min(1, Math.max(0, (lt - 0.9) / 0.65));
  rig.hips.position.y = 0.56;
  rig.leftHip.rotation.x = -1.42; rig.rightHip.rotation.x = -1.42;
  rig.leftKnee.rotation.x = 1.38; rig.rightKnee.rotation.x = 1.38;
  rig.spine.rotation.set(0.02, -0.14 * rest, 0);
  rig.head.rotation.set(-0.04 + Math.sin(t * 0.9) * 0.025, -0.28 * rest, 0);
  rig.leftShoulder.rotation.set(-0.85 * tap - 0.25 * rest, 0.28 * rest, 0.28 * rest);
  rig.leftElbow.rotation.x = -0.68;
  rig.rightShoulder.rotation.set(-0.82, -0.12, -0.12);
  rig.rightElbow.rotation.x = -0.52;
}
