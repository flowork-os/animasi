import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: DJ Booth & Turntable.
 */
export function applyDjBoothDrop(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const bob = Math.sin(t * 6.0) * (0.04 + beat * 0.06);
  rig.hips.position.y = 0.86 - Math.abs(bob) * 0.5;
  rig.spine.rotation.set(0.14 + bob * 0.4, Math.sin(t * 2.2) * 0.1, 0);
  rig.head.rotation.set(0.16 + Math.sin(t * 6.0) * 0.12, Math.sin(t * 1.8) * 0.15, 0);
  rig.leftShoulder.rotation.set(-0.85, 0.18, 0.2); rig.leftElbow.rotation.x = -0.78;
  rig.rightShoulder.rotation.set(-1.95 - beat * 0.45, -0.1, -0.26); rig.rightElbow.rotation.x = -0.25;
}
