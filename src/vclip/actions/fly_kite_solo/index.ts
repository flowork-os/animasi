import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Terbangkan Layang Sendiri.
 */
export function applyFlyKiteSolo(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 1.6) * 0.015;
  rig.spine.rotation.x = -0.06; rig.head.rotation.set(-0.36, Math.sin(t * 0.7) * 0.18, 0);
  rig.rightShoulder.rotation.set(-1.62 + Math.sin(t * 2.1) * 0.14, -0.12, -0.14); rig.rightElbow.rotation.x = -0.3;
  rig.leftShoulder.rotation.set(-1.18, 0.12, 0.14); rig.leftElbow.rotation.x = -0.45;
}
