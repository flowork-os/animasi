import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Looping forward walk stepping out of shadow into bright horizon light.
 */
export function applyExitTunnelLight(
  rig: VClipCharacterRig, t: number, beatPulse01: number,
): void {
  const s = Math.sin(t * 4.6);
  const c = Math.cos(t * 4.6);
  rig.hips.position.y = 0.88 + Math.abs(c) * 0.032;
  rig.spine.rotation.set(-0.04, s * 0.05, 0);
  rig.head.rotation.set(-0.1 - beatPulse01 * 0.03, Math.sin(t * 0.9) * 0.08, 0);
  rig.leftHip.rotation.x = s * 0.42;
  rig.rightHip.rotation.x = -s * 0.42;
  rig.leftKnee.rotation.x = Math.max(0, -c * 0.35);
  rig.rightKnee.rotation.x = Math.max(0, c * 0.35);
  rig.leftShoulder.rotation.x = -s * 0.32;
  rig.rightShoulder.rotation.set(-0.55 + s * 0.2, -0.15, -0.12);
  rig.rightElbow.rotation.x = -0.65;
}
