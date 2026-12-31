import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyWalkNormal(rig: VClipCharacterRig, t: number, _beat: number): void {
  const cyc = t * 4.4;
  const swing = Math.sin(cyc);
  const breath = Math.sin(t * 2.1);
  rig.hips.position.y = 0.88 + Math.abs(Math.cos(cyc)) * 0.032;
  rig.spine.rotation.x = 0.05;
  rig.spine.rotation.y = -swing * 0.09;
  rig.head.rotation.x = -0.03 + breath * 0.025;
  rig.leftHip.rotation.x = swing * 0.48;
  rig.rightHip.rotation.x = -swing * 0.48;
  rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.5) * 0.52);
  rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.5) * 0.52);
  rig.leftShoulder.rotation.x = -swing * 0.36;
  rig.rightShoulder.rotation.x = swing * 0.36;
  rig.leftElbow.rotation.x = -0.22;
  rig.rightElbow.rotation.x = -0.22;
  if (rig.hairTail) rig.hairTail.rotation.z = Math.sin(cyc) * 0.14;
}
