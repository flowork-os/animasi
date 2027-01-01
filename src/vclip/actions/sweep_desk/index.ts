import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot frustration sweep: swings right arm violently across desk ONCE (0.45..0.95s),
 * then pauses breathing heavily staring down without looping.
 */
export function applySweepDesk(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const sweep = Math.min(1, Math.max(0, (lt - 0.45) / 0.48));
  const settle = Math.min(1, Math.max(0, (lt - 1.15) / 0.9));
  const breath = Math.sin(t * 3.8) * 0.012;
  rig.hips.position.y = 0.87 + breath;
  rig.spine.rotation.x = 0.16 + 0.12 * sweep;
  rig.spine.rotation.y = (-0.35 + sweep * 0.72) * (1 - settle * 0.65);
  rig.head.rotation.x = 0.24 + 0.1 * settle;
  rig.rightShoulder.rotation.set(-1.05 + 0.65 * settle, -0.75 + sweep * 1.45, -0.35);
  rig.rightElbow.rotation.x = -0.35 - 0.22 * settle;
  rig.leftShoulder.rotation.set(-0.22, 0.12, 0.18);
  rig.leftElbow.rotation.x = -0.32;
}
