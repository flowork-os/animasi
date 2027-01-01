import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Berdiri di Jembatan Malam.
 */
export function applyBridgeNightStand(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 0.8) * 0.008;
  rig.spine.rotation.x = 0.26; rig.head.rotation.set(0.18, Math.sin(t * 0.45) * 0.16, 0);
  rig.leftShoulder.rotation.set(-0.88, 0.16, 0.18); rig.leftElbow.rotation.x = -0.82;
  rig.rightShoulder.rotation.set(-0.88, -0.16, -0.18); rig.rightElbow.rotation.x = -0.82;
}
