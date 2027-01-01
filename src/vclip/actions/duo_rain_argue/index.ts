import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Bertengkar di Hujan.
 */
export function applyDuoRainArgue(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const j = Math.sin(t * 5.2 + _phase);
  rig.spine.rotation.set(0.12, j * 0.08, 0);
  rig.rightShoulder.rotation.set(-1.05 + j * 0.28, -0.16, -0.2); rig.rightElbow.rotation.x = -0.62;
  rig.leftShoulder.rotation.set(-0.85 - j * 0.22, 0.16, 0.2); rig.leftElbow.rotation.x = -0.58;
  rig.head.rotation.x = -0.04 + Math.sin(t * 4.2) * 0.05;
}
