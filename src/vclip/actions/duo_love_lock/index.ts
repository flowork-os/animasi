import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Pasang Gembok Cinta.
 */
export function applyDuoLoveLock(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const lock = Math.min(1, Math.max(0, (lt - 0.25) / 1.1));
  const settle = Math.min(1, Math.max(0, (lt - 1.5) / 0.7));
  rig.spine.rotation.x = 0.12 * lock * (1 - settle * 0.5);
  rig.rightShoulder.rotation.set(-1.05 * (1 - settle * 0.5), -0.25, -0.12);
  rig.leftShoulder.rotation.set(-0.92 * (1 - settle * 0.55), 0.25, 0.12);
  rig.head.rotation.x = 0.1 * (1 - settle) - 0.05 * settle;
}
