import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Nyalakan Lampu Meja Baru.
 */
export function applyTurnOnLamp(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const reach = Math.min(1, Math.max(0, (lt - 0.25) / 0.65));
  const glow = Math.min(1, Math.max(0, (lt - 1.0) / 0.6));
  rig.rightShoulder.rotation.set(-1.05 * reach * (1 - glow * 0.55), -0.22, -0.12);
  rig.rightElbow.rotation.x = -0.35 * reach;
  rig.head.rotation.x = -0.06 * glow;
}
