import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot action: crouches once to tie shoelaces (0.2..1.7s), then rises ready to move.
 */
export function applyTieShoelaces(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const down = Math.min(1, Math.max(0, (lt - 0.15) / 0.55));
  const up = Math.min(1, Math.max(0, (lt - 1.75) / 0.65));
  const k = down * (1 - up);
  rig.hips.position.y = 0.88 - k * 0.28;
  rig.spine.rotation.x = 0.62 * k;
  rig.head.rotation.x = 0.35 * k - (1 - k) * 0.04;
  rig.leftHip.rotation.x = -0.95 * k;
  rig.leftKnee.rotation.x = 1.15 * k;
  rig.rightHip.rotation.x = -0.45 * k;
  rig.rightKnee.rotation.x = 0.55 * k;
  const f = Math.sin(t * 7.5) * 0.08 * k;
  rig.leftShoulder.rotation.set(-0.92 * k + f, 0.2 * k, 0.14);
  rig.rightShoulder.rotation.set(-0.92 * k - f, -0.2 * k, -0.14);
}
