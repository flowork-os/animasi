import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Duduk di Tangga Darurat.
 */
export function applyDuoStairsRest(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.56;
  rig.leftHip.rotation.x = -1.45; rig.leftKnee.rotation.x = 1.5;
  rig.rightHip.rotation.x = -1.35; rig.rightKnee.rotation.x = 1.38;
  rig.spine.rotation.x = 0.26; rig.head.rotation.x = 0.16 + Math.sin(t * 0.8) * 0.04;
  rig.leftShoulder.rotation.set(-0.68, 0.18, 0.16); rig.leftElbow.rotation.x = -0.82;
  rig.rightShoulder.rotation.set(-0.68, -0.18, -0.16); rig.rightElbow.rotation.x = -0.82;
}
