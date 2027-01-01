import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot morning curtain reveal: pulls twin curtains wide ONCE (0.25..1.35s),
 * then relaxes slightly smiling into the warm sunlight without looping.
 */
export function applyOpenCurtain(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const open = Math.min(1, Math.max(0, (lt - 0.25) / 1.1));
  const relax = Math.min(1, Math.max(0, (lt - 1.65) / 0.8));
  rig.hips.position.y = 0.88 + Math.sin(t * 1.6) * 0.008;
  rig.spine.rotation.x = -0.06 * open;
  rig.head.rotation.x = -0.14 * open + Math.sin(t * 0.9) * 0.02;
  const reach = -1.18 * (1 - relax * 0.65);
  rig.leftShoulder.rotation.set(reach, 0.22, 0.16 + open * 0.58 * (1 - relax * 0.45));
  rig.rightShoulder.rotation.set(reach, -0.22, -0.16 - open * 0.58 * (1 - relax * 0.45));
  rig.leftElbow.rotation.x = -0.35 - 0.15 * relax;
  rig.rightElbow.rotation.x = -0.35 - 0.15 * relax;
}
