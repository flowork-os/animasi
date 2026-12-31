import type { VClipCharacterRig } from '../../characters/index.ts';

export function applySitThink(rig: VClipCharacterRig, t: number, _beat: number): void {
  const breath = Math.sin(t * 2.1);
  rig.hips.position.set(0, 0.48, 0);
  rig.spine.rotation.x = 0.34 + breath * 0.02;
  rig.head.rotation.x = 0.28 + Math.sin(t * 0.65) * 0.04;
  rig.head.rotation.z = -0.09;
  rig.leftHip.rotation.set(-1.48, 0.08, 0);
  rig.rightHip.rotation.set(-1.48, -0.08, 0);
  rig.leftKnee.rotation.x = 1.5;
  rig.rightKnee.rotation.x = 1.5;
  rig.leftShoulder.rotation.set(-0.62, 0.1, 0.08);
  rig.leftElbow.rotation.x = -0.65;
  rig.rightShoulder.rotation.set(-1.15, -0.18, -0.12);
  rig.rightElbow.rotation.x = -1.32;
}
