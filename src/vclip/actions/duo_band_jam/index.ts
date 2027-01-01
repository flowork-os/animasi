import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Duet Band Mini.
 */
export function applyDuoBandJam(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const groove = Math.sin(t * 6.0);
  rig.hips.position.y = 0.86 - Math.abs(groove) * 0.03;
  rig.spine.rotation.set(0.08, groove * 0.16, 0);
  rig.head.rotation.set(0.1 + groove * 0.08, 0, 0);
  rig.leftShoulder.rotation.set(-0.82, 0.35, 0.18); rig.leftElbow.rotation.x = -0.58;
  rig.rightShoulder.rotation.set(-0.68 + Math.sin(t * 11.0) * 0.26, -0.24, -0.2); rig.rightElbow.rotation.x = -0.9;
}
