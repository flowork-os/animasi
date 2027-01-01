import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot diary page rip: holds diary open, tears out a page ONCE (0.45..1.15s),
 * then lets arms settle down looking somberly at the fallen scraps without looping.
 */
export function applyRipDiary(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const yank = lt < 0.45 ? 0 : Math.min(1, (lt - 0.45) / 0.35);
  const settle = Math.min(1, Math.max(0, (lt - 1.25) / 0.75));
  rig.hips.position.y = 0.88 + Math.sin(t * 2.2) * 0.008;
  rig.spine.rotation.x = 0.14 + 0.06 * yank * (1 - settle);
  rig.head.rotation.x = 0.24 + 0.08 * settle;
  rig.leftShoulder.rotation.set(-0.92 + 0.45 * settle, 0.22, 0.22);
  rig.leftElbow.rotation.x = -0.85 + 0.45 * settle;
  rig.rightShoulder.rotation.set(-0.96 - 0.25 * yank + 0.72 * settle, -0.22 - 0.28 * yank * (1 - settle), -0.22 - 0.35 * yank * (1 - settle));
  rig.rightElbow.rotation.x = -0.78 + 0.48 * settle;
}
