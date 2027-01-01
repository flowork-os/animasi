import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot intro action: pushes a garden/alley gate open once (0.25..1.4s),
 * then pauses looking outward without looping back.
 */
export function applyOpenGate(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const push = Math.min(1, Math.max(0, (lt - 0.25) / 1.15));
  const settle = Math.min(1, Math.max(0, (lt - 1.5) / 0.8));
  rig.hips.position.y = 0.88 + Math.sin(t * 1.4) * 0.008;
  rig.spine.rotation.x = 0.08 * push * (1 - settle * 0.65);
  rig.head.rotation.x = -0.06 * push + Math.sin(t * 0.8) * 0.025;
  rig.rightShoulder.rotation.set(-1.12 * (1 - settle * 0.52), -0.18 - push * 0.35, -0.14);
  rig.rightElbow.rotation.x = -0.28 - settle * 0.2;
  rig.leftShoulder.rotation.set(-0.35 * (1 - settle * 0.4), 0.12, 0.14);
}
