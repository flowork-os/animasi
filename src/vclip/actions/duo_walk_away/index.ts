import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot walk away: leaving partner walks away steadily and pauses once far enough (no teleport loop).
 */
export function applyDuoWalkAway(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const isLeaving = phaseOffset > 0.5;
  if (isLeaving) {
    const walking = lt < 4.8 ? 1 : Math.max(0, 1 - (lt - 4.8) / 0.8);
    const cyc = lt * 3.0;
    const s = Math.sin(cyc) * walking;
    rig.hips.position.y = 0.88 + Math.abs(Math.cos(cyc)) * 0.025 * walking;
    rig.spine.rotation.x = 0.08 * walking + 0.04 * (1 - walking);
    rig.head.rotation.x = 0.16 * walking + 0.08 * (1 - walking);
    rig.head.rotation.y = (1 - walking) * 0.48;
    rig.leftHip.rotation.x = s * 0.34;
    rig.rightHip.rotation.x = -s * 0.34;
    rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.4) * 0.38 * walking);
    rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.4) * 0.38 * walking);
    rig.leftShoulder.rotation.x = -s * 0.24;
    rig.rightShoulder.rotation.x = s * 0.24;
  } else {
    const breath = Math.sin(t * 2.0);
    const reachFade = Math.max(0.2, 1 - lt * 0.14);
    rig.hips.position.y = 0.875;
    rig.spine.rotation.x = 0.08 + breath * 0.02;
    rig.head.rotation.x = 0.06;
    rig.rightShoulder.rotation.set(-0.78 * reachFade, -0.05, -0.08);
    rig.rightElbow.rotation.x = -0.24 * reachFade;
    rig.leftShoulder.rotation.set(0.08, 0, 0.1);
  }
}
