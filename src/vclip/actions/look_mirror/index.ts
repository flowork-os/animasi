import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Quiet mirror reflection loop: stands still gazing into mirror with one hand resting lightly on glass.
 */
export function applyLookMirror(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const breath = Math.sin(t * 1.9);
  rig.hips.position.y = 0.875 + breath * 0.008;
  rig.spine.rotation.x = 0.08;
  rig.head.rotation.x = 0.04 + breath * 0.02;
  rig.head.rotation.z = Math.sin(t * 0.7) * 0.05;
  rig.rightShoulder.rotation.set(-1.18, -0.1, -0.12);
  rig.rightElbow.rotation.x = -0.42;
  rig.leftShoulder.rotation.set(-0.14, 0.06, 0.12);
  rig.leftElbow.rotation.x = -0.22;
}
