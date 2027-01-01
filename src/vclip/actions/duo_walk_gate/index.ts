import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Antar Sampai Gerbang.
 */
export function applyDuoWalkGate(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const wave = Math.min(1, Math.max(0, (lt - 1.3) / 0.6));
  rig.hips.position.y = 0.88 + Math.sin(t * 1.2) * 0.008;
  rig.rightShoulder.rotation.set(-0.2 - wave * 1.75, -0.14, -0.22 - Math.sin(t * 3.8) * 0.12 * wave);
  rig.head.rotation.x = -0.04;
}
