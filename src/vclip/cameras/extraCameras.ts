import type * as THREE from 'three';
import type { VClipCameraStyle } from '../../sim/vclip/types.ts';
import type { VClipCameraContext } from './index.ts';
import { FASE14_CAMERA_PLUGINS, type Fase14CameraId } from './fase14Cameras.ts';

type ExtraCamFn = (
  ctx: VClipCameraContext,
  f: { x: number; y: number; z: number; isCar: boolean },
  e: number,
  d: number,
  pos: THREE.Vector3,
  target: THREE.Vector3,
) => number | void;

export type ExtraCameraId =
  | Extract<
      VClipCameraStyle,
      'dolly_zoom' | 'pedestal_rise' | 'silhouette_backtrack' | 'rack_focus_closeup' | 'topdown_drone' | 'low_wheel_chase'
    >
  | Fase14CameraId;

export const EXTRA_CAMERA_PLUGINS: Record<ExtraCameraId, ExtraCamFn> = {
  // Vertigo dolly-out + zoom-in (dramatic FOV compression)
  dolly_zoom: (_ctx, f, e, d, pos, target) => {
    target.set(f.x, f.y + 0.1, f.z);
    pos.set(f.x - 0.3 * d, f.y + 0.14, f.z + (3.1 + e * 3.8) * d);
    return 54 - e * 22;
  },
  // Pure vertical pedestal rise revealing skyline behind hero
  pedestal_rise: (_ctx, f, e, d, pos, target) => {
    target.set(f.x, f.y + 0.04 + e * 0.28, f.z - 0.3);
    pos.set(f.x - 1.15 * d, 0.55 + e * 2.55, f.z + (f.isCar ? 6.0 : 3.9) * d);
  },
  // Low back-tracking silhouette following behind the hero
  silhouette_backtrack: (_ctx, f, e, d, pos, target) => {
    target.set(f.x, f.y + 0.14, f.z + 1.8);
    pos.set(f.x + Math.sin(e * Math.PI) * 0.5 * d, f.y + 0.12, f.z - (3.4 - e * 0.9) * d);
  },
  // Intimate close-up lateral rack-focus drift
  rack_focus_closeup: (_ctx, f, e, d, pos, target) => {
    target.set(f.x + (e - 0.5) * 0.16, f.y + 0.24, f.z);
    pos.set(f.x + (-0.9 + e * 1.35) * d, f.y + 0.28, f.z + (2.35 - e * 0.45) * d);
    return 36;
  },
  // Top-down drone drift sweeping diagonally above the scene
  topdown_drone: (_ctx, f, e, d, pos, target) => {
    target.set(f.x, f.y - 0.2, f.z);
    pos.set(f.x + (-2.4 + e * 4.8) * d, (f.isCar ? 8.2 : 6.8) - e * 0.6, f.z + (2.6 - e * 1.8) * d);
  },
  // Ultra-low asphalt chase cam hugging car wheel / hero boots
  low_wheel_chase: (_ctx, f, e, d, pos, target) => {
    target.set(f.x, f.isCar ? 0.52 : 0.45, f.z - 0.35);
    pos.set(f.x - (f.isCar ? 2.55 : 1.75) * d, f.isCar ? 0.42 : 0.38, f.z + (3.6 - e * 1.9) * d);
    return 46;
  },
  ...FASE14_CAMERA_PLUGINS,
};
