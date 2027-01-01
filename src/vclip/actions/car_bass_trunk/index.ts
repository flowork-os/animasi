import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Bagasi Mobil Subwoofer.
 */
export function applyCarBassTrunk(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const nod = Math.sin(t * 6.0) * (0.06 + beat * 0.1);
  rig.hips.position.y = 0.87;
  rig.spine.rotation.set(-0.06, -0.22, 0.05);
  rig.head.rotation.set(nod, 0.28, 0.05);
  rig.leftShoulder.rotation.set(-0.45, 0.25, 0.2); rig.leftElbow.rotation.x = -0.9;
  rig.rightShoulder.rotation.set(-0.35, -0.22, -0.2); rig.rightElbow.rotation.x = -0.75;
}
