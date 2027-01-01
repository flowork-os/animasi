import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Rooftop DJ Malam.
 */
export function applyRooftopDjSession(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const bob = Math.sin(t * 5.6) * (0.04 + beat * 0.06);
  rig.hips.position.y = 0.86 - Math.abs(bob) * 0.45;
  rig.spine.rotation.set(0.12, Math.sin(t * 2.0) * 0.14, 0);
  rig.head.rotation.set(0.1 + bob * 0.8, Math.sin(t * 1.5) * 0.18, 0);
  rig.leftShoulder.rotation.set(-0.82, 0.16, 0.2); rig.leftElbow.rotation.x = -0.78;
  rig.rightShoulder.rotation.set(-1.35 - beat * 0.45, -0.12, -0.28); rig.rightElbow.rotation.x = -0.45;
}
