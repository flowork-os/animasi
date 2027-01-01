import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Looping sparkler pose: raises right hand smoothly tracing gentle figure-8s in the night air.
 */
export function applyHoldSparkler(
  rig: VClipCharacterRig, t: number, beat: number, _phase = 0, _vocal = 0,
): void {
  const wave = Math.sin(t * 1.9);
  rig.hips.position.y = 0.88 + Math.sin(t * 3.1) * 0.01 + beat * 0.01;
  rig.spine.rotation.y = wave * 0.08;
  rig.spine.rotation.x = -0.04;
  rig.head.rotation.x = -0.14;
  rig.head.rotation.y = wave * 0.12;
  rig.rightShoulder.rotation.set(-1.12 + Math.sin(t * 2.8) * 0.12, -0.18 + wave * 0.22, -0.22);
  rig.rightElbow.rotation.x = -0.42;
  rig.leftShoulder.rotation.set(-0.22, 0.1, 0.18);
  rig.leftElbow.rotation.x = -0.28;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.18 + Math.sin(t * 2.6) * 0.08;
}
