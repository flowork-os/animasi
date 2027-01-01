import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Looping calm intro/anchor pose: stands quietly under bus shelter gazing out at rain.
 */
export function applyStandRainBusstop(
  rig: VClipCharacterRig, t: number, beatPulse01: number,
): void {
  const breathe = Math.sin(t * 1.4);
  rig.hips.position.y = 0.88 + breathe * 0.009;
  rig.spine.rotation.set(0.05 + breathe * 0.015, Math.sin(t * 0.55) * 0.06, 0);
  rig.head.rotation.set(0.06 + beatPulse01 * 0.02, Math.sin(t * 0.45) * 0.12, 0);
  rig.leftShoulder.rotation.set(0.08, 0.12, 0.12);
  rig.rightShoulder.rotation.set(-0.24, -0.18, -0.14);
  rig.leftElbow.rotation.x = -0.32;
  rig.rightElbow.rotation.x = -0.58;
}
