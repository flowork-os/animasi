import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Menunggu Panggilan di Sofa.
 */
export function applyWaitPhoneCall(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.56;
  rig.leftHip.rotation.x = -1.42; rig.leftKnee.rotation.x = 1.48;
  rig.rightHip.rotation.x = -1.42; rig.rightKnee.rotation.x = 1.48;
  rig.spine.rotation.x = 0.24; rig.head.rotation.x = 0.32 + Math.sin(t * 1.1) * 0.04;
  rig.rightShoulder.rotation.set(-0.88, -0.22, -0.12); rig.rightElbow.rotation.x = -1.05;
  rig.leftShoulder.rotation.set(-0.62, 0.2, 0.12);
}
