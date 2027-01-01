import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Pintu Memisahkan Kita.
 */
export function applyDuoDoorApart(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const shut = Math.min(1, Math.max(0, (lt - 0.35) / 1.1));
  rig.spine.rotation.x = 0.14 * shut;
  rig.head.rotation.x = 0.18 * shut;
  rig.leftShoulder.rotation.set(-0.65 * (1 - shut * 0.4), 0.1, 0.1);
  rig.rightShoulder.rotation.set(-0.65 * (1 - shut * 0.4), -0.1, -0.1);
}
