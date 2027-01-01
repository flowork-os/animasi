import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot scarf drape: giver reaches forward to drape scarf (0.4..1.5s), settles warmly without looping.
 */
export function applyDuoShareScarf(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const giver = phaseOffset > 0.5;
  const drape = Math.min(1, Math.max(0, (lt - 0.35) / 1.05));
  const settle = Math.min(1, Math.max(0, (lt - 1.65) / 0.75));
  rig.hips.position.y = 0.875 + Math.sin(t * 1.9) * 0.007;
  if (giver) {
    rig.spine.rotation.x = 0.1 * drape * (1 - settle * 0.55);
    rig.head.rotation.x = 0.08;
    const armX = -1.16 * drape + 0.68 * settle;
    rig.leftShoulder.rotation.set(armX, 0.24 * drape, 0.22);
    rig.rightShoulder.rotation.set(armX, -0.24 * drape, -0.22);
    rig.leftElbow.rotation.x = -0.35 - 0.25 * drape;
    rig.rightElbow.rotation.x = -0.35 - 0.25 * drape;
  } else {
    rig.spine.rotation.x = 0.05 * drape;
    rig.head.rotation.x = 0.14 * drape - 0.08 * settle;
    rig.head.rotation.z = 0.07 * settle;
    rig.leftShoulder.rotation.set(-0.62 * settle, 0.22, 0.2);
    rig.rightShoulder.rotation.set(-0.62 * settle, -0.22, -0.2);
    rig.leftElbow.rotation.x = -0.82 * settle;
    rig.rightElbow.rotation.x = -0.82 * settle;
  }
}
