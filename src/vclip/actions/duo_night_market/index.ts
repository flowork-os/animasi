import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Pasar Malam Lampion Berdua.
 */
export function applyDuoNightMarket(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const w = t * 2.2;
  rig.hips.position.y = 0.88 + Math.abs(Math.sin(w)) * 0.025;
  rig.leftHip.rotation.x = Math.sin(w) * 0.22; rig.rightHip.rotation.x = -Math.sin(w) * 0.22;
  rig.leftShoulder.rotation.x = -0.35; rig.leftElbow.rotation.x = -0.55;
  rig.rightShoulder.rotation.set(-0.5 + Math.sin(t * 1.4) * 0.12, -0.12, -0.16);
  rig.head.rotation.y = Math.sin(t * 0.75) * 0.25;
}
