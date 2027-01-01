import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot gift offering: giver extends bouquet once (0.4..1.4s), receiver reaches & holds it happily.
 */
export function applyDuoGiveFlower(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const giver = phaseOffset > 0.5;
  const offer = Math.min(1, Math.max(0, (lt - 0.35) / 0.95));
  const accepted = Math.min(1, Math.max(0, (lt - 1.45) / 0.65));
  rig.hips.position.y = 0.88 + Math.sin(t * 2.0) * 0.008;
  if (giver) {
    rig.spine.rotation.x = 0.08 * offer * (1 - accepted * 0.4);
    rig.head.rotation.x = 0.08 * (1 - accepted);
    rig.rightShoulder.rotation.set(-0.98 * offer + 0.38 * accepted, -0.1, -0.12);
    rig.rightElbow.rotation.x = -0.35 * offer - 0.2 * accepted;
  } else {
    rig.spine.rotation.x = 0.06 * accepted;
    rig.head.rotation.x = 0.12 * accepted;
    rig.head.rotation.z = 0.06 * accepted;
    rig.leftShoulder.rotation.set(-0.92 * accepted, 0.22, 0.14);
    rig.rightShoulder.rotation.set(-0.92 * accepted, -0.22, -0.14);
    rig.leftElbow.rotation.x = -0.82 * accepted;
    rig.rightElbow.rotation.x = -0.82 * accepted;
  }
}
