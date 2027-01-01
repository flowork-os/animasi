import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Menggenggam Pagar di Hujan.
 */
export function applyGripFenceRain(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const shiver = Math.sin(t * 9.5) * 0.015;
  rig.spine.rotation.x = 0.22 + shiver; rig.head.rotation.set(-0.08 + Math.sin(t * 1.6) * 0.06, 0, 0);
  rig.leftShoulder.rotation.set(-1.35, 0.12, 0.22); rig.leftElbow.rotation.x = -0.35;
  rig.rightShoulder.rotation.set(-1.35, -0.12, -0.22); rig.rightElbow.rotation.x = -0.35;
}
