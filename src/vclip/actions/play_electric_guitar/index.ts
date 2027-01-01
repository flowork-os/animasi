import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Gitar Listrik & Amp.
 */
export function applyPlayElectricGuitar(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const strum = Math.sin(t * 11.5) * (0.25 + beat * 0.18);
  rig.hips.position.y = 0.86;
  rig.leftHip.rotation.z = 0.12; rig.rightHip.rotation.z = -0.12;
  rig.spine.rotation.set(0.08 + beat * 0.05, -0.2, Math.sin(t * 3.2) * 0.08);
  rig.head.rotation.set(0.12 + Math.sin(t * 5.8) * 0.1, 0.18, 0);
  rig.leftShoulder.rotation.set(-0.78, 0.42, 0.18); rig.leftElbow.rotation.x = -0.52;
  rig.rightShoulder.rotation.set(-0.62 + strum, -0.28, -0.2); rig.rightElbow.rotation.x = -0.95;
}
