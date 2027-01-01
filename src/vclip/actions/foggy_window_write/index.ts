import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Tulis Nama di Kaca Berembun.
 */
export function applyFoggyWindowWrite(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const p = Math.min(1, Math.max(0, (lt - 0.25) / 1.9));
  const done = Math.min(1, Math.max(0, (lt - 2.3) / 0.7));
  rig.rightShoulder.rotation.set(-1.38 * (1 - done * 0.55), Math.sin(p * Math.PI * 3) * 0.22 * (1 - done), -0.08);
  rig.rightElbow.rotation.x = -0.35 - Math.cos(p * Math.PI * 2) * 0.14 * (1 - done);
  rig.head.rotation.x = 0.05 + done * 0.12;
}
