import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Dansa Bawah Lampu String.
 */
export function applyDuoStringDance(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const s = Math.sin(t * 1.9);
  rig.hips.position.set(s * 0.06, 0.88 + Math.abs(s) * 0.02, 0);
  rig.spine.rotation.set(-0.04, s * 0.22, s * 0.06);
  rig.leftShoulder.rotation.set(-0.95, 0.25, 0.24); rig.leftElbow.rotation.x = -0.65;
  rig.rightShoulder.rotation.set(-1.35, -0.2, -0.18); rig.rightElbow.rotation.x = -0.5;
}
