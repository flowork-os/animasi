import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Joyful rain-play bounce with outstretched arms and playful puddle kicks.
 */
export function applyDuoPlayRain(
  rig: VClipCharacterRig, t: number, beat: number, phaseOffset: number,
): void {
  const hop = Math.abs(Math.sin(t * 4.4 + phaseOffset));
  const sway = Math.sin(t * 2.2 + phaseOffset);
  rig.hips.position.y = 0.88 + hop * 0.08 + beat * 0.015;
  rig.spine.rotation.x = -0.1;
  rig.spine.rotation.z = sway * 0.12;
  rig.head.rotation.x = -0.24;
  rig.leftShoulder.rotation.set(-0.72, 0.18, 0.85 + Math.sin(t * 4.4) * 0.18);
  rig.rightShoulder.rotation.set(-0.72, -0.18, -0.85 - Math.sin(t * 4.4) * 0.18);
  rig.leftElbow.rotation.x = -0.28;
  rig.rightElbow.rotation.x = -0.28;
  rig.leftHip.rotation.x = Math.sin(t * 4.4 + phaseOffset) * 0.34;
  rig.rightHip.rotation.x = -Math.sin(t * 4.4 + phaseOffset) * 0.34;
  rig.leftKnee.rotation.x = hop * 0.28;
  rig.rightKnee.rotation.x = hop * 0.28;
}
