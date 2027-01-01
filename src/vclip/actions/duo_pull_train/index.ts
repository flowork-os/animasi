import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 12 pose: Tarik Masuk Kereta.
 */
export function applyDuoPullTrain(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const pull = Math.min(1, Math.max(0, (lt - 0.25) / 0.95));
  rig.spine.rotation.x = -0.16 * pull;
  rig.rightShoulder.rotation.set(-1.35 * (1 - pull * 0.5), -0.12, -0.12); rig.rightElbow.rotation.x = -0.95 * pull;
  rig.leftShoulder.rotation.set(-1.05 * (1 - pull * 0.4), 0.14, 0.12);
}
