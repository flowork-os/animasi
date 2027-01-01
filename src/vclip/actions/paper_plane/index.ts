import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot paper plane toss: aims up briefly (0..0.75s), throws forward once (0.75..1.15s),
 * then shields eyes / watches it glide into the distance.
 */
export function applyPaperPlane(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const aim = lt < 0.75 ? Math.sin((lt / 0.75) * Math.PI * 0.5) : lt < 1.1 ? 1 - (lt - 0.75) / 0.35 : 0;
  const toss = lt < 0.75 ? 0 : lt < 1.1 ? (lt - 0.75) / 0.35 : Math.max(0, 1 - (lt - 1.1) / 1.1);
  const watch = lt < 1.15 ? 0 : Math.min(1, (lt - 1.15) / 0.8);
  rig.hips.position.y = 0.88 + Math.sin(t * 2.0) * 0.008;
  rig.spine.rotation.x = -0.06 * aim + 0.08 * toss - 0.06 * watch;
  rig.head.rotation.x = -0.18 * aim - 0.24 * watch;
  rig.head.rotation.y = Math.sin(t * 0.7) * 0.09 * watch;
  rig.leftShoulder.rotation.set(-0.08, 0, 0.14);
  rig.rightShoulder.rotation.set(-1.35 * aim - 1.65 * toss + 0.06 * watch, -0.12 * aim, -0.14);
  rig.rightElbow.rotation.x = -0.68 * aim - 0.12 * (1 - aim);
}
