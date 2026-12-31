import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyCarWindowView(rig: VClipCharacterRig, t: number, _beat: number): void {
  // Seated flush on bucket seat cushion, leaning slightly toward open side window
  rig.hips.position.set(0, 0.08, 0);
  rig.spine.rotation.set(-0.02, 0.24, 0.06);
  rig.head.rotation.set(0.02, 0.56 + Math.sin(t * 0.55) * 0.09, -0.05);
  rig.leftHip.rotation.x = -1.32;
  rig.rightHip.rotation.x = -1.32;
  rig.leftKnee.rotation.x = 1.48;
  rig.rightKnee.rotation.x = 1.48;
  rig.leftShoulder.rotation.set(-0.56, 0.12, 0.12);
  rig.leftElbow.rotation.x = -0.46;
  rig.rightShoulder.rotation.set(-0.96, 0.34, -0.2);
  rig.rightElbow.rotation.x = -1.2;
}
