import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Putar Piringan Hitam Vinyl.
 */
export function applyPlayVinyl(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const set = Math.min(1, Math.max(0, (lt - 0.25) / 1.15));
  const sway = Math.min(1, Math.max(0, (lt - 1.5) / 0.8));
  rig.spine.rotation.set(0.16 * (1 - sway), Math.sin(t * 1.5) * 0.08 * sway, Math.sin(t * 1.1) * 0.04 * sway);
  rig.rightShoulder.rotation.set(-1.02 * (1 - sway * 0.65), -0.16, -0.12);
  rig.rightElbow.rotation.x = -0.42 * set;
  rig.head.rotation.x = 0.2 * (1 - sway) + Math.sin(t * 1.5) * 0.05 * sway;
}
