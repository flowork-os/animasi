import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Nonton Konser Sendiri.
 */
export function applyConcertCrowdSolo(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const hop = Math.abs(Math.sin(t * 6.0)) * (0.05 + beat * 0.08);
  rig.hips.position.y = 0.88 + hop;
  rig.head.rotation.set(-0.24, Math.sin(t * 1.5) * 0.14, 0);
  rig.rightShoulder.rotation.set(-2.35 - Math.sin(t * 6.0) * 0.18, -0.1, -0.25);
  rig.leftShoulder.rotation.set(-1.65, 0.15, 0.35);
}
