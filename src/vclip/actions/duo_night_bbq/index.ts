import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: BBQ Malam Berdua.
 */
export function applyDuoNightBbq(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.62;
  rig.leftHip.rotation.x = -1.35; rig.leftKnee.rotation.x = 1.4;
  rig.rightHip.rotation.x = -1.35; rig.rightKnee.rotation.x = 1.4;
  rig.spine.rotation.x = 0.16; rig.head.rotation.x = 0.12 + Math.sin(t * 1.1) * 0.04;
  rig.rightShoulder.rotation.set(-0.92, -0.14, -0.14); rig.rightElbow.rotation.x = -0.65 + Math.sin(t * 2.6) * 0.12;
  rig.leftShoulder.rotation.set(-0.72, 0.16, 0.14); rig.leftElbow.rotation.x = -0.75;
}
