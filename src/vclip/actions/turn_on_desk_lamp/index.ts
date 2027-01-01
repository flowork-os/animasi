import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot action: reaches forward to click desk lamp ON once (0.3..1.0s),
 * then settles gently watching the warm amber glow spread.
 */
export function applyTurnOnDeskLamp(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const reach = Math.min(1, Math.max(0, (lt - 0.25) / 0.55));
  const retract = Math.min(1, Math.max(0, (lt - 1.0) / 0.65));
  const k = reach * (1 - retract * 0.72);
  rig.hips.position.y = 0.88 + Math.sin(t * 1.4) * 0.008;
  rig.spine.rotation.x = 0.1 * k;
  rig.head.rotation.x = 0.14 - Math.sin(t * 0.8) * 0.02;
  rig.rightShoulder.rotation.set(-1.15 * k - 0.18, -0.18, -0.14);
  rig.rightElbow.rotation.x = -0.35 - retract * 0.2;
  rig.leftShoulder.rotation.set(-0.22, 0.12, 0.14);
}
