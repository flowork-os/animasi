import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Seated rowboat loop: boy pulls twin oars in smooth strokes while girl rests enjoying the water.
 */
export function applyDuoRowboat(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const rower = phaseOffset > 0.5;
  const stroke = Math.sin(t * 2.1);
  rig.hips.position.y = 0.44 + Math.sin(t * 1.4) * 0.025;
  rig.leftHip.rotation.x = -1.42; rig.rightHip.rotation.x = -1.42;
  rig.leftKnee.rotation.x = 1.45; rig.rightKnee.rotation.x = 1.45;
  if (rower) {
    rig.spine.rotation.x = 0.14 - stroke * 0.18;
    rig.leftShoulder.rotation.set(-0.92 + stroke * 0.36, 0.22, 0.22);
    rig.rightShoulder.rotation.set(-0.92 + stroke * 0.36, -0.22, -0.22);
    rig.leftElbow.rotation.x = -0.65 - stroke * 0.25;
    rig.rightElbow.rotation.x = -0.65 - stroke * 0.25;
  } else {
    rig.spine.rotation.x = 0.06;
    rig.head.rotation.y = Math.sin(t * 0.85) * 0.18;
    rig.leftShoulder.rotation.set(-0.28, 0.18, 0.16);
    rig.rightShoulder.rotation.set(-0.28, -0.18, -0.16);
    rig.leftElbow.rotation.x = -0.5; rig.rightElbow.rotation.x = -0.5;
  }
}
