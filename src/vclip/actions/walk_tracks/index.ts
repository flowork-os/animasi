import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Balancing stroll down railroad tracks: slow deliberate steps with gently raised arms.
 */
export function applyWalkTracks(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const step = Math.sin(t * 2.4);
  rig.hips.position.y = 0.88 + Math.abs(step) * 0.025;
  rig.spine.rotation.set(0.06, -step * 0.06, Math.sin(t * 1.2) * 0.05);
  rig.head.rotation.set(0.14, Math.sin(t * 0.7) * 0.12, 0);
  rig.leftHip.rotation.x = step * 0.34; rig.rightHip.rotation.x = -step * 0.34;
  rig.leftKnee.rotation.x = Math.max(0, -step * 0.32); rig.rightKnee.rotation.x = Math.max(0, step * 0.32);
  rig.leftShoulder.rotation.set(-0.08, 0, 0.42 + Math.sin(t * 1.2) * 0.08);
  rig.rightShoulder.rotation.set(-0.08, 0, -0.42 - Math.sin(t * 1.2) * 0.08);
  rig.leftElbow.rotation.x = -0.18; rig.rightElbow.rotation.x = -0.18;
}
