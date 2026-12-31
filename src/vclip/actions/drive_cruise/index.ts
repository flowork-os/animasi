import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDriveCruise(rig: VClipCharacterRig, t: number, beat: number): void {
  rig.hips.position.set(0, 0.44, 0);
  rig.spine.rotation.x = -0.08;
  rig.head.rotation.y = Math.sin(t * 0.65) * 0.1;
  rig.head.rotation.x = beat * -0.05;
  rig.leftHip.rotation.x = -1.28;
  rig.rightHip.rotation.x = -1.28;
  rig.leftKnee.rotation.x = 1.2;
  rig.rightKnee.rotation.x = 1.2;
  rig.leftShoulder.rotation.set(-0.88, 0.12, 0.1);
  rig.leftElbow.rotation.x = -0.62;
  rig.rightShoulder.rotation.set(-0.88, -0.12, -0.1);
  rig.rightElbow.rotation.x = -0.62;
}
