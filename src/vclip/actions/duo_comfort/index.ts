import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Empathetic duo pose: partner bows slightly while comforter gently pats their shoulder.
 */
export function applyDuoComfort(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const comforter = phaseOffset > 0.5;
  const pat = Math.sin(t * 3.1);
  rig.hips.position.y = 0.87 + Math.sin(t * 1.8) * 0.006;
  if (comforter) {
    rig.spine.rotation.x = 0.12;
    rig.head.rotation.x = 0.14;
    rig.head.rotation.z = -0.05;
    rig.rightShoulder.rotation.set(-0.96 + pat * 0.08, -0.12, -0.16);
    rig.rightElbow.rotation.x = -0.45 + pat * 0.12;
    rig.leftShoulder.rotation.set(-0.32, 0.18, 0.16);
    rig.leftElbow.rotation.x = -0.5;
  } else {
    rig.spine.rotation.x = 0.18;
    rig.head.rotation.x = 0.28 + Math.sin(t * 1.6) * 0.03;
    rig.leftShoulder.rotation.set(-0.36, 0.16, 0.2);
    rig.rightShoulder.rotation.set(-0.36, -0.16, -0.2);
    rig.leftElbow.rotation.x = -0.78;
    rig.rightElbow.rotation.x = -0.78;
  }
}
