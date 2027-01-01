import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Berdiri di Haluan Kapal.
 */
export function applyStandBoatBow(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 1.3) * 0.018;
  rig.spine.rotation.set(-0.1, 0, Math.sin(t * 0.7) * 0.03);
  rig.head.rotation.set(-0.14, Math.sin(t * 0.5) * 0.18, 0);
  rig.leftShoulder.rotation.set(-0.65, 0.1, 0.38); rig.rightShoulder.rotation.set(-0.65, -0.1, -0.38);
}
