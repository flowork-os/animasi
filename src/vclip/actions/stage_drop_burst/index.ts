import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 13 music-reactive pose: Drop Klimaks Konfeti.
 */
export function applyStageDropBurst(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const lt = Math.max(0, localSec ?? t);
  const p = Math.min(1, lt / 1.15);
  const ease = 1 - Math.pow(1 - p, 3);
  rig.hips.position.y = 0.88 - (lt < 0.35 ? 0.08 * (1 - lt / 0.35) : 0);
  rig.spine.rotation.set(-0.18 * ease, 0, 0);
  rig.head.rotation.set(-0.34 * ease, Math.sin(t * 1.2) * 0.08, 0);
  rig.leftShoulder.rotation.set(-0.2 - 1.9 * ease, 0.2, 0.25 + 0.55 * ease);
  rig.rightShoulder.rotation.set(-0.2 - 1.9 * ease, -0.2, -0.25 - 0.55 * ease);
}
