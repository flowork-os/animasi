import type { VClipCharacterRig } from '../../characters/index.ts';

export function applySwaySing(rig: VClipCharacterRig, t: number, beat: number): void {
  const sway = Math.sin(t * 2.15);
  rig.hips.position.y = 0.87 + beat * 0.032;
  rig.hips.rotation.z = sway * 0.05;
  rig.spine.rotation.z = sway * 0.08;
  rig.spine.rotation.x = -0.04 + beat * 0.06;
  rig.head.rotation.x = -0.12 - beat * 0.08;
  rig.head.rotation.y = Math.sin(t * 1.1) * 0.2;
  rig.leftShoulder.rotation.set(-0.32 + sway * 0.18, 0, 0.2);
  rig.leftElbow.rotation.x = -0.78;
  rig.rightShoulder.rotation.set(-0.76 - beat * 0.22, -0.15, -0.24);
  rig.rightElbow.rotation.x = -1.05;
  rig.leftHip.rotation.x = -0.08;
  rig.rightHip.rotation.x = 0.08;
  if (rig.hairTail) rig.hairTail.rotation.z = -sway * 0.18;
}
