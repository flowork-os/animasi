import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Joget Club Berdua.
 */
export function applyDuoClubDance(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const groove = Math.sin(t * 6.0);
  rig.hips.position.y = 0.86 - Math.abs(groove) * (0.04 + beat * 0.05);
  rig.spine.rotation.set(0.05, groove * 0.22, groove * 0.07);
  rig.head.rotation.set(Math.sin(t * 6.0) * 0.08, -groove * 0.18, 0);
  rig.leftShoulder.rotation.set(-1.1 - groove * 0.35, 0.1, 0.36);
  rig.rightShoulder.rotation.set(-1.1 + groove * 0.35, -0.1, -0.36);
}
