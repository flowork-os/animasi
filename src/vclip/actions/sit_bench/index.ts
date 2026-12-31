import type { VClipCharacterRig } from '../../characters/index.ts';

export function applySitBench(rig: VClipCharacterRig, t: number, _beat: number): void {
  const breath = Math.sin(t * 2.1);
  rig.hips.position.set(0, 0.48, 0);
  rig.spine.rotation.x = -0.06 + breath * 0.025;
  rig.head.rotation.y = Math.sin(t * 0.55) * 0.22;
  rig.head.rotation.x = 0.04 + Math.sin(t * 0.8) * 0.05;
  rig.leftHip.rotation.set(-1.46, 0.06, 0);
  rig.rightHip.rotation.set(-1.46, -0.06, 0);
  rig.leftKnee.rotation.x = 1.48;
  rig.rightKnee.rotation.x = 1.48;
  rig.leftShoulder.rotation.set(-0.35, 0, 0.14);
  rig.rightShoulder.rotation.set(-0.35, 0, -0.14);
  rig.leftElbow.rotation.x = -0.62;
  rig.rightElbow.rotation.x = -0.62;
}
