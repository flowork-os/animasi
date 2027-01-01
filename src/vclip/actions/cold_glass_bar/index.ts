import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Gelas Dingin di Meja Kosong.
 */
export function applyColdGlassBar(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.62;
  rig.leftHip.rotation.x = -1.35; rig.leftKnee.rotation.x = 1.4;
  rig.rightHip.rotation.x = -1.35; rig.rightKnee.rotation.x = 1.4;
  rig.spine.rotation.x = 0.22; rig.head.rotation.set(0.22, Math.sin(t * 0.5) * 0.12, 0.06);
  rig.rightShoulder.rotation.set(-0.85, -0.16, -0.12); rig.rightElbow.rotation.x = -0.9;
}
