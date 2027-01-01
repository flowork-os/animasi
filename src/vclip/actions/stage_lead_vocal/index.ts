import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Vokalis Panggung Besar.
 */
export function applyStageLeadVocal(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const v = Math.min(1, Math.max(0, vocal));
  rig.hips.position.y = 0.88 - beat * 0.025;
  rig.spine.rotation.set(-0.1 - v * 0.08, Math.sin(t * 1.8) * 0.14, 0);
  rig.head.rotation.set(-0.12 - v * 0.1, Math.sin(t * 1.4) * 0.16, 0);
  rig.rightShoulder.rotation.set(-1.12 - v * 0.18, -0.2, -0.14); rig.rightElbow.rotation.x = -0.92;
  rig.leftShoulder.rotation.set(-0.75 - beat * 0.5, 0.25, 0.55);
}
