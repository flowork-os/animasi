import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Looping calm duo pose: side-by-side leaning elbows on a city lookout railing.
 */
export function applyDuoRailLean(
  rig: VClipCharacterRig, t: number, _beat: number, phase = 0,
): void {
  const sway = Math.sin(t * 1.15 + phase);
  rig.hips.position.y = 0.86 + sway * 0.008;
  rig.spine.rotation.set(0.24, Math.sin(t * 0.6 + phase) * 0.08, 0);
  rig.head.rotation.set(-0.14, Math.sin(t * 0.5 + phase) * 0.16, 0);
  rig.leftShoulder.rotation.set(-0.98, 0.16, 0.16);
  rig.rightShoulder.rotation.set(-0.98, -0.16, -0.16);
  rig.leftElbow.rotation.x = -0.68;
  rig.rightElbow.rotation.x = -0.68;
}
