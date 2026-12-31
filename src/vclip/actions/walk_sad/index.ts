import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyWalkSad(rig: VClipCharacterRig, t: number, _beat: number): void {
  const cyc = t * 2.7;
  const swing = Math.sin(cyc);
  rig.hips.position.y = 0.86 + Math.abs(Math.cos(cyc)) * 0.018;
  rig.spine.rotation.x = 0.16;
  rig.spine.rotation.y = -swing * 0.05;
  rig.head.rotation.x = 0.28 + Math.sin(t * 1.1) * 0.04;
  rig.head.rotation.z = Math.sin(t * 0.7) * 0.06;
  rig.leftHip.rotation.x = swing * 0.3;
  rig.rightHip.rotation.x = -swing * 0.3;
  rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.4) * 0.32);
  rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.4) * 0.32);
  rig.leftShoulder.rotation.set(0.14 - swing * 0.14, 0, 0.04);
  rig.rightShoulder.rotation.set(0.14 + swing * 0.14, 0, -0.04);
  rig.leftElbow.rotation.x = -0.35;
  rig.rightElbow.rotation.x = -0.35;
}
