import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoCampfire(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const breath = Math.sin(t * 1.9 + phaseOffset);
  const warm = Math.sin(t * 1.3 + phaseOffset) * 0.05;
  rig.hips.position.set(0, 0.42, 0);
  rig.spine.rotation.x = 0.14 + breath * 0.02;
  rig.head.rotation.x = 0.08 + warm;
  rig.head.rotation.y = phaseOffset > 0.5 ? -0.18 : 0.18;
  rig.leftHip.rotation.set(-1.55, 0.18, 0.1);
  rig.rightHip.rotation.set(-1.55, -0.18, -0.1);
  rig.leftKnee.rotation.x = 1.65;
  rig.rightKnee.rotation.x = 1.65;
  rig.leftShoulder.rotation.set(-0.78, 0.16, 0.12);
  rig.rightShoulder.rotation.set(-0.78, -0.16, -0.12);
  rig.leftElbow.rotation.x = -0.58 + warm;
  rig.rightElbow.rotation.x = -0.58 + warm;
}
