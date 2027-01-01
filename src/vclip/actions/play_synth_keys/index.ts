import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Continuous [LOOP] Fase 13 music-reactive pose: Keyboard Synth LED.
 */
export function applyPlaySynthKeys(
  rig: VClipCharacterRig, t: number, beat = 0, _phase = 0, vocal = 0, localSec?: number,
): void {
  void localSec;
  rig.hips.position.y = 0.87;
  rig.spine.rotation.set(0.12, Math.sin(t * 1.4) * 0.12, 0);
  rig.head.rotation.set(0.16 + Math.sin(t * 3.8) * 0.06, Math.sin(t * 1.4) * 0.15, 0);
  rig.leftShoulder.rotation.set(-0.82, 0.22 + Math.sin(t * 5.2) * 0.08, 0.12); rig.leftElbow.rotation.x = -0.68;
  rig.rightShoulder.rotation.set(-0.82, -0.22 + Math.cos(t * 6.1) * 0.08, -0.12); rig.rightElbow.rotation.x = -0.68;
}
