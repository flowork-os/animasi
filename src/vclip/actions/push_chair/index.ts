import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Mendorong Kursi Jatuh.
 */
export function applyPushChair(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const push = Math.min(1, Math.max(0, (lt - 0.2) / 0.45));
  const stop = Math.min(1, Math.max(0, (lt - 0.9) / 0.7));
  rig.spine.rotation.x = 0.24 * push * (1 - stop * 0.55);
  rig.leftShoulder.rotation.set(-1.38 * (1 - stop * 0.65), 0.1, 0.12);
  rig.rightShoulder.rotation.set(-1.38 * (1 - stop * 0.65), -0.1, -0.12);
  rig.leftHip.rotation.x = 0.28 * push;
}
