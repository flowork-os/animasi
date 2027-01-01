import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot stone throw: winds up right arm (0..0.7s), throws forward once (0.7..1.05s),
 * then relaxes arm watching the water ripples spread.
 */
export function applyThrowStone(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const wind = lt < 0.7 ? Math.sin((lt / 0.7) * Math.PI * 0.5) : lt < 1.05 ? 1 - (lt - 0.7) / 0.35 : 0;
  const follow = lt < 0.7 ? 0 : lt < 1.05 ? (lt - 0.7) / 0.35 : Math.max(0, 1 - (lt - 1.05) / 1.2);
  const watch = lt < 1.2 ? 0 : Math.min(1, (lt - 1.2) / 0.8);
  rig.hips.position.y = 0.875 + Math.sin(t * 2.0) * 0.008 * watch;
  rig.spine.rotation.y = -0.35 * wind + 0.28 * follow;
  rig.spine.rotation.x = 0.08 + 0.14 * follow + 0.06 * watch;
  rig.head.rotation.x = 0.06 + 0.12 * watch;
  rig.leftShoulder.rotation.set(-0.18 - 0.25 * wind, 0.1, 0.18);
  rig.rightShoulder.rotation.set(0.95 * wind - 1.15 * follow + 0.04 * watch, -0.15 * wind, -0.22);
  rig.rightElbow.rotation.x = -0.45 * wind - 0.18 * (1 - wind);
}
