import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Nonton Hujan Meteor.
 */
export function applyDuoMeteorShower(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.22;
  rig.spine.rotation.x = -0.22; rig.head.rotation.set(-0.35 + Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.4) * 0.22, 0);
  rig.leftHip.rotation.x = -2.05; rig.leftKnee.rotation.x = 1.48;
  rig.rightHip.rotation.x = -2.05; rig.rightKnee.rotation.x = 1.48;
  rig.leftShoulder.rotation.set(0.45, 0, 0.24); rig.rightShoulder.rotation.set(0.45, 0, -0.24);
  rig.leftElbow.rotation.x = -0.15; rig.rightElbow.rotation.x = -0.15;
}
