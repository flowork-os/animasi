import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Duet Sorot Panggung.
 */
export function applyDuoStageSpotlight(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const v = Math.min(1, Math.max(0, vocal));
  rig.hips.position.y = 0.88;
  rig.spine.rotation.set(-0.06, Math.sin(t * 1.2) * 0.1, 0);
  rig.head.rotation.set(-0.1 - v * 0.08, Math.sin(t * 1.1) * 0.14, 0);
  rig.rightShoulder.rotation.set(-1.05, -0.16, -0.12); rig.rightElbow.rotation.x = -0.88;
  rig.leftShoulder.rotation.set(-0.32 - beat * 0.25, 0.12, 0.22);
}
