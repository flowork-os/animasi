import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot birthday wish: leans toward glowing cake candles (0.5..1.5s), blows them out ONCE,
 * then rises smiling happily with gentle clapping sway.
 */
export function applyDuoBirthday(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const lean = Math.min(1, Math.max(0, (lt - 0.5) / 0.85)) * (1 - Math.min(1, Math.max(0, (lt - 1.95) / 0.7)));
  const cheer = Math.min(1, Math.max(0, (lt - 2.05) / 0.6));
  const clap = Math.sin(t * 7.2 + phaseOffset) * 0.14 * cheer;
  rig.hips.position.y = 0.88 + Math.sin(t * 2.1) * 0.009;
  rig.spine.rotation.x = 0.28 * lean - 0.04 * cheer;
  rig.head.rotation.x = 0.2 * lean - 0.08 * cheer;
  rig.leftShoulder.rotation.set(-0.55 - 0.35 * cheer, 0.24, 0.18 + clap);
  rig.rightShoulder.rotation.set(-0.55 - 0.35 * cheer, -0.24, -0.18 - clap);
  rig.leftElbow.rotation.x = -0.82;
  rig.rightElbow.rotation.x = -0.82;
}
