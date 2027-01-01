import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Quiet pier contemplation loop: leans gently against the breeze gazing out across the water.
 */
export function applyStandPier(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const sway = Math.sin(t * 0.85) * 0.03;
  rig.hips.position.y = 0.88 + Math.sin(t * 1.3) * 0.008;
  rig.spine.rotation.set(0.08, sway, sway * 0.5);
  rig.head.rotation.set(0.06 + Math.sin(t * 0.6) * 0.03, Math.sin(t * 0.45) * 0.14, 0);
  rig.leftShoulder.rotation.set(-0.42, 0.16, 0.16);
  rig.leftElbow.rotation.x = -0.46;
  rig.rightShoulder.rotation.set(-0.42, -0.16, -0.16);
  rig.rightElbow.rotation.x = -0.46;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.22 + Math.sin(t * 1.9) * 0.08;
}
