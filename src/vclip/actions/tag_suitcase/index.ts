import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Tempel Stiker Tiket Koper.
 */
export function applyTagSuitcase(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const stick = Math.min(1, Math.max(0, (lt - 0.25) / 1.1));
  const ready = Math.min(1, Math.max(0, (lt - 1.55) / 0.7));
  rig.spine.rotation.x = 0.22 * (1 - ready);
  rig.rightShoulder.rotation.set(-1.05 * (1 - ready * 0.65), -0.12, -0.12);
  rig.leftShoulder.rotation.set(-0.72 * stick * (1 - ready * 0.55), 0.14, 0.12);
  rig.head.rotation.x = 0.18 * (1 - ready) - 0.08 * ready;
}
