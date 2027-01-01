import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoHug(rig: VClipCharacterRig, t: number): void {
  const sway = Math.sin(t * 1.4) * 0.04;
  const breath = Math.sin(t * 2.1);
  rig.hips.position.y = 0.875 + breath * 0.008;
  rig.spine.rotation.x = 0.12 + breath * 0.015;
  rig.spine.rotation.z = sway;
  rig.head.rotation.x = 0.14;
  rig.head.rotation.z = 0.16 + sway;
  rig.leftShoulder.rotation.set(-1.05, 0.42, 0.35);
  rig.leftElbow.rotation.x = -1.1;
  rig.rightShoulder.rotation.set(-1.05, -0.42, -0.35);
  rig.rightElbow.rotation.x = -1.1;
}
