import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot letter tear: holds letter (0..0.7s), rips hands sharply apart ONCE (0.7..1.25s),
 * then lets arms drop slowly in heavy aftermath without looping.
 */
export function applyTearLetter(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const rip = Math.min(1, Math.max(0, (lt - 0.7) / 0.55));
  const drop = Math.min(1, Math.max(0, (lt - 1.45) / 0.9));
  const breath = Math.sin(t * 2.4);
  rig.hips.position.y = 0.87 + breath * 0.009 - drop * 0.02;
  rig.spine.rotation.x = 0.12 + 0.08 * rip + 0.14 * drop;
  rig.head.rotation.x = 0.22 - 0.08 * rip + 0.18 * drop;
  rig.leftShoulder.rotation.set(-1.02 + 0.86 * drop, 0.22 + 0.42 * rip * (1 - drop), 0.18 + 0.52 * rip * (1 - drop));
  rig.rightShoulder.rotation.set(-1.02 + 0.86 * drop, -0.22 - 0.42 * rip * (1 - drop), -0.18 - 0.52 * rip * (1 - drop));
  rig.leftElbow.rotation.x = -0.68 + 0.42 * rip + 0.18 * drop;
  rig.rightElbow.rotation.x = -0.68 + 0.42 * rip + 0.18 * drop;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.2 + 0.14 * rip;
}
