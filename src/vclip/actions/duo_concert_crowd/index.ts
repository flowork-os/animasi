import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Konser Festival Berdua.
 */
export function applyDuoConcertCrowd(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const hop = Math.abs(Math.sin(t * 6.0)) * (0.05 + beat * 0.07);
  rig.hips.position.y = 0.88 + hop;
  rig.head.rotation.set(-0.22, Math.sin(t * 1.4) * 0.16, 0);
  rig.leftShoulder.rotation.set(-2.2 - Math.sin(t * 6.0) * 0.2, 0.1, 0.32);
  rig.rightShoulder.rotation.set(-2.2 + Math.sin(t * 6.0) * 0.2, -0.1, -0.32);
}
