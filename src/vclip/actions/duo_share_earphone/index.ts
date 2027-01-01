import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Berbagi Satu Earphone.
 */
export function applyDuoShareEarphone(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const put = Math.min(1, Math.max(0, (lt - 0.35) / 1.1));
  const settle = Math.min(1, Math.max(0, (lt - 1.55) / 0.7));
  rig.hips.position.y = 0.88 + Math.sin(t * 1.4) * 0.008;
  rig.head.rotation.set(0.04, 0.16 * put, 0.12 * put);
  rig.rightShoulder.rotation.set(-1.25 * put * (1 - settle * 0.65), -0.35, -0.12);
  rig.rightElbow.rotation.x = -1.1 * put * (1 - settle * 0.4);
}
