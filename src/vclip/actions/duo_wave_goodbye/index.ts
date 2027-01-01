import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoWaveGoodbye(rig: VClipCharacterRig, t: number): void {
  const wave = Math.sin(t * 4.8) * 0.28;
  const breath = Math.sin(t * 2.0);
  rig.hips.position.y = 0.88 + breath * 0.008;
  rig.spine.rotation.x = -0.04;
  rig.head.rotation.x = -0.02 + Math.sin(t * 0.9) * 0.03;
  rig.head.rotation.z = 0.05;
  rig.leftShoulder.rotation.set(0.04, 0, 0.14);
  rig.rightShoulder.rotation.set(-0.35, 0, -2.35 + wave);
  rig.rightElbow.rotation.x = -0.25 - Math.abs(wave) * 0.4;
}
