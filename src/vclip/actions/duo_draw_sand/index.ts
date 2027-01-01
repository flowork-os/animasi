import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Menulis di Pasir Pantai.
 */
export function applyDuoDrawSand(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const draw = Math.min(1, Math.max(0, (lt - 0.2) / 1.8));
  const rise = Math.min(1, Math.max(0, (lt - 2.2) / 0.8));
  rig.hips.position.y = 0.66 + rise * 0.22;
  rig.spine.rotation.x = 0.38 * (1 - rise);
  rig.leftHip.rotation.x = -0.85 * (1 - rise); rig.leftKnee.rotation.x = 1.0 * (1 - rise);
  rig.rightHip.rotation.x = -0.85 * (1 - rise); rig.rightKnee.rotation.x = 1.0 * (1 - rise);
  rig.rightShoulder.rotation.set(-0.98 * (1 - rise * 0.65), Math.sin(draw * Math.PI * 2) * 0.26 * (1 - rise), -0.1);
}
