import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Baca Buku di Hammock.
 */
export function applyReadHammock(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const swing = Math.sin(t * 1.1) * 0.08;
  rig.hips.position.set(0, 0.64 + Math.abs(swing) * 0.06, 0);
  rig.spine.rotation.set(-0.48, 0, swing);
  rig.leftHip.rotation.x = -0.82; rig.leftKnee.rotation.x = 0.36;
  rig.rightHip.rotation.x = -0.82; rig.rightKnee.rotation.x = 0.36;
  rig.leftShoulder.rotation.set(-0.95, 0.18, 0.18); rig.leftElbow.rotation.x = -0.88;
  rig.rightShoulder.rotation.set(-0.95, -0.18, -0.18); rig.rightElbow.rotation.x = -0.88;
  rig.head.rotation.x = 0.38;
}
