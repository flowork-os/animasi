import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Calm looping headphone listening pose: subtle beat-synced head bob and hands resting near ears.
 */
export function applyListenHeadphones(
  rig: VClipCharacterRig, t: number, beat: number, _phase = 0, _vocal = 0,
): void {
  const sway = Math.sin(t * 1.75);
  rig.hips.position.y = 0.875 + Math.sin(t * 3.5) * 0.012 + beat * 0.012;
  rig.spine.rotation.z = sway * 0.065;
  rig.head.rotation.x = -0.06 + Math.sin(t * 3.5) * 0.08 + beat * 0.06;
  rig.head.rotation.z = -sway * 0.08;
  rig.leftShoulder.rotation.set(-1.38, 0.34, 0.38);
  rig.rightShoulder.rotation.set(-1.38, -0.34, -0.38);
  rig.leftElbow.rotation.x = -1.18;
  rig.rightElbow.rotation.x = -1.18;
  if (rig.hairTail) rig.hairTail.rotation.z = -sway * 0.14;
}
