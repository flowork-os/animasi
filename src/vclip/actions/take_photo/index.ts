import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot retro camera shot: lifts camera to eye (0..0.7s), clicks shutter ONCE (1.2s),
 * then lowers camera softly to inspect the captured memory without looping.
 */
export function applyTakePhoto(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const raise = Math.min(1, Math.max(0, lt / 0.7));
  const lower = Math.min(1, Math.max(0, (lt - 1.55) / 0.85));
  const armX = -1.42 * raise + 0.56 * lower;
  rig.hips.position.y = 0.88 + Math.sin(t * 2.0) * 0.007;
  rig.spine.rotation.x = 0.04 * raise + 0.08 * lower;
  rig.head.rotation.x = -0.06 * raise + 0.2 * lower;
  rig.leftShoulder.rotation.set(armX, 0.24, 0.2);
  rig.rightShoulder.rotation.set(armX, -0.24, -0.2);
  rig.leftElbow.rotation.x = -1.18 * raise + 0.35 * lower;
  rig.rightElbow.rotation.x = -1.18 * raise + 0.35 * lower;
}
