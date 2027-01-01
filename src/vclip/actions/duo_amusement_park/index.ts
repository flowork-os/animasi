import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Ferris wheel wonder loop: both gaze cheerfully up at the spinning lights with light waving.
 */
export function applyDuoAmusementPark(
  rig: VClipCharacterRig, t: number, beatPulse01: number, phaseOffset: number,
): void {
  const wave = Math.sin(t * 3.8 + phaseOffset) * 0.25;
  rig.hips.position.y = 0.88 + Math.abs(Math.sin(t * 2.6)) * 0.03 + beatPulse01 * 0.02;
  rig.spine.rotation.set(-0.08, Math.sin(t * 1.1) * 0.08, 0);
  rig.head.rotation.set(-0.34 + Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.7 + phaseOffset) * 0.16, 0);
  const girl = phaseOffset < 0.5;
  if (girl) {
    rig.rightShoulder.rotation.set(-2.15, -0.15, -0.35 + wave);
    rig.rightElbow.rotation.x = -0.35;
    rig.leftShoulder.rotation.set(-0.22, 0.16, 0.22);
    rig.leftElbow.rotation.x = -0.45;
  } else {
    rig.leftShoulder.rotation.set(-1.95, 0.15, 0.35 - wave);
    rig.leftElbow.rotation.x = -0.35;
    rig.rightShoulder.rotation.set(-0.18, -0.16, -0.2);
    rig.rightElbow.rotation.x = -0.42;
  }
}
