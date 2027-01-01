import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 12 pose: Karaoke Panggung Berdua.
 */
export function applyDuoKaraoke(
  rig: VClipCharacterRig, t: number, _beat = 0, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const groove = Math.sin(t * 4.4);
  rig.hips.position.y = 0.88 + _beat * 0.035;
  rig.spine.rotation.set(-0.08, groove * 0.16, groove * 0.05);
  rig.rightShoulder.rotation.set(-1.18 - _vocal * 0.22, -0.24, -0.12); rig.rightElbow.rotation.x = -1.25;
  rig.leftShoulder.rotation.set(-0.6 - Math.max(0, groove) * 0.9, 0.1, 0.28);
  rig.head.rotation.x = -0.1 - _vocal * 0.12;
}
