import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Berbagi Jaket Hangat.
 */
export function applyDuoShareJacket(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const drape = Math.min(1, Math.max(0, (lt - 0.25) / 1.15));
  const done = Math.min(1, Math.max(0, (lt - 1.55) / 0.7));
  rig.spine.rotation.x = 0.08 * drape * (1 - done);
  rig.leftShoulder.rotation.set(-1.12 * drape * (1 - done * 0.65), 0.22, 0.14);
  rig.rightShoulder.rotation.set(-1.12 * drape * (1 - done * 0.65), -0.22, -0.14);
}
