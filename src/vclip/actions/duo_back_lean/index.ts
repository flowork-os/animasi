import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Bersandar Punggung Kompak.
 */
export function applyDuoBackLean(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 1.6) * 0.012;
  rig.spine.rotation.x = -0.12;
  rig.leftShoulder.rotation.set(-0.32, 0.24, 0.34); rig.leftElbow.rotation.x = -1.15;
  rig.rightShoulder.rotation.set(-0.32, -0.24, -0.34); rig.rightElbow.rotation.x = -1.15;
  rig.head.rotation.y = Math.sin(t * 0.7) * 0.12;
}
