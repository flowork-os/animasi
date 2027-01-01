import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Calm looping plant-watering pose leaning slightly forward with gentle pouring sway.
 */
export function applyWaterPlant(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0,
): void {
  const sway = Math.sin(t * 1.45);
  rig.hips.position.y = 0.87 + Math.sin(t * 2.2) * 0.008;
  rig.spine.rotation.x = 0.22 + sway * 0.025;
  rig.head.rotation.x = 0.26;
  rig.head.rotation.z = sway * 0.04;
  rig.rightShoulder.rotation.set(-0.88 + sway * 0.08, -0.14, -0.18);
  rig.rightElbow.rotation.x = -0.42 + Math.sin(t * 1.9) * 0.08;
  rig.leftShoulder.rotation.set(-0.28, 0.16, 0.16);
  rig.leftElbow.rotation.x = -0.46;
  rig.leftKnee.rotation.x = 0.14;
  rig.rightKnee.rotation.x = 0.14;
}
