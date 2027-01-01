import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyStretchSunrise(rig: VClipCharacterRig, t: number, beat: number): void {
  const breathe = 0.5 + 0.5 * Math.sin(t * 1.4);
  rig.hips.position.y = 0.885 + breathe * 0.02 + beat * 0.01;
  rig.spine.rotation.x = -0.16 - breathe * 0.08;
  rig.head.rotation.x = -0.34 - breathe * 0.08;
  rig.head.rotation.y = Math.sin(t * 0.55) * 0.14;
  rig.leftShoulder.rotation.set(-0.28, -0.12, 1.32 + breathe * 0.16);
  rig.rightShoulder.rotation.set(-0.28, 0.12, -1.32 - breathe * 0.16);
  rig.leftElbow.rotation.x = -0.18;
  rig.rightElbow.rotation.x = -0.18;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.42 + breathe * 0.12;
  if (rig.coatTail) rig.coatTail.rotation.x = 0.24;
}
