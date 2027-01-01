import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Lepas Balon Bersama.
 */
export function applyDuoReleaseBalloon(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const letGo = Math.min(1, Math.max(0, (lt - 0.5) / 0.9));
  rig.rightShoulder.rotation.set(-1.2 - letGo * 0.95, -0.12, -0.15);
  rig.head.rotation.x = -0.1 - letGo * 0.36;
}
