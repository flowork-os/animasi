import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Peaceful side-by-side horizon gaze leaning gently inward with calm synchronized breathing.
 */
export function applyDuoWatchSunset(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const side = phaseOffset > 0.5 ? 1 : -1;
  const breath = Math.sin(t * 1.45);
  rig.hips.position.y = 0.875 + breath * 0.007;
  rig.spine.rotation.x = -0.04;
  rig.spine.rotation.z = side * 0.065;
  rig.head.rotation.x = -0.14;
  rig.head.rotation.z = side * 0.05;
  rig.leftShoulder.rotation.set(-0.08, 0.04, 0.1);
  rig.rightShoulder.rotation.set(-0.08, -0.04, -0.1);
  rig.leftElbow.rotation.x = -0.18;
  rig.rightElbow.rotation.x = -0.18;
}
