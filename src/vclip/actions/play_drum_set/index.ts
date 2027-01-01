import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Drum Set Reaktif.
 */
export function applyPlayDrumSet(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  rig.hips.position.y = 0.62;
  rig.leftHip.rotation.x = -1.35; rig.leftKnee.rotation.x = 1.42;
  rig.rightHip.rotation.x = -1.35; rig.rightKnee.rotation.x = 1.42;
  rig.spine.rotation.set(0.16, Math.sin(t * 4.0) * 0.08, 0);
  rig.head.rotation.set(0.18 + Math.sin(t * 6.0) * 0.1, 0, 0);
  const hitL = Math.max(0, Math.sin(t * 12.0));
  const hitR = Math.max(0, Math.sin(t * 12.0 + Math.PI));
  rig.leftShoulder.rotation.set(-0.95 + hitL * 0.45, 0.18, 0.18); rig.leftElbow.rotation.x = -0.75;
  rig.rightShoulder.rotation.set(-0.95 + hitR * 0.45, -0.18, -0.18); rig.rightElbow.rotation.x = -0.75;
}
