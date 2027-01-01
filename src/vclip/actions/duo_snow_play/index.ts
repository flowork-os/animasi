import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Main Salju Berdua.
 */
export function applyDuoSnowPlay(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const th = Math.sin(t * 3.8 + _phase);
  rig.hips.position.y = 0.86 + Math.abs(th) * 0.04;
  rig.spine.rotation.set(0.12, th * 0.24, 0);
  rig.rightShoulder.rotation.set(-1.2 - Math.max(0, th) * 0.9, -0.14, -0.2); rig.rightElbow.rotation.x = -0.45 + Math.max(0, th) * 0.35;
  rig.leftShoulder.rotation.set(-0.55, 0.18, 0.22); rig.head.rotation.x = -0.05;
}
