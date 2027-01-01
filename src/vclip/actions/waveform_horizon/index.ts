import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Waveform 3D Cakrawala.
 */
export function applyWaveformHorizon(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  rig.hips.position.y = 0.88;
  rig.spine.rotation.set(-0.06, Math.sin(t * 0.7) * 0.08, 0);
  rig.head.rotation.set(-0.16, Math.sin(t * 0.65) * 0.2, 0);
  rig.leftShoulder.rotation.set(-0.14, 0, 0.18); rig.rightShoulder.rotation.set(-0.14, 0, -0.18);
}
