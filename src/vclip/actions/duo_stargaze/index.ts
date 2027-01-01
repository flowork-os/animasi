import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoStargaze(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const second = phaseOffset > 0.5;
  const breath = Math.sin(t * 1.8 + phaseOffset);
  rig.hips.position.set(0, 0.48, 0);
  rig.spine.rotation.x = -0.24 + breath * 0.02;
  rig.spine.rotation.z = second ? -0.1 : 0.1;
  rig.head.rotation.x = -0.52 + Math.sin(t * 0.7) * 0.04;
  rig.head.rotation.y = second ? -0.12 : 0.12;
  rig.leftHip.rotation.set(-1.46, 0.08, 0);
  rig.rightHip.rotation.set(-1.46, -0.08, 0);
  rig.leftKnee.rotation.x = 1.48;
  rig.rightKnee.rotation.x = 1.48;
  rig.leftShoulder.rotation.set(-0.18, 0, 0.16);
  rig.rightShoulder.rotation.set(-0.18, 0, -0.16);
  rig.leftElbow.rotation.x = -0.42;
  rig.rightElbow.rotation.x = -0.42;
}
