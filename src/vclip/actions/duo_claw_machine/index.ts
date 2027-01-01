import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Mesin Capit Boneka Berdua.
 */
export function applyDuoClawMachine(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const grab = Math.min(1, Math.max(0, (lt - 0.3) / 1.1));
  const cheer = Math.min(1, Math.max(0, (lt - 2.4) / 0.55));
  rig.hips.position.y = 0.88 + cheer * Math.abs(Math.sin(t * 5.2)) * 0.06;
  rig.spine.rotation.x = 0.1 * (1 - cheer) - 0.08 * cheer;
  rig.rightShoulder.rotation.set(-1.05 * (1 - cheer) - 2.45 * cheer, -0.12, -0.16 - cheer * 0.25);
  rig.leftShoulder.rotation.set(-0.7 * (1 - cheer) - 2.45 * cheer, 0.12, 0.16 + cheer * 0.25);
  rig.head.rotation.x = 0.08 * grab * (1 - cheer) - 0.12 * cheer;
}
