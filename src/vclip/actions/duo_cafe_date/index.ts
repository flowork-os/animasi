import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Cozy cafe date pose: seated facing partner across the cafe table with warm sipping gesture.
 */
export function applyDuoCafeDate(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const sip = Math.max(0, Math.sin(t * 1.1 + phaseOffset * 1.7));
  rig.hips.position.y = 0.44;
  rig.spine.rotation.x = 0.14 - sip * 0.05;
  rig.head.rotation.x = 0.08 - sip * 0.08;
  rig.head.rotation.z = Math.sin(t * 0.9 + phaseOffset) * 0.04;
  rig.leftHip.rotation.x = -1.45;
  rig.rightHip.rotation.x = -1.45;
  rig.leftKnee.rotation.x = 1.45;
  rig.rightKnee.rotation.x = 1.45;
  rig.rightShoulder.rotation.set(-0.78 - sip * 0.34, -0.18, -0.16);
  rig.rightElbow.rotation.x = -0.68 - sip * 0.35;
  rig.leftShoulder.rotation.set(-0.56, 0.22, 0.16);
  rig.leftElbow.rotation.x = -0.78;
}
