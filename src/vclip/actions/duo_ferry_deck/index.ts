import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Dek Kapal Feri Berdua.
 */
export function applyDuoFerryDeck(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 1.1) * 0.01;
  rig.spine.rotation.x = 0.22; rig.head.rotation.set(-0.08, Math.sin(t * 0.5) * 0.22, 0.04);
  rig.leftShoulder.rotation.set(-0.88, 0.15, 0.18); rig.leftElbow.rotation.x = -0.78;
  rig.rightShoulder.rotation.set(-0.88, -0.15, -0.18); rig.rightElbow.rotation.x = -0.78;
}
