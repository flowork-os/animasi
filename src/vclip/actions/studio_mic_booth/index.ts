import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Studio Rekaman VU Meter.
 */
export function applyStudioMicBooth(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const v = Math.min(1, Math.max(0, vocal));
  rig.hips.position.y = 0.88;
  rig.spine.rotation.set(0.05 - v * 0.08, Math.sin(t * 1.3) * 0.08, 0);
  rig.head.rotation.set(-0.04 - v * 0.1, Math.sin(t * 1.1) * 0.1, 0);
  rig.leftShoulder.rotation.set(-0.55, 0.22, 0.22); rig.leftElbow.rotation.x = -0.82;
  rig.rightShoulder.rotation.set(-0.62 - v * 0.16, -0.18, -0.18); rig.rightElbow.rotation.x = -0.9;
}
