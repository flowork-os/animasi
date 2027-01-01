import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Melihat Kalender Bertanda.
 */
export function applyLookCalendar(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const nod = Math.min(1, Math.max(0, (lt - 0.5) / 1.2));
  rig.spine.rotation.x = 0.12 * nod;
  rig.head.rotation.set(0.22 * nod, 0.06, 0);
  rig.rightShoulder.rotation.set(-0.98 * (1 - nod * 0.35), -0.14, -0.1); rig.rightElbow.rotation.x = -0.58;
}
