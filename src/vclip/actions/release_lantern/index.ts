import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot lantern release: holds warm lantern low (0..1.1s), lifts & releases ONCE (1.1..2.0s),
 * then watches it drift upward into the sky with gentle breathing.
 */
export function applyReleaseLantern(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const lift = Math.min(1, Math.max(0, (lt - 0.5) / 1.1));
  const release = Math.min(1, Math.max(0, (lt - 1.65) / 0.7));
  const breath = Math.sin(t * 2.0);
  rig.hips.position.y = 0.875 + breath * 0.008;
  rig.spine.rotation.x = 0.08 - lift * 0.16 + release * 0.04;
  rig.head.rotation.x = 0.06 - lift * 0.24 - release * 0.22;
  rig.head.rotation.y = Math.sin(t * 0.65) * 0.08 * release;
  const armUp = -0.78 - lift * 0.92 + release * 0.45;
  rig.leftShoulder.rotation.set(armUp, 0.24, 0.16);
  rig.rightShoulder.rotation.set(armUp, -0.24, -0.16);
  rig.leftElbow.rotation.x = -0.58 + release * 0.3;
  rig.rightElbow.rotation.x = -0.58 + release * 0.3;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.24 + release * 0.14;
}
