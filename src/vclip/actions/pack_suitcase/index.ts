import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyPackSuitcase(rig: VClipCharacterRig, t: number, _beat: number): void {
  const cyc = Math.sin(t * 1.65);
  const crouch = 0.5 + 0.5 * Math.cos(t * 0.85);
  rig.hips.position.y = 0.86 - crouch * 0.24;
  rig.spine.rotation.x = 0.36 + crouch * 0.24;
  rig.head.rotation.x = 0.32 + Math.sin(t * 0.9) * 0.05;
  rig.head.rotation.y = cyc * 0.12;
  rig.leftHip.rotation.x = -0.52 * crouch;
  rig.rightHip.rotation.x = -0.44 * crouch;
  rig.leftKnee.rotation.x = 0.82 * crouch;
  rig.rightKnee.rotation.x = 0.72 * crouch;
  rig.leftShoulder.rotation.set(-0.78 - cyc * 0.24, 0.2, 0.14);
  rig.rightShoulder.rotation.set(-0.78 + cyc * 0.24, -0.2, -0.14);
  rig.leftElbow.rotation.x = -0.58;
  rig.rightElbow.rotation.x = -0.58;
}
