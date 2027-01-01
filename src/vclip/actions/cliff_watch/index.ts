import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Menatap Laut dari Tebing.
 */
export function applyCliffWatch(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 0.9) * 0.01;
  rig.spine.rotation.x = 0.12; rig.head.rotation.set(-0.08, Math.sin(t * 0.4) * 0.18, 0);
  rig.leftShoulder.rotation.set(-0.78, 0.12, 0.16); rig.rightShoulder.rotation.set(-0.78, -0.12, -0.16);
}
