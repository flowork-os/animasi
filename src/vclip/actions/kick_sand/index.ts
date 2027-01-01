import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Gentle shoreline sand kick loop: looks down shyly while brushing sand with the right boot.
 */
export function applyKickSand(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const kick = Math.sin(t * 1.85);
  rig.hips.position.y = 0.88 + Math.sin(t * 1.85) * 0.01;
  rig.spine.rotation.set(0.14, -kick * 0.04, 0.02);
  rig.head.rotation.set(0.32, Math.sin(t * 0.9) * 0.08, 0);
  rig.rightHip.rotation.x = -0.12 - Math.max(0, kick) * 0.36;
  rig.rightKnee.rotation.x = 0.16 + Math.max(0, kick) * 0.24;
  rig.leftHip.rotation.x = 0.04;
  rig.leftShoulder.rotation.set(0.08, 0.18, 0.12);
  rig.rightShoulder.rotation.set(0.08, -0.18, -0.12);
  rig.leftElbow.rotation.x = -0.45; rig.rightElbow.rotation.x = -0.45;
}
