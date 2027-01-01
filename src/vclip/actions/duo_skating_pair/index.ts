import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Skuter / Skate Berdua.
 */
export function applyDuoSkatingPair(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const sway = Math.sin(t * 2.4);
  rig.hips.position.y = 0.85 + Math.abs(sway) * 0.02;
  rig.spine.rotation.set(0.14, sway * 0.18, sway * 0.08);
  rig.leftHip.rotation.set(-0.26, 0, 0.12); rig.leftKnee.rotation.x = 0.34;
  rig.rightHip.rotation.set(0.14, 0, -0.12); rig.rightKnee.rotation.x = 0.24;
  rig.leftShoulder.rotation.set(-0.25, 0, 0.65); rig.rightShoulder.rotation.set(-0.25, 0, -0.65);
}
