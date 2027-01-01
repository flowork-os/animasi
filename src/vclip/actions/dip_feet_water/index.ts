import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Celup Kaki di Tepi Air.
 */
export function applyDipFeetWater(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.56;
  rig.leftHip.rotation.x = -1.42; rig.leftKnee.rotation.x = 0.35 + Math.sin(t * 2.4) * 0.22;
  rig.rightHip.rotation.x = -1.42; rig.rightKnee.rotation.x = 0.35 - Math.sin(t * 2.4) * 0.22;
  rig.spine.rotation.x = -0.12; rig.head.rotation.x = 0.16 + Math.sin(t * 0.8) * 0.05;
  rig.leftShoulder.rotation.set(0.28, 0, 0.2); rig.rightShoulder.rotation.set(0.28, 0, -0.2);
}
