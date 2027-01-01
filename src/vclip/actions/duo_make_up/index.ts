import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot reconciliation: hesitant bow (0..1.0s), warm shoulder pat / handshake (1.0..2.2s),
 * then calm relieved face-to-face sway.
 */
export function applyDuoMakeUp(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const bow = lt < 1.0 ? Math.sin((lt / 1.0) * Math.PI) : 0;
  const reach = lt < 0.8 ? 0 : Math.min(1, (lt - 0.8) / 0.85);
  const sway = Math.sin(t * 1.4 + phaseOffset) * 0.03 * reach;
  rig.hips.position.y = 0.88 + Math.sin(t * 2.0) * 0.008;
  rig.spine.rotation.x = 0.28 * bow + 0.04 * reach;
  rig.spine.rotation.z = sway;
  rig.head.rotation.x = 0.24 * bow - 0.04 * reach;
  rig.leftShoulder.rotation.set(-0.22 * reach, 0.14 * reach, 0.14);
  rig.rightShoulder.rotation.set(-0.82 * reach, -0.22 * reach, -0.18);
  rig.rightElbow.rotation.x = -0.58 * reach;
}
