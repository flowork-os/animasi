import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot farewell door close: reaches back to pull door shut ONCE (0..1.15s),
 * then turns calmly forward to step ahead without looping.
 */
export function applyCloseDoor(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const shut = Math.min(1, Math.max(0, lt / 1.15));
  const leave = Math.min(1, Math.max(0, (lt - 1.35) / 0.85));
  rig.hips.position.y = 0.88 + Math.sin(t * 2.0) * 0.008;
  rig.spine.rotation.x = 0.06 * shut * (1 - leave);
  rig.head.rotation.x = 0.08 * (1 - leave) - 0.04 * leave;
  rig.rightShoulder.rotation.set(-0.95 * (1 - leave), -0.14, -0.16);
  rig.rightElbow.rotation.x = -0.45 * (1 - leave) - 0.14;
  rig.leftShoulder.rotation.set(-0.12, 0.08, 0.14);
  rig.leftElbow.rotation.x = -0.18;
}
