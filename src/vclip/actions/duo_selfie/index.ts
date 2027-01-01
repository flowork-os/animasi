import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot duo selfie: leans cheek-to-cheek (0..0.7s), flashes ONCE (1.2s),
 * then relaxes laughing warmly without looping.
 */
export function applyDuoSelfie(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const side = phaseOffset > 0.5 ? 1 : -1;
  const holder = phaseOffset > 0.5;
  const pose = Math.min(1, Math.max(0, lt / 0.65));
  const relax = Math.min(1, Math.max(0, (lt - 1.65) / 0.8));
  rig.hips.position.y = 0.88 + Math.sin(t * 2.5) * 0.009 * relax;
  rig.spine.rotation.z = side * 0.12 * pose * (1 - relax * 0.5);
  rig.head.rotation.z = side * 0.1 * pose;
  rig.head.rotation.x = -0.06 * pose;
  if (holder) {
    rig.rightShoulder.rotation.set(-1.32 * pose + 0.5 * relax, -0.14, -0.18);
    rig.rightElbow.rotation.x = -0.35 - 0.35 * relax;
    rig.leftShoulder.rotation.set(-0.65 * pose, 0.25, 0.24);
    rig.leftElbow.rotation.x = -0.82;
  } else {
    rig.leftShoulder.rotation.set(-1.1 * pose + 0.4 * relax, 0.28, 0.32);
    rig.leftElbow.rotation.x = -0.95;
    rig.rightShoulder.rotation.set(-0.22, -0.12, -0.14);
    rig.rightElbow.rotation.x = -0.3;
  }
}
