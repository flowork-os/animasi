import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Seduh Kopi Pour-Over.
 */
export function applyBrewPourover(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const p = Math.sin(t * 1.6);
  rig.spine.rotation.x = 0.16; rig.head.rotation.x = 0.24;
  rig.rightShoulder.rotation.set(-1.02 + p * 0.06, -0.12, -0.14 + Math.cos(t * 1.6) * 0.06);
  rig.rightElbow.rotation.x = -0.58;
  rig.leftShoulder.rotation.set(-0.68, 0.16, 0.16);
}
