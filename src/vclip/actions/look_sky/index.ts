import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyLookSky(rig: VClipCharacterRig, t: number, _beat: number): void {
  const breath = Math.sin(t * 2.1);
  rig.hips.position.y = 0.88;
  rig.spine.rotation.x = -0.14 + breath * 0.025;
  rig.head.rotation.x = -0.46 + Math.sin(t * 0.85) * 0.04;
  rig.head.rotation.y = Math.sin(t * 0.42) * 0.16;
  rig.leftShoulder.rotation.set(0.08, 0, 0.18);
  rig.rightShoulder.rotation.set(-0.22, 0, -0.22);
  rig.rightElbow.rotation.x = -0.58;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.36;
}
