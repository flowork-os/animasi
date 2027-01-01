import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Calm looping painting pose: right arm sweeps gentle brushstrokes across the easel canvas.
 */
export function applyPaintCanvas(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const stroke = Math.sin(t * 2.3);
  rig.hips.position.y = 0.88 + Math.sin(t * 1.6) * 0.007;
  rig.spine.rotation.x = 0.06;
  rig.spine.rotation.z = stroke * 0.03;
  rig.head.rotation.x = 0.08;
  rig.head.rotation.y = stroke * 0.06;
  rig.rightShoulder.rotation.set(-1.14 + Math.cos(t * 1.7) * 0.14, -0.18 + stroke * 0.22, -0.16);
  rig.rightElbow.rotation.x = -0.46 + stroke * 0.12;
  rig.leftShoulder.rotation.set(-0.62, 0.26, 0.18);
  rig.leftElbow.rotation.x = -0.82;
}
