import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyReadLetter(rig: VClipCharacterRig, t: number, _beat: number): void {
  const sway = Math.sin(t * 1.15);
  const breath = Math.sin(t * 2.1);
  rig.hips.position.y = 0.875 + breath * 0.008;
  rig.spine.rotation.x = 0.1 + breath * 0.02;
  rig.spine.rotation.y = sway * 0.05;
  rig.head.rotation.x = 0.34 + Math.sin(t * 0.7) * 0.035;
  rig.head.rotation.z = 0.06 * sway;
  rig.leftShoulder.rotation.set(-0.98, 0.24, 0.16);
  rig.leftElbow.rotation.x = -0.92;
  rig.rightShoulder.rotation.set(-0.96, -0.22, -0.16);
  rig.rightElbow.rotation.x = -0.88 + Math.sin(t * 1.9) * 0.03;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.22;
}
