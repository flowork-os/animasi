import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] climb_rooftop_stairs pose synced to exact rStairs dimensions
 * in `soloBatch10Props.ts`: 5 steps, riser = 0.16m, tread = 0.34m (no looping!).
 */
const STEP_COUNT = 5;
const STEP_RISE_M = 0.16;
const STEP_TREAD_M = 0.34;
const CLIMB_DURATION_SEC = 2.8;

export function applyClimbRooftopStairs(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const p = Math.min(1, lt / CLIMB_DURATION_SEC);
  const stepF = p * (STEP_COUNT - 1);
  const stepIdx = Math.floor(stepF);
  const frac = stepF - stepIdx;
  const smoothFrac = frac * frac * (3 - 2 * frac);

  // Sync hips Y & root forward Z to exact stair riser/tread geometry (root.y already includes sidewalkY)
  const groundY = STEP_RISE_M + (stepIdx + smoothFrac) * STEP_RISE_M;
  const forwardZ = (stepIdx + smoothFrac) * STEP_TREAD_M;
  rig.hips.position.y = 0.88 + groundY;
  rig.hips.position.z = 0;
  if (rig.root) rig.root.position.z = forwardZ;

  // One-shot alternating knee lift matched to each step transition
  const lift = p < 1 ? Math.sin(frac * Math.PI) : 0;
  const leftActive = stepIdx % 2 === 0;
  rig.spine.rotation.x = p < 1 ? 0.16 : 0.02;
  rig.leftHip.rotation.x = leftActive ? -lift * 0.62 : lift * 0.18;
  rig.leftKnee.rotation.x = leftActive ? lift * 0.82 : 0.06;
  rig.rightHip.rotation.x = !leftActive ? -lift * 0.62 : lift * 0.18;
  rig.rightKnee.rotation.x = !leftActive ? lift * 0.82 : 0.06;
  rig.leftShoulder.rotation.x = leftActive ? lift * 0.28 : -lift * 0.28;
  rig.rightShoulder.rotation.x = !leftActive ? lift * 0.28 : -lift * 0.28;
  rig.head.rotation.x = -0.18 * p;
}
