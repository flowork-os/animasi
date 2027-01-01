import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Calm sitting companion pose: seated quietly shoulder-to-shoulder on the bench with gentle breathing.
 */
export function applyDuoQuietBench(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const side = phaseOffset > 0.5 ? 1 : -1;
  const breath = Math.sin(t * 1.4 + phaseOffset * 0.4);
  rig.hips.position.y = 0.50;
  rig.spine.rotation.x = 0.12 + breath * 0.015;
  rig.spine.rotation.z = side * 0.055;
  rig.head.rotation.x = 0.08;
  rig.head.rotation.z = side * 0.06;
  rig.leftHip.rotation.x = -1.48; rig.rightHip.rotation.x = -1.48;
  rig.leftKnee.rotation.x = 1.48; rig.rightKnee.rotation.x = 1.48;
  rig.leftShoulder.rotation.set(-0.36, 0.18, 0.12);
  rig.rightShoulder.rotation.set(-0.36, -0.18, -0.12);
  rig.leftElbow.rotation.x = -0.68; rig.rightElbow.rotation.x = -0.68;
}
