import type { VClipAction } from '../../sim/vclip/index.ts';
import type { VClipCharacterRig } from './characterRig.ts';

function resetRig(rig: VClipCharacterRig) {
  rig.hips.position.set(0, 0.88, 0);
  rig.hips.rotation.set(0, 0, 0);
  rig.spine.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftShoulder.rotation.set(0, 0, 0.08);
  rig.leftElbow.rotation.set(-0.12, 0, 0);
  rig.rightShoulder.rotation.set(0, 0, -0.08);
  rig.rightElbow.rotation.set(-0.12, 0, 0);
  rig.leftHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);
  if (rig.hairTail) rig.hairTail.rotation.set(0.14, 0, 0);
  if (rig.coatTail) rig.coatTail.rotation.set(0, 0, 0);
}

/**
 * Applies smooth, deterministic procedural MV acting poses for all 11 VClip actions.
 * Driven strictly by `(timeSec, beatPulse01, phaseOffset)` so scrubbing & offline export match 1:1.
 */
export function applyVClipCharacterPose(
  rig: VClipCharacterRig,
  action: VClipAction,
  timeSec: number,
  beatPulse01: number,
  phaseOffset = 0,
): void {
  resetRig(rig);
  const t = timeSec + phaseOffset;
  const breath = Math.sin(t * 2.1);

  switch (action) {
    case 'walk_normal':
    case 'duo_walk': {
      const cyc = t * 4.4;
      const swing = Math.sin(cyc);
      rig.hips.position.y = 0.88 + Math.abs(Math.cos(cyc)) * 0.032;
      rig.spine.rotation.x = 0.05;
      rig.spine.rotation.y = -swing * 0.09;
      rig.head.rotation.x = -0.03 + breath * 0.025;
      rig.leftHip.rotation.x = swing * 0.48;
      rig.rightHip.rotation.x = -swing * 0.48;
      rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.5) * 0.52);
      rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.5) * 0.52);
      rig.leftShoulder.rotation.x = -swing * 0.36;
      rig.rightShoulder.rotation.x = swing * 0.36;
      rig.leftElbow.rotation.x = -0.22;
      rig.rightElbow.rotation.x = -0.22;
      if (rig.hairTail) rig.hairTail.rotation.z = Math.sin(cyc) * 0.14;
      break;
    }

    case 'walk_sad': {
      const cyc = t * 2.7;
      const swing = Math.sin(cyc);
      rig.hips.position.y = 0.86 + Math.abs(Math.cos(cyc)) * 0.018;
      rig.spine.rotation.x = 0.16; // bowed shoulders
      rig.spine.rotation.y = -swing * 0.05;
      rig.head.rotation.x = 0.28 + Math.sin(t * 1.1) * 0.04; // looking downward
      rig.head.rotation.z = Math.sin(t * 0.7) * 0.06;
      rig.leftHip.rotation.x = swing * 0.3;
      rig.rightHip.rotation.x = -swing * 0.3;
      rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.4) * 0.32);
      rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.4) * 0.32);
      rig.leftShoulder.rotation.set(0.14 - swing * 0.14, 0, 0.04);
      rig.rightShoulder.rotation.set(0.14 + swing * 0.14, 0, -0.04);
      rig.leftElbow.rotation.x = -0.35;
      rig.rightElbow.rotation.x = -0.35;
      break;
    }

    case 'run_dramatic': {
      const cyc = t * 7.8;
      const swing = Math.sin(cyc);
      rig.hips.position.y = 0.9 + Math.abs(Math.cos(cyc)) * 0.075;
      rig.spine.rotation.x = 0.26;
      rig.spine.rotation.y = -swing * 0.16;
      rig.head.rotation.x = -0.14;
      rig.leftHip.rotation.x = swing * 0.82;
      rig.rightHip.rotation.x = -swing * 0.82;
      rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.6) * 1.05);
      rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.6) * 1.05);
      rig.leftShoulder.rotation.x = -swing * 0.75;
      rig.rightShoulder.rotation.x = swing * 0.75;
      rig.leftElbow.rotation.x = -1.05;
      rig.rightElbow.rotation.x = -1.05;
      if (rig.hairTail) rig.hairTail.rotation.x = 0.58 + Math.abs(swing) * 0.25;
      break;
    }

    case 'sit_bench': {
      // Hips lowered onto park bench seat (~0.48m), thighs forward, calves vertical
      rig.hips.position.set(0, 0.48, 0);
      rig.spine.rotation.x = -0.06 + breath * 0.025;
      rig.head.rotation.y = Math.sin(t * 0.55) * 0.22;
      rig.head.rotation.x = 0.04 + Math.sin(t * 0.8) * 0.05;
      rig.leftHip.rotation.set(-1.46, 0.06, 0);
      rig.rightHip.rotation.set(-1.46, -0.06, 0);
      rig.leftKnee.rotation.x = 1.48;
      rig.rightKnee.rotation.x = 1.48;
      rig.leftShoulder.rotation.set(-0.35, 0, 0.14);
      rig.rightShoulder.rotation.set(-0.35, 0, -0.14);
      rig.leftElbow.rotation.x = -0.62;
      rig.rightElbow.rotation.x = -0.62;
      break;
    }

    case 'sit_think': {
      rig.hips.position.set(0, 0.48, 0);
      rig.spine.rotation.x = 0.34 + breath * 0.02;
      rig.head.rotation.x = 0.28 + Math.sin(t * 0.65) * 0.04;
      rig.head.rotation.z = -0.09;
      rig.leftHip.rotation.set(-1.48, 0.08, 0);
      rig.rightHip.rotation.set(-1.48, -0.08, 0);
      rig.leftKnee.rotation.x = 1.5;
      rig.rightKnee.rotation.x = 1.5;
      // Right hand supporting chin, left resting on knee
      rig.leftShoulder.rotation.set(-0.62, 0.1, 0.08);
      rig.leftElbow.rotation.x = -0.65;
      rig.rightShoulder.rotation.set(-1.15, -0.18, -0.12);
      rig.rightElbow.rotation.x = -1.32;
      break;
    }

    case 'look_sky': {
      rig.hips.position.y = 0.88;
      rig.spine.rotation.x = -0.14 + breath * 0.025;
      rig.head.rotation.x = -0.46 + Math.sin(t * 0.85) * 0.04;
      rig.head.rotation.y = Math.sin(t * 0.42) * 0.16;
      rig.leftShoulder.rotation.set(0.08, 0, 0.18);
      rig.rightShoulder.rotation.set(-0.22, 0, -0.22);
      rig.rightElbow.rotation.x = -0.58;
      if (rig.hairTail) rig.hairTail.rotation.x = 0.36;
      break;
    }

    case 'sway_sing': {
      const sway = Math.sin(t * 2.15);
      rig.hips.position.y = 0.87 + beatPulse01 * 0.032;
      rig.hips.rotation.z = sway * 0.05;
      rig.spine.rotation.z = sway * 0.08;
      rig.spine.rotation.x = -0.04 + beatPulse01 * 0.06;
      rig.head.rotation.x = -0.12 - beatPulse01 * 0.08;
      rig.head.rotation.y = Math.sin(t * 1.1) * 0.2;
      rig.leftShoulder.rotation.set(-0.32 + sway * 0.18, 0, 0.2);
      rig.leftElbow.rotation.x = -0.78;
      rig.rightShoulder.rotation.set(-0.76 - beatPulse01 * 0.22, -0.15, -0.24);
      rig.rightElbow.rotation.x = -1.05;
      rig.leftHip.rotation.x = -0.08;
      rig.rightHip.rotation.x = 0.08;
      if (rig.hairTail) rig.hairTail.rotation.z = -sway * 0.18;
      break;
    }

    case 'drive_cruise': {
      rig.hips.position.set(0, 0.44, 0);
      rig.spine.rotation.x = -0.08;
      rig.head.rotation.y = Math.sin(t * 0.65) * 0.1;
      rig.head.rotation.x = beatPulse01 * -0.05;
      rig.leftHip.rotation.x = -1.28;
      rig.rightHip.rotation.x = -1.28;
      rig.leftKnee.rotation.x = 1.2;
      rig.rightKnee.rotation.x = 1.2;
      // Hands gripping steering wheel
      rig.leftShoulder.rotation.set(-0.88, 0.12, 0.1);
      rig.leftElbow.rotation.x = -0.62;
      rig.rightShoulder.rotation.set(-0.88, -0.12, -0.1);
      rig.rightElbow.rotation.x = -0.62;
      break;
    }

    case 'car_window_view': {
      rig.hips.position.set(0, 0.44, 0);
      rig.spine.rotation.set(-0.04, 0.28, 0.08);
      rig.head.rotation.set(0.06, 0.56 + Math.sin(t * 0.55) * 0.09, -0.08);
      rig.leftHip.rotation.x = -1.28;
      rig.rightHip.rotation.x = -1.28;
      rig.leftKnee.rotation.x = 1.2;
      rig.rightKnee.rotation.x = 1.2;
      rig.leftShoulder.rotation.set(-0.4, 0, 0.1);
      rig.rightShoulder.rotation.set(-0.98, 0.35, -0.25);
      rig.rightElbow.rotation.x = -1.3;
      break;
    }

    case 'duo_apart': {
      // Standing facing slightly away in wistful silhouette
      rig.hips.position.y = 0.88;
      rig.spine.rotation.x = 0.1;
      rig.head.rotation.set(0.14, phaseOffset > 0 ? 0.34 : -0.34, 0);
      rig.leftShoulder.rotation.set(0.06, 0, 0.08);
      rig.rightShoulder.rotation.set(0.06, 0, -0.08);
      rig.leftElbow.rotation.x = -0.24;
      rig.rightElbow.rotation.x = -0.24;
      break;
    }
  }
}
