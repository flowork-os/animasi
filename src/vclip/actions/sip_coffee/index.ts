import type { VClipCharacterRig } from '../../characters/index.ts';

export function applySipCoffee(rig: VClipCharacterRig, t: number, _beat: number): void {
  const sipWave = Math.max(0, Math.sin(t * 1.15 - 0.8));
  const breath = Math.sin(t * 2.0);
  rig.hips.position.set(0, 0.48, 0);
  rig.spine.rotation.x = 0.1 + breath * 0.016;
  rig.head.rotation.x = 0.08 - sipWave * 0.14;
  rig.head.rotation.y = Math.sin(t * 0.5) * 0.1;
  rig.leftHip.rotation.set(-1.48, 0.08, 0);
  rig.rightHip.rotation.set(-1.48, -0.08, 0);
  rig.leftKnee.rotation.x = 1.5;
  rig.rightKnee.rotation.x = 1.5;
  rig.leftShoulder.rotation.set(-0.56, 0.2, 0.12);
  rig.leftElbow.rotation.x = -0.64;
  rig.rightShoulder.rotation.set(-0.82 - sipWave * 0.36, -0.18, -0.1);
  rig.rightElbow.rotation.x = -0.95 - sipWave * 0.62;
}
