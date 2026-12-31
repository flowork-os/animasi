import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyCarWindowView(rig: VClipCharacterRig, t: number, _beat: number): void {
  rig.hips.position.set(0, 0.44, 0);
  rig.spine.rotation.set(-0.04, 0.28, 0.08);
  rig.head.rotation.set(0.06, 0.56 + Math.sin(t * 0.55) * 0.09, -0.08);
  rig.leftHip.rotation.x = -1.28;
  rig.rightHip.rotation.x = -1.28;
  rig.leftKnee.rotation.x = 1.2;
  rig.rightKnee.rotation.x = 1.2;
  rig.leftShoulder.rotation.set(-0.4, 0, 0.1);
  rig.rightShoulder.rotation.set(-0.98, 0.35, -0.25);
  rig.rightElbow.rotation.x = -1.3;
}
