import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Nonton Hujan Meteor.
 */
export function applyDuoMeteorShower(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.52;
  rig.spine.rotation.x = -0.32; rig.head.rotation.set(-0.42 + Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.4) * 0.22, 0);
  rig.leftHip.rotation.x = -1.2; rig.leftKnee.rotation.x = 0.75;
  rig.rightHip.rotation.x = -1.2; rig.rightKnee.rotation.x = 0.75;
  rig.leftShoulder.rotation.set(0.32, 0, 0.24); rig.rightShoulder.rotation.set(0.32, 0, -0.24);
}
