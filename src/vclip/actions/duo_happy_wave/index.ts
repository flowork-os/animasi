import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Cheerful laughing goodbye/greeting wave with bright shoulder bounce and wide arm wave.
 */
export function applyDuoHappyWave(
  rig: VClipCharacterRig, t: number, beat: number, phaseOffset: number,
): void {
  const wave = Math.sin(t * 6.8 + phaseOffset);
  const bounce = Math.abs(Math.sin(t * 3.4 + phaseOffset));
  rig.hips.position.y = 0.88 + bounce * 0.035 + beat * 0.01;
  rig.spine.rotation.z = Math.sin(t * 3.4 + phaseOffset) * 0.06;
  rig.head.rotation.x = -0.06;
  rig.head.rotation.z = Math.sin(t * 3.4 + phaseOffset) * 0.08;
  rig.rightShoulder.rotation.set(-2.15, -0.1, -0.52 + wave * 0.34);
  rig.rightElbow.rotation.x = -0.35;
  rig.leftShoulder.rotation.set(-0.24, 0.14, 0.22);
  rig.leftElbow.rotation.x = -0.28;
}
