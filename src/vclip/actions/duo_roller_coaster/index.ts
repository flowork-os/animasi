import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Naik Roller Coaster Berdua.
 */
export function applyDuoRollerCoaster(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  rig.hips.position.y = 0.56 + Math.sin(t * 6.5) * 0.025;
  rig.leftHip.rotation.x = -1.4; rig.leftKnee.rotation.x = 1.45;
  rig.rightHip.rotation.x = -1.4; rig.rightKnee.rotation.x = 1.45;
  rig.spine.rotation.x = -0.16 + Math.sin(t * 2.4) * 0.12;
  rig.leftShoulder.rotation.set(-2.55 + Math.sin(t * 5.2) * 0.18, 0, 0.28); rig.leftElbow.rotation.x = -0.22;
  rig.rightShoulder.rotation.set(-2.55 + Math.cos(t * 5.2) * 0.18, 0, -0.28); rig.rightElbow.rotation.x = -0.22;
  rig.head.rotation.x = -0.16 + Math.sin(t * 3.8) * 0.08;
}
