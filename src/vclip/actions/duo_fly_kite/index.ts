import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Main Layang-Layang Berdua.
 */
export function applyDuoFlyKite(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 1.8) * 0.016;
  rig.spine.rotation.x = -0.08; rig.head.rotation.set(-0.34, Math.sin(t * 0.8) * 0.18, 0);
  rig.rightShoulder.rotation.set(-1.68 + Math.sin(t * 2.2) * 0.16, -0.1, -0.14); rig.rightElbow.rotation.x = -0.3;
  rig.leftShoulder.rotation.set(-1.22 + Math.cos(t * 2.2) * 0.14, 0.12, 0.14); rig.leftElbow.rotation.x = -0.45;
}
