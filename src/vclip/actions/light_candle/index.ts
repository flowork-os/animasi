import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Nyalakan Lilin Aromaterapi.
 */
export function applyLightCandle(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const strike = Math.min(1, Math.max(0, (lt - 0.3) / 1.0));
  const calm = Math.min(1, Math.max(0, (lt - 1.5) / 0.8));
  rig.spine.rotation.x = 0.18 * (1 - calm * 0.45);
  rig.rightShoulder.rotation.set(-0.98 * (1 - calm * 0.5), -0.16, -0.12);
  rig.leftShoulder.rotation.set(-0.88 * strike * (1 - calm * 0.45), 0.18, 0.14);
  rig.head.rotation.x = 0.24 * (1 - calm * 0.3);
}
