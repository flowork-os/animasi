import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot flower picking: bends down to pluck once (0..0.95s), stands smoothly (0.95..1.65s),
 * then keeps admiring/holding the plucked flower with subtle natural sway.
 */
export function applyPickFlower(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const reach = lt < 0.85 ? Math.sin((lt / 0.85) * Math.PI * 0.5) : lt < 1.65 ? 1 - (lt - 0.85) / 0.8 : 0;
  const hold = lt < 0.9 ? 0 : Math.min(1, (lt - 0.9) / 0.85);
  const sway = Math.sin(t * 1.15) * hold;
  const breath = Math.sin(t * 2.0) * hold;

  rig.hips.position.y = 0.88 - reach * 0.24 + breath * 0.008;
  rig.spine.rotation.x = 0.54 * reach - 0.06 * hold;
  rig.spine.rotation.z = sway * 0.03;
  rig.head.rotation.x = 0.34 * reach + 0.1 * hold + Math.sin(t * 0.8) * 0.03 * hold;
  rig.head.rotation.z = 0.07 * hold + sway * 0.04;
  rig.leftHip.rotation.x = -0.52 * reach;
  rig.rightHip.rotation.x = -0.38 * reach;
  rig.leftKnee.rotation.x = 0.82 * reach;
  rig.rightKnee.rotation.x = 0.62 * reach;

  rig.leftShoulder.rotation.set(-0.2 - reach * 0.32, 0.1, 0.16);
  rig.leftElbow.rotation.x = -0.34 - hold * 0.1;
  rig.rightShoulder.rotation.set(-1.18 * reach - 0.92 * hold - breath * 0.04, -0.18 * hold, -0.14);
  rig.rightElbow.rotation.x = -0.22 * reach - 1.05 * hold + sway * 0.06;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.26 + reach * 0.24;
}
