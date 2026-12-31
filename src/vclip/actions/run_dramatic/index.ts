import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyRunDramatic(rig: VClipCharacterRig, t: number, _beat: number): void {
  const cyc = t * 7.8;
  const swing = Math.sin(cyc);
  rig.hips.position.y = 0.9 + Math.abs(Math.cos(cyc)) * 0.075;
  rig.spine.rotation.x = 0.26;
  rig.spine.rotation.y = -swing * 0.16;
  rig.head.rotation.x = -0.14;
  rig.leftHip.rotation.x = swing * 0.82;
  rig.rightHip.rotation.x = -swing * 0.82;
  rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.6) * 1.05);
  rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.6) * 1.05);
  rig.leftShoulder.rotation.x = -swing * 0.75;
  rig.rightShoulder.rotation.x = swing * 0.75;
  rig.leftElbow.rotation.x = -1.05;
  rig.rightElbow.rotation.x = -1.05;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.58 + Math.abs(swing) * 0.25;
}
