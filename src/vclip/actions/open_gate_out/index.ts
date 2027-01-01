import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Buka Gerbang Keluar Rumah.
 */
export function applyOpenGateOut(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const open = Math.min(1, Math.max(0, (lt - 0.2) / 1.0));
  const step = Math.min(1, Math.max(0, (lt - 1.25) / 0.9));
  rig.hips.position.y = 0.88 + Math.sin(t * 1.4) * 0.008;
  rig.rightShoulder.rotation.set(-1.18 * open * (1 - step * 0.72), -0.35 * open, -0.12);
  rig.spine.rotation.x = 0.08 * open - 0.06 * step;
  rig.leftHip.rotation.x = 0.22 * step; rig.rightHip.rotation.x = -0.14 * step;
  rig.head.rotation.x = -0.08 * step;
}
