import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Lorong Neon Berdenyut.
 */
export function applyNeonEqTunnel(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const stride = Math.sin(t * 5.2);
  rig.hips.position.y = 0.87 + Math.abs(stride) * 0.035;
  rig.leftHip.rotation.x = stride * 0.42; rig.rightHip.rotation.x = -stride * 0.42;
  rig.leftKnee.rotation.x = Math.max(0, -stride) * 0.45; rig.rightKnee.rotation.x = Math.max(0, stride) * 0.45;
  rig.leftShoulder.rotation.x = -stride * 0.32; rig.rightShoulder.rotation.x = stride * 0.32;
  rig.head.rotation.set(-0.08, Math.sin(t * 1.4) * 0.12, 0);
}
