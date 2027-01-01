import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Menahan Tangan Pergi.
 */
export function applyDuoGrabHand(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const reach = Math.min(1, Math.max(0, (lt - 0.2) / 0.7));
  rig.spine.rotation.x = 0.18 * reach;
  rig.rightShoulder.rotation.set(-1.32 * reach, -0.06, -0.08); rig.rightElbow.rotation.x = -0.18;
  rig.leftHip.rotation.x = 0.26 * reach; rig.rightHip.rotation.x = -0.22 * reach;
  rig.head.rotation.x = -0.06;
}
