import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Janji Kelingking.
 */
export function applyDuoPinkyPromise(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const hook = Math.min(1, Math.max(0, (lt - 0.3) / 0.9));
  rig.rightShoulder.rotation.set(-1.12 * hook, -0.08, -0.08); rig.rightElbow.rotation.x = -0.45 * hook;
  rig.head.rotation.x = -0.04 + Math.sin(t * 1.4) * 0.03 * hook;
  rig.spine.rotation.x = 0.06 * hook;
}
