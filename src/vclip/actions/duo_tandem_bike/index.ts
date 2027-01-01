import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Sepeda Tandem Berdua.
 */
export function applyDuoTandemBike(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, _localSec?: number,
): void {
  const ped = t * 5.2;
  rig.hips.position.y = 0.72 + Math.sin(ped * 2) * 0.015;
  rig.spine.rotation.x = 0.34;
  rig.leftHip.rotation.set(-0.82 + Math.sin(ped) * 0.46, 0, 0.16);
  rig.leftKnee.rotation.x = 1.02 + Math.cos(ped) * 0.38;
  rig.rightHip.rotation.set(-0.82 - Math.sin(ped) * 0.46, 0, -0.16);
  rig.rightKnee.rotation.x = 1.02 - Math.cos(ped) * 0.38;
  rig.leftShoulder.rotation.set(-1.08, 0.14, 0.16);
  rig.rightShoulder.rotation.set(-1.08, -0.14, -0.16);
  rig.head.rotation.x = -0.24;
}
