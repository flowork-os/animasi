import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot photo memory: lifts framed photo to chest height (0..0.9s), gazes softly (0.9..2.2s),
 * then gently tucks it close to the heart once without looping.
 */
export function applyLookPhoto(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const lift = Math.min(1, Math.max(0, lt / 0.85));
  const tuck = Math.min(1, Math.max(0, (lt - 2.3) / 0.9));
  const breath = Math.sin(t * 1.9);
  rig.hips.position.y = 0.875 + breath * 0.007;
  rig.spine.rotation.x = 0.08 * lift + 0.06 * tuck;
  rig.head.rotation.x = 0.16 * lift + 0.08 * tuck;
  rig.head.rotation.z = Math.sin(t * 0.7) * 0.05;
  const shoulderX = -0.92 * lift + 0.16 * tuck;
  rig.leftShoulder.rotation.set(shoulderX, 0.24, 0.16);
  rig.rightShoulder.rotation.set(shoulderX, -0.24, -0.16);
  rig.leftElbow.rotation.x = -0.78 * lift - 0.35 * tuck;
  rig.rightElbow.rotation.x = -0.78 * lift - 0.35 * tuck;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.16 + 0.08 * lift;
}
