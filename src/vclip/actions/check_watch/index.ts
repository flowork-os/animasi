import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Waiting loop: glances down at wristwatch on left wrist, then scans gently down the road.
 */
export function applyCheckWatch(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const glance = 0.5 + 0.5 * Math.sin(t * 1.15);
  rig.hips.position.y = 0.875 + Math.sin(t * 1.8) * 0.008;
  rig.spine.rotation.x = 0.06 * glance;
  rig.head.rotation.x = 0.24 * glance;
  rig.head.rotation.y = (1 - glance) * Math.sin(t * 0.8) * 0.35;
  rig.leftShoulder.rotation.set(-0.96, 0.32, 0.18);
  rig.leftElbow.rotation.x = -1.16;
  rig.rightShoulder.rotation.set(-0.18, -0.06, -0.14);
  rig.rightElbow.rotation.x = -0.25;
  rig.rightKnee.rotation.x = Math.max(0, Math.sin(t * 4.2)) * 0.08;
}
