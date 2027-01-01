import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Naik Balon Udara Berdua.
 */
export function applyDuoHotAirBalloon(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.88 + Math.sin(t * 0.7) * 0.015;
  rig.spine.rotation.x = 0.08; rig.head.rotation.set(-0.14 + Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.5) * 0.28, 0);
  rig.leftShoulder.rotation.set(-0.68, 0.14, 0.12); rig.rightShoulder.rotation.set(-0.82, -0.22, -0.18);
  rig.rightElbow.rotation.x = -0.35;
}
