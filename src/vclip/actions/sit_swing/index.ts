import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Gentle looping swing pose: seated holding ropes with rhythmic leg sway matching the swing arc.
 */
export function applySitSwing(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const sw = Math.sin(t * 1.55);
  rig.hips.position.y = 0.62 + Math.abs(sw) * 0.08;
  rig.hips.position.z = sw * 0.28;
  rig.hips.rotation.x = -sw * 0.18;
  rig.spine.rotation.x = -0.06 + sw * 0.12;
  rig.head.rotation.x = 0.08 - sw * 0.08;
  rig.leftHip.rotation.x = -1.42 + sw * 0.28;
  rig.rightHip.rotation.x = -1.42 + sw * 0.28;
  rig.leftKnee.rotation.x = 1.05 - sw * 0.36;
  rig.rightKnee.rotation.x = 1.05 - sw * 0.36;
  rig.leftShoulder.rotation.set(-0.98, 0.12, 0.18);
  rig.rightShoulder.rotation.set(-0.98, -0.12, -0.18);
  rig.leftElbow.rotation.x = -0.88;
  rig.rightElbow.rotation.x = -0.88;
}
