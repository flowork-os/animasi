import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Lempar Ponsel ke Sofa.
 */
export function applyTossPhoneBed(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const th = Math.min(1, Math.max(0, (lt - 0.2) / 0.42));
  const sl = Math.min(1, Math.max(0, (lt - 0.85) / 0.65));
  rig.rightShoulder.rotation.set(-2.1 * Math.sin(th * Math.PI) - 0.15 * sl, -0.14, -0.2);
  rig.spine.rotation.x = 0.2 * Math.sin(th * Math.PI) + 0.14 * sl;
  rig.head.rotation.x = 0.22 * sl;
}
