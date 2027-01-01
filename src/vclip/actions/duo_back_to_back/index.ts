import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoBackToBack(rig: VClipCharacterRig, t: number): void {
  const breath = Math.sin(t * 1.9);
  rig.hips.position.set(0, 0.48, 0);
  rig.spine.rotation.x = 0.22 + breath * 0.02;
  rig.head.rotation.x = 0.24 + Math.sin(t * 0.7) * 0.03;
  rig.head.rotation.z = -0.06;
  rig.leftHip.rotation.set(-1.48, 0.08, 0);
  rig.rightHip.rotation.set(-1.48, -0.08, 0);
  rig.leftKnee.rotation.x = 1.5;
  rig.rightKnee.rotation.x = 1.5;
  rig.leftShoulder.rotation.set(-0.52, 0.35, 0.1);
  rig.rightShoulder.rotation.set(-0.52, -0.35, -0.1);
  rig.leftElbow.rotation.x = -1.18;
  rig.rightElbow.rotation.x = -1.18;
}
