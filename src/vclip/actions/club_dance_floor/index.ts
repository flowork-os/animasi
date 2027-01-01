import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Lantai Dansa LED Club.
 */
export function applyClubDanceFloor(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const bounce = Math.abs(Math.sin(t * 6.2)) * (0.05 + beat * 0.08);
  rig.hips.position.y = 0.85 - bounce * 0.6;
  rig.spine.rotation.set(0.06, Math.sin(t * 3.1) * 0.24, Math.sin(t * 6.2) * 0.06);
  rig.head.rotation.set(0.05 * Math.sin(t * 6.2), Math.sin(t * 3.1) * 0.16, 0);
  rig.leftShoulder.rotation.set(-0.9 - beat * 0.55, 0.15, 0.45);
  rig.rightShoulder.rotation.set(-1.3 - Math.sin(t * 6.2) * 0.45, -0.15, -0.42);
  rig.leftElbow.rotation.x = -0.7; rig.rightElbow.rotation.x = -0.5;
  rig.leftHip.rotation.x = -bounce * 1.4; rig.rightHip.rotation.x = bounce * 1.1;
}
