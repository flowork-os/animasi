import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoCinema(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const isRightSide = phaseOffset > 0.5;
  const react = Math.sin(t * 1.45 + (isRightSide ? 0.6 : 0));
  rig.hips.position.set(0, 0.48, 0);
  rig.spine.rotation.x = -0.06 + react * 0.03;
  rig.spine.rotation.z = isRightSide ? -0.08 : 0.08;
  rig.head.rotation.x = -0.1 + react * 0.03;
  rig.head.rotation.y = isRightSide ? -0.12 : 0.12;
  rig.leftHip.rotation.set(-1.48, 0.06, 0);
  rig.rightHip.rotation.set(-1.48, -0.06, 0);
  rig.leftKnee.rotation.x = 1.5;
  rig.rightKnee.rotation.x = 1.5;
  rig.leftShoulder.rotation.set(-0.62, 0.15, 0.1);
  rig.leftElbow.rotation.x = -0.82;
  rig.rightShoulder.rotation.set(-0.62, -0.15, -0.1);
  rig.rightElbow.rotation.x = -0.82;
}
