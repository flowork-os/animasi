import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Ikat Pita Harapan.
 */
export function applyDuoWishRibbon(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const tie = Math.min(1, Math.max(0, (lt - 0.25) / 1.25));
  const settle = Math.min(1, Math.max(0, (lt - 1.65) / 0.7));
  rig.rightShoulder.rotation.set((-1.55 + Math.sin(tie * Math.PI) * 0.18) * (1 - settle * 0.55), -0.18, -0.14);
  rig.leftShoulder.rotation.set((-1.52 + Math.cos(tie * Math.PI) * 0.18) * (1 - settle * 0.55), 0.18, 0.14);
  rig.head.rotation.x = -0.22 * (1 - settle * 0.4);
}
