import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Naik Bianglala Berdua.
 */
export function applyDuoFerrisRide(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.58 + Math.sin(t * 0.9) * 0.015;
  rig.leftHip.rotation.x = -1.42; rig.leftKnee.rotation.x = 1.48;
  rig.rightHip.rotation.x = -1.42; rig.rightKnee.rotation.x = 1.48;
  rig.spine.rotation.x = -0.06; rig.head.rotation.set(-0.18 + Math.sin(t * 0.6) * 0.06, Math.sin(t * 0.45) * 0.28, 0);
  rig.leftShoulder.rotation.set(-0.55, 0.14, 0.12); rig.rightShoulder.rotation.set(-0.55, -0.14, -0.12);
}
