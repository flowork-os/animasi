import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Menjatuhkan Bingkai Foto.
 */
export function applyDropPhotoFrame(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const rel = Math.min(1, Math.max(0, (lt - 0.45) / 0.45));
  rig.spine.rotation.x = 0.12 + rel * 0.18;
  rig.head.rotation.x = 0.14 + rel * 0.34;
  rig.leftShoulder.rotation.set(-0.98 * (1 - rel * 0.65), 0.14, 0.12);
  rig.rightShoulder.rotation.set(-0.98 * (1 - rel * 0.65), -0.14, -0.12);
}
