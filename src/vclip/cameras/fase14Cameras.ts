import type * as THREE from 'three';
import type { VClipCameraStyle } from '../../sim/vclip/types.ts';
import type { VClipCameraContext } from './index.ts';

export type Fase14CameraId = Extract<
  VClipCameraStyle,
  | 'foreground_prop_reveal'
  | 'low_chase_side_pan'
  | 'through_object_peek'
  | 'pullback_env_reveal'
  | 'diagonal_leading_track'
  | 'over_shoulder_follow'
>;

export type CameraFocus = { x: number; y: number; z: number; isCar: boolean };

export type Fase14CamFn = (
  ctx: VClipCameraContext,
  f: CameraFocus,
  e: number,
  d: number,
  pos: THREE.Vector3,
  target: THREE.Vector3,
) => number | void;

/**
 * Pure deterministic camera path evaluations (exported for unit tests ensuring
 * zero ground-clipping and deterministic preview === MP4).
 */
export function evaluateFase14CameraPose(
  id: Fase14CameraId,
  f: CameraFocus,
  segProgress01: number,
  isPortrait: boolean,
): { pos: { x: number; y: number; z: number }; target: { x: number; y: number; z: number }; fov: number } {
  const p = Math.max(0, Math.min(1, segProgress01));
  const e = p * p * (3 - 2 * p);
  const d = isPortrait ? 1.28 : 1.0;

  switch (id) {
    // Starts framed beside a foreground roadside prop (pole/corner edge), gliding laterally to reveal hero
    case 'foreground_prop_reveal':
      return {
        pos: {
          x: f.x + (f.isCar ? -3.85 + e * 2.15 : -2.65 + e * 1.45) * d,
          y: f.isCar ? 1.32 + Math.sin(e * Math.PI) * 0.14 : 1.34 + e * 0.12,
          z: f.z + (f.isCar ? 5.9 - e * 1.85 : 4.1 - e * 1.25) * d,
        },
        target: {
          x: f.x + (1 - e) * -0.95,
          y: f.y + 0.08 + e * 0.06,
          z: f.z + (1 - e) * 0.85,
        },
        fov: 45 - e * 6,
      };

    // Low asphalt chase side-pan gliding parallel so lane stripes & posts whip dramatically past
    case 'low_chase_side_pan':
      return {
        pos: {
          x: f.x - (f.isCar ? 3.9 : 2.85) * d,
          y: f.isCar ? 0.62 + Math.sin(e * Math.PI) * 0.08 : 0.68 + Math.sin(e * Math.PI) * 0.08,
          z: f.z + (f.isCar ? 4.4 - e * 7.8 : 2.9 - e * 5.2) * d,
        },
        target: {
          x: f.x + 0.15,
          y: f.isCar ? 1.05 : 1.08,
          z: f.z + (0.65 - e * 1.3),
        },
        fov: 48,
      };

    // Peeks diagonally past roadside bollards/posts into the hero with gentle dolly-in
    case 'through_object_peek':
      return {
        pos: {
          x: f.x + (f.isCar ? 3.55 - e * 1.45 : 2.45 - e * 0.95) * d,
          y: f.isCar ? 1.48 - e * 0.16 : 1.42 - e * 0.14,
          z: f.z + (f.isCar ? 6.8 - e * 2.5 : 4.7 - e * 1.75) * d,
        },
        target: {
          x: f.x - (1 - e) * 0.45,
          y: f.y + 0.1,
          z: f.z,
        },
        fov: 38 + e * 5,
      };

    // Opens tight on the subject then pulls back & rises to expose the moving road and surrounding map
    case 'pullback_env_reveal':
      return {
        pos: {
          x: f.x + (-1.15 - e * 2.65) * d,
          y: (f.isCar ? 1.45 : 1.42) + e * (f.isCar ? 2.85 : 2.35),
          z: f.z + (f.isCar ? 3.9 + e * 6.2 : 2.5 + e * 4.9) * d,
        },
        target: {
          x: f.x,
          y: f.y + 0.14 - e * 0.22,
          z: f.z + e * 0.85,
        },
        fov: 37 + e * 11,
      };

    // Tracks along the diagonal vanishing line of road stripes & streetlights converging on hero
    case 'diagonal_leading_track':
      return {
        pos: {
          x: f.x + (f.isCar ? 3.1 - e * 4.6 : 2.1 - e * 3.1) * d,
          y: f.isCar ? 1.72 - e * 0.45 : 1.65 - e * 0.35,
          z: f.z + (f.isCar ? 7.6 - e * 3.2 : 5.1 - e * 2.1) * d,
        },
        target: {
          x: f.x - 0.15 + e * 0.35,
          y: f.y + 0.08,
          z: f.z - 0.55 + e * 1.1,
        },
        fov: 44,
      };

    // Trails behind and off-shoulder looking forward down the road along the direction of travel (+Z)
    case 'over_shoulder_follow':
      return {
        pos: {
          x: f.x + (f.isCar ? 1.85 - e * 0.45 : 1.05 - e * 0.25) * d,
          y: f.isCar ? 1.78 + Math.sin(e * Math.PI) * 0.08 : 1.64 + Math.sin(e * Math.PI) * 0.06,
          z: f.z - (f.isCar ? 5.6 - e * 1.1 : 3.1 - e * 0.55) * d,
        },
        target: {
          x: f.x - 0.25,
          y: f.y + 0.14,
          z: f.z + (f.isCar ? 5.2 : 3.8),
        },
        fov: 46,
      };
  }
}

function makeFn(id: Fase14CameraId): Fase14CamFn {
  return (ctx, f, _e, _d, pos, target) => {
    const out = evaluateFase14CameraPose(id, f, ctx.segProgress01, ctx.isPortrait);
    pos.set(out.pos.x, Math.max(0.38, out.pos.y), out.pos.z);
    target.set(out.target.x, out.target.y, out.target.z);
    return out.fov;
  };
}

export const FASE14_CAMERA_PLUGINS: Record<Fase14CameraId, Fase14CamFn> = {
  foreground_prop_reveal: makeFn('foreground_prop_reveal'),
  low_chase_side_pan: makeFn('low_chase_side_pan'),
  through_object_peek: makeFn('through_object_peek'),
  pullback_env_reveal: makeFn('pullback_env_reveal'),
  diagonal_leading_track: makeFn('diagonal_leading_track'),
  over_shoulder_follow: makeFn('over_shoulder_follow'),
};
