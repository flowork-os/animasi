import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot [SEKALI] Fase 13 music-reactive pose: Backstage Naik Panggung.
 */
export function applyBackstageReady(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  const lt = Math.max(0, localSec ?? t);
  const step = Math.min(1, lt / 1.8);
  const stride = lt < 1.8 ? Math.sin(lt * 5.2) * (1 - step * 0.65) : 0;
  rig.hips.position.y = 0.88;
  rig.leftHip.rotation.x = stride * 0.3; rig.rightHip.rotation.x = -stride * 0.3;
  rig.head.rotation.set(-0.08 * step, 0, 0);
  rig.rightShoulder.rotation.set(-0.75 - 0.25 * step, -0.14, -0.16); rig.rightElbow.rotation.x = -0.85;
}
