import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Menyeka Hujan di Rambut.
 */
export function applyDuoWipeRain(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const lift = Math.min(1, Math.max(0, (lt - 0.3) / 0.85));
  const hold = Math.min(1, Math.max(0, (lt - 1.35) / 0.7));
  rig.rightShoulder.rotation.set(-1.38 * lift * (1 - hold * 0.55), -0.14, -0.08);
  rig.rightElbow.rotation.x = -0.55 * lift;
  rig.head.rotation.set(0.06, Math.sin(t * 0.7) * 0.05, -0.08 * lift);
}
