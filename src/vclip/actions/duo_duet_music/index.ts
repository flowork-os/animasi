import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Energetic music duet: boy strums guitar in sync with beat while girl sings passionately at mic stand.
 */
export function applyDuoDuetMusic(
  rig: VClipCharacterRig, t: number, beat: number, phaseOffset: number,
): void {
  const guitarist = phaseOffset > 0.5;
  const groove = Math.sin(t * 3.8);
  rig.hips.position.y = 0.88 + Math.abs(groove) * 0.018 + beat * 0.012;
  rig.spine.rotation.z = groove * 0.055;
  rig.head.rotation.x = -0.06 + Math.sin(t * 3.8) * 0.08;
  if (guitarist) {
    rig.leftShoulder.rotation.set(-0.82, 0.36, 0.24);
    rig.leftElbow.rotation.x = -0.78;
    rig.rightShoulder.rotation.set(-0.56 + Math.sin(t * 8.4) * 0.14, -0.22, -0.18);
    rig.rightElbow.rotation.x = -0.82 + Math.sin(t * 8.4) * 0.12;
  } else {
    rig.rightShoulder.rotation.set(-1.12, -0.18, -0.18);
    rig.rightElbow.rotation.x = -0.96;
    rig.leftShoulder.rotation.set(-0.42 + groove * 0.14, 0.18, 0.28);
    rig.leftElbow.rotation.x = -0.45;
  }
}
