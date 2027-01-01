import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Jealous misunderstanding loop: girl crosses arms turning slightly away while boy explains anxiously.
 */
export function applyDuoJealous(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const girl = phaseOffset < 0.5;
  rig.hips.position.y = 0.88 + Math.sin(t * 2.1) * 0.008;
  if (girl) {
    rig.spine.rotation.set(0.04, -0.42, 0.04);
    rig.head.rotation.set(0.06, -0.38 + Math.sin(t * 1.1) * 0.08, -0.06);
    rig.leftShoulder.rotation.set(-0.85, -0.68, 0.25);
    rig.leftElbow.rotation.x = -1.25;
    rig.rightShoulder.rotation.set(-0.82, 0.68, -0.25);
    rig.rightElbow.rotation.x = -1.25;
  } else {
    const plead = Math.sin(t * 3.4);
    rig.spine.rotation.set(0.12, 0.06 * plead, 0);
    rig.head.rotation.set(0.04, 0.08 * plead, 0.05);
    rig.leftShoulder.rotation.set(-0.78 - plead * 0.14, 0.24, 0.34);
    rig.leftElbow.rotation.x = -0.68;
    rig.rightShoulder.rotation.set(-0.82 + plead * 0.14, -0.24, -0.34);
    rig.rightElbow.rotation.x = -0.68;
  }
}
