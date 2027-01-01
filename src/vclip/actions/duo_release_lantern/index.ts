import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Melepas Lampion Berdua.
 */
export function applyDuoReleaseLantern(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const lift = Math.min(1, Math.max(0, (lt - 0.3) / 1.4));
  const gaze = Math.min(1, Math.max(0, (lt - 1.75) / 0.8));
  rig.rightShoulder.rotation.set(-0.95 - lift * 0.85 + gaze * 0.25, -0.14, -0.12);
  rig.leftShoulder.rotation.set(-0.95 - lift * 0.85 + gaze * 0.25, 0.14, 0.12);
  rig.head.rotation.x = -0.12 - gaze * 0.32;
}
