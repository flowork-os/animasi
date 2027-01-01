import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Calm hopeful outro loop: stands tall with lifted chin and gentle breeze breathing.
 */
export function applySmileAhead(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const breathe = Math.sin(t * 1.45);
  rig.hips.position.y = 0.88 + breathe * 0.012;
  rig.spine.rotation.set(-0.06 + breathe * 0.02, Math.sin(t * 0.55) * 0.06, 0);
  rig.head.rotation.set(-0.12 + breathe * 0.02, Math.sin(t * 0.48) * 0.08, 0);
  rig.leftShoulder.rotation.set(-0.04, 0, 0.22 + breathe * 0.04);
  rig.rightShoulder.rotation.set(-0.04, 0, -0.22 - breathe * 0.04);
  rig.leftElbow.rotation.x = -0.18; rig.rightElbow.rotation.x = -0.18;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.26 + Math.sin(t * 2.1) * 0.08;
}
