import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Matikan Lampu & Pergi.
 */
export function applyDuoTurnOffLight(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const off = Math.min(1, Math.max(0, (lt - 0.5) / 0.35));
  const leave = Math.min(1, Math.max(0, (lt - 1.2) / 0.8));
  rig.rightShoulder.rotation.set(-0.95 * (1 - leave), -0.18, -0.12);
  rig.head.rotation.x = 0.2 * off;
  rig.spine.rotation.set(0.08 * off, leave * 0.45, 0);
}
