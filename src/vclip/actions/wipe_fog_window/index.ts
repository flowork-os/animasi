import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot action: reaches up and wipes foggy windowpane once (0.2..1.5s),
 * then holds hand relaxed looking out through the cleared glass.
 */
export function applyWipeFogWindow(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const swipe = Math.min(1, Math.max(0, (lt - 0.2) / 1.3));
  const done = Math.min(1, Math.max(0, (lt - 1.55) / 0.7));
  const arc = Math.sin(swipe * Math.PI * 2) * (1 - done);
  rig.hips.position.y = 0.88;
  rig.spine.rotation.x = 0.05;
  rig.head.rotation.x = -0.05 + Math.sin(t * 0.7) * 0.02;
  rig.rightShoulder.rotation.set(-1.32 * (1 - done * 0.55), arc * 0.28, -0.18 + arc * 0.16);
  rig.rightElbow.rotation.x = -0.35 - done * 0.22;
  rig.leftShoulder.rotation.set(-0.22, 0.12, 0.14);
}
