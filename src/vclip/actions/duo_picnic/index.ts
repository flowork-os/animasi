import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Grounded picnic pose: both seated comfortably on the blanket facing the picnic basket.
 */
export function applyDuoPicnic(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const sway = Math.sin(t * 1.4 + phaseOffset);
  rig.hips.position.y = 0.28;
  rig.hips.rotation.x = -0.06;
  rig.spine.rotation.x = 0.14 + sway * 0.03;
  rig.head.rotation.x = 0.12;
  rig.head.rotation.z = sway * 0.04;
  rig.leftHip.rotation.x = -1.36;
  rig.leftKnee.rotation.x = 1.62;
  rig.rightHip.rotation.x = -1.36;
  rig.rightKnee.rotation.x = 1.62;
  rig.leftShoulder.rotation.set(-0.56, 0.22, 0.18);
  rig.rightShoulder.rotation.set(-0.62, -0.24, -0.18);
  rig.leftElbow.rotation.x = -0.68;
  rig.rightElbow.rotation.x = -0.68;
}
