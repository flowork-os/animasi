import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot letting go: gently sets ring/keepsake down onto table ONCE (0..1.2s),
 * then draws hand back quietly looking down in closure.
 */
export function applyPlaceRing(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const place = Math.min(1, Math.max(0, lt / 1.15));
  const withdraw = Math.min(1, Math.max(0, (lt - 1.45) / 0.9));
  rig.hips.position.y = 0.875 + Math.sin(t * 1.7) * 0.006;
  rig.spine.rotation.x = 0.18 * place * (1 - withdraw * 0.35);
  rig.head.rotation.x = 0.28 * place + 0.08 * withdraw;
  rig.rightShoulder.rotation.set(-0.88 * place + 0.56 * withdraw, -0.1, -0.14);
  rig.rightElbow.rotation.x = -0.35 - 0.22 * withdraw;
  rig.leftShoulder.rotation.set(-0.18, 0.12, 0.16);
  rig.leftElbow.rotation.x = -0.26;
}
