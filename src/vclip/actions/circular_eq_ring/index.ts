import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Cincin EQ 360°.
 */
export function applyCircularEqRing(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  rig.hips.position.y = 0.88;
  rig.spine.rotation.set(-0.08 - beat * 0.06, Math.sin(t * 1.1) * 0.22, 0);
  rig.head.rotation.set(-0.18 - beat * 0.05, Math.sin(t * 0.8) * 0.28, 0);
  rig.leftShoulder.rotation.set(-0.35, 0.12, 0.48 + beat * 0.18);
  rig.rightShoulder.rotation.set(-0.35, -0.12, -0.48 - beat * 0.18);
}
