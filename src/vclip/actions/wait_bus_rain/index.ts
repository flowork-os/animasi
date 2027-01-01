import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Tunggu Bus di Halte Hujan.
 */
export function applyWaitBusRain(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.58;
  rig.leftHip.rotation.x = -1.42; rig.leftKnee.rotation.x = 1.48;
  rig.rightHip.rotation.x = -1.42; rig.rightKnee.rotation.x = 1.48;
  rig.spine.rotation.x = 0.18; rig.head.rotation.set(0.14, Math.sin(t * 0.55) * 0.26, 0.05);
  rig.leftShoulder.rotation.set(-0.42, 0.18, 0.16); rig.rightShoulder.rotation.set(-0.42, -0.18, -0.16);
}
