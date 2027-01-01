import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyWriteLetter(rig: VClipCharacterRig, t: number, _beat: number): void {
  const breath = Math.sin(t * 2.0);
  const scratch = Math.sin(t * 8.4) * 0.055;
  const lineSweep = Math.sin(t * 1.45) * 0.11;
  rig.hips.position.set(0, 0.48, 0);
  rig.spine.rotation.x = 0.28 + breath * 0.018;
  rig.head.rotation.x = 0.36 + Math.sin(t * 0.9) * 0.03;
  rig.head.rotation.y = lineSweep * 0.6;
  rig.leftHip.rotation.set(-1.48, 0.06, 0);
  rig.rightHip.rotation.set(-1.48, -0.06, 0);
  rig.leftKnee.rotation.x = 1.5;
  rig.rightKnee.rotation.x = 1.5;
  rig.leftShoulder.rotation.set(-0.78, 0.18, 0.12);
  rig.leftElbow.rotation.x = -0.86;
  rig.rightShoulder.rotation.set(-0.82, -0.14 + lineSweep, -0.1);
  rig.rightElbow.rotation.x = -0.92 + scratch;
}
