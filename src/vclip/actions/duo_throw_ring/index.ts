import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Lempar Cincin ke Meja.
 */
export function applyDuoThrowRing(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const toss = Math.min(1, Math.max(0, (lt - 0.25) / 0.5));
  const turn = Math.min(1, Math.max(0, (lt - 1.0) / 0.7));
  rig.rightShoulder.rotation.set(-1.45 * Math.sin(toss * Math.PI) - 0.2 * turn, -0.18, -0.14);
  rig.spine.rotation.set(0.1 * toss * (1 - turn), turn * 0.45, 0);
  rig.head.rotation.set(0.14 * turn, -turn * 0.22, 0);
}
