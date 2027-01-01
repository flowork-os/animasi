import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Naik Komidi Putar Berdua.
 */
export function applyDuoCarousel(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.64 + Math.sin(t * 2.6 + _phase) * 0.04;
  rig.leftHip.rotation.set(-0.78, 0, 0.34); rig.leftKnee.rotation.x = 1.1;
  rig.rightHip.rotation.set(-0.78, 0, -0.34); rig.rightKnee.rotation.x = 1.1;
  rig.leftShoulder.rotation.set(-1.12, 0.1, 0.08); rig.rightShoulder.rotation.set(-1.12, -0.1, -0.08);
  rig.head.rotation.y = Math.sin(t * 0.9) * 0.24;
}
