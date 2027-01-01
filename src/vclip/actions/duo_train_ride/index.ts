import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Sunset train ride loop: gentle rail sway side-by-side leaning peacefully together.
 */
export function applyDuoTrainRide(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const railSway = Math.sin(t * 3.1) * 0.015;
  const girl = phaseOffset < 0.5;
  rig.hips.position.y = 0.46 + Math.abs(railSway) * 0.4;
  rig.leftHip.rotation.x = -1.45; rig.rightHip.rotation.x = -1.45;
  rig.leftKnee.rotation.x = 1.48; rig.rightKnee.rotation.x = 1.48;
  rig.spine.rotation.set(0.06, 0, girl ? -0.09 + railSway : 0.05 + railSway);
  rig.head.rotation.set(0.04, girl ? -0.18 : 0.16, girl ? -0.12 : 0.06);
  rig.leftShoulder.rotation.set(-0.26, 0.16, 0.14);
  rig.rightShoulder.rotation.set(-0.26, -0.16, -0.14);
  rig.leftElbow.rotation.x = -0.58; rig.rightElbow.rotation.x = -0.58;
}
