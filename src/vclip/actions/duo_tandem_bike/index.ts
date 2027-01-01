import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Sepeda Tandem Berdua.
 */
export function applyDuoTandemBike(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const ped = t * 5.2;
  rig.hips.position.y = 0.74 + Math.sin(ped * 2) * 0.02;
  rig.spine.rotation.x = 0.26;
  rig.leftHip.rotation.x = -0.95 + Math.sin(ped) * 0.48; rig.leftKnee.rotation.x = 1.1 + Math.cos(ped) * 0.38;
  rig.rightHip.rotation.x = -0.95 - Math.sin(ped) * 0.48; rig.rightKnee.rotation.x = 1.1 - Math.cos(ped) * 0.38;
  rig.leftShoulder.rotation.set(-0.98, 0.1, 0.12); rig.rightShoulder.rotation.set(-0.98, -0.1, -0.12);
  rig.head.rotation.x = -0.18;
}
