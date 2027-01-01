import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Meremas Kertas Lirik.
 */
export function applyCrumplePaper(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const sq = Math.min(1, Math.max(0, (lt - 0.2) / 0.8));
  const drop = Math.min(1, Math.max(0, (lt - 1.2) / 0.5));
  const shake = lt < 1.1 ? Math.sin(lt * 26) * 0.08 : 0;
  rig.leftShoulder.rotation.set(-1.18 * (1 - drop * 0.65) + shake, 0.24, 0.14); rig.leftElbow.rotation.x = -0.92 * sq;
  rig.rightShoulder.rotation.set(-1.18 * (1 - drop * 0.65) - shake, -0.24, -0.14); rig.rightElbow.rotation.x = -0.92 * sq;
  rig.head.rotation.x = 0.28 * (1 - drop * 0.2);
}
