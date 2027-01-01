import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Dinding Equalizer 3D.
 */
export function applyEqWallStage(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  rig.hips.position.y = 0.88;
  rig.spine.rotation.set(-0.08 - beat * 0.05, Math.sin(t * 0.9) * 0.1, 0);
  rig.head.rotation.set(-0.24 - beat * 0.06, Math.sin(t * 0.7) * 0.24, 0);
  rig.leftShoulder.rotation.set(-0.18, 0, 0.24); rig.rightShoulder.rotation.set(-0.18, 0, -0.24);
}
