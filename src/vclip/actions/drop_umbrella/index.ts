import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDropUmbrella(rig: VClipCharacterRig, t: number, _beat: number): void {
  const drop = Math.min(1, (t * 0.42) % 1.4);
  const letGo = Math.min(1, Math.max(0, (drop - 0.25) / 0.35));
  const breath = Math.sin(t * 2.4);
  rig.hips.position.y = 0.875 - letGo * 0.04;
  rig.spine.rotation.x = 0.14 + letGo * 0.12 + breath * 0.02;
  rig.head.rotation.x = -0.05 + letGo * 0.34;
  rig.head.rotation.z = -0.08 * letGo;
  rig.leftShoulder.rotation.set(0.05, 0, 0.16);
  rig.leftElbow.rotation.x = -0.18;
  rig.rightShoulder.rotation.set(-1.12 + letGo * 1.15, 0, -0.22 - letGo * 0.1);
  rig.rightElbow.rotation.x = -0.85 + letGo * 0.72;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.32 + letGo * 0.16;
}
