import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot umbrella drop: holds umbrella briefly (0..0.55s), lets go once (0.55..1.05s),
 * then relaxes arm and gently sways/looks down to ahead in the rain without looping.
 */
export function applyDropUmbrella(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const letGo = Math.min(1, Math.max(0, (lt - 0.55) / 0.45));
  const after = Math.min(1, Math.max(0, (lt - 1.35) / 1.1));
  const lookUp = Math.min(1, Math.max(0, (lt - 2.6) / 1.4));
  const breath = Math.sin(t * 2.1);
  const sway = Math.sin(t * 0.85) * after;

  rig.hips.position.y = 0.875 - letGo * 0.03 + after * 0.02 + breath * 0.008;
  rig.spine.rotation.x = 0.08 + letGo * 0.14 - lookUp * 0.12 + breath * 0.02;
  rig.spine.rotation.z = sway * 0.04;
  rig.head.rotation.x = -0.04 + letGo * 0.36 - lookUp * 0.32 + Math.sin(t * 0.9) * 0.03 * after;
  rig.head.rotation.y = sway * 0.14;
  rig.head.rotation.z = -0.07 * letGo * (1 - lookUp);
  rig.leftShoulder.rotation.set(0.05 + sway * 0.04, 0, 0.15);
  rig.leftElbow.rotation.x = -0.18;
  rig.rightShoulder.rotation.set(-1.12 + letGo * 1.18 - sway * 0.04, 0, -0.22 - letGo * 0.06);
  rig.rightElbow.rotation.x = -0.85 + letGo * 0.66;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.28 + letGo * 0.14;
}
