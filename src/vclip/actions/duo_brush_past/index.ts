import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Berpapasan & Terdiam.
 */
export function applyDuoBrushPast(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const look = Math.min(1, Math.max(0, (lt - 1.2) / 0.65));
  const w = lt < 1.2 ? lt * 3.2 : 0;
  rig.leftHip.rotation.x = Math.sin(w) * 0.25; rig.rightHip.rotation.x = -Math.sin(w) * 0.25;
  rig.head.rotation.y = (_phase > 0 ? -1 : 1) * 0.52 * look;
  rig.spine.rotation.y = (_phase > 0 ? -1 : 1) * 0.14 * look;
}
