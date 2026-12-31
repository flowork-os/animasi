import * as THREE from 'three';
import type { VClipAction, VClipCameraStyle } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';

export interface VClipCameraContext {
  camera: THREE.PerspectiveCamera;
  action: VClipAction;
  segProgress01: number;
  timeSec: number;
  beatPulse01: number;
  isPortrait: boolean;
  anchors: VClipStageAnchors;
}

type CameraFn = (ctx: VClipCameraContext, pos: THREE.Vector3, target: THREE.Vector3) => void;

const CAMERA_PLUGINS: Record<VClipCameraStyle, CameraFn> = {
  wide_establishing: ({ action, segProgress01: p, timeSec: t, isPortrait, anchors }, pos, target) => {
    const isCar = action === 'drive_cruise' || action === 'car_window_view';
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const d = isPortrait ? 1.32 : 1.0;
    const bob = Math.sin(t * 1.15) * 0.14;
    if (isCar) {
      target.set(anchors.vehicleOrigin.x + Math.sin(t * 0.8) * 0.2, 1.35, anchors.vehicleOrigin.z);
      pos.set(anchors.vehicleOrigin.x + (-6.6 + p * 3.0) * d, 2.7 - p * 0.45 + bob, (7.8 - p * 1.6) * d);
    } else {
      const baseY = isSit ? 0.96 : 1.24;
      const fx = isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
      target.set(fx + Math.sin(t * 0.7) * 0.16, baseY + 0.14, -0.35 + Math.cos(t * 0.6) * 0.15);
      pos.set((-3.6 + p * 2.2) * d, baseY + 0.8 - p * 0.35 + bob, (4.1 - p * 1.5) * d);
    }
  },
  side_track: ({ action, segProgress01: p, timeSec: t, isPortrait, anchors }, pos, target) => {
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const d = isPortrait ? 1.32 : 1.0;
    const baseY = isSit ? 0.96 : 1.24;
    const fx = isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
    target.set(fx, baseY + 0.14 + Math.sin(t * 0.9) * 0.08, -0.35);
    pos.set((-3.0 + Math.sin(t * 0.95) * 0.75) * d, baseY + 0.42 + Math.cos(t * 0.85) * 0.28, -2.1 + p * 3.8);
  },
  over_shoulder: ({ action, segProgress01: p, timeSec: t, isPortrait, anchors }, pos, target) => {
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const baseY = isSit ? 0.96 : 1.24;
    const fx = isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
    const d = isPortrait ? 1.32 : 1.0;
    pos.set((2.9 - p * 1.5) * d, baseY + 0.72 - p * 0.22 + Math.sin(t * 1.1) * 0.12, (-3.4 + p * 1.5) * d);
    target.set(fx - 1.2, baseY + 0.14, 0.6 + Math.sin(t * 0.8) * 0.4);
  },
  low_hero: ({ action, segProgress01: p, timeSec: t, isPortrait, anchors }, pos, target) => {
    const isCar = action === 'drive_cruise' || action === 'car_window_view';
    const d = isPortrait ? 1.32 : 1.0;
    const arc = (p - 0.5) * 1.3;
    if (isCar) {
      target.set(anchors.vehicleOrigin.x, 1.38, anchors.vehicleOrigin.z);
      pos.set(anchors.vehicleOrigin.x + Math.sin(arc) * -5.8 * d, 0.95 + p * 0.75, Math.cos(arc) * 6.8 * d);
    } else {
      const isSit = action === 'sit_bench' || action === 'sit_think';
      const baseY = isSit ? 0.96 : 1.24;
      const fx = isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
      target.set(fx, baseY + 0.28, -0.25);
      pos.set(fx - (2.6 - p * 2.1) * d, 0.62 + p * 0.58 + Math.sin(t * 1.3) * 0.08, (3.2 - p * 1.1) * d);
    }
  },
  orbit_chorus: ({ action, segProgress01: p, timeSec: t, beatPulse01, isPortrait, anchors }, pos, target) => {
    const isCar = action === 'drive_cruise' || action === 'car_window_view';
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const baseY = isCar ? 1.32 : isSit ? 0.96 : 1.24;
    const fx = isCar ? anchors.vehicleOrigin.x : isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
    const d = isPortrait ? 1.32 : 1.0;
    const ang = -1.75 + p * 2.8 + t * 0.42;
    const rad = (isCar ? 7.2 : 3.95) * d - beatPulse01 * 0.26 - p * 0.55;
    target.set(fx, baseY + 0.14, isCar ? anchors.vehicleOrigin.z : -0.35);
    pos.set(fx + Math.sin(ang) * rad, baseY + (isCar ? 1.25 : 0.68) + Math.sin(t * 1.1) * 0.28, -0.25 + Math.cos(ang) * rad);
  },
  car_side_rig: ({ segProgress01: p, timeSec: t, beatPulse01, isPortrait, anchors }, pos, target) => {
    const d = isPortrait ? 1.32 : 1.0;
    const vib = Math.sin(t * 14) * 0.015;
    target.set(anchors.vehicleOrigin.x + Math.sin(t * 0.9) * 0.2, 1.35, anchors.vehicleOrigin.z - 0.1);
    pos.set(
      anchors.vehicleOrigin.x - (6.0 * d - p * 1.3 + beatPulse01 * 0.18),
      2.15 - p * 0.42 + Math.sin(t * 1.25) * 0.12 + vib,
      (3.6 - p * 5.2) * d,
    );
  },
};

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

const DEFAULT_ANCHORS: VClipStageAnchors = {
  actorOrigin: { x: 1.05, y: 0.08, z: -0.2 },
  actorSittingOrigin: { x: 1.15, y: 0.08, z: -0.35 },
  benchPosition: { x: 1.25, y: 0.08, z: -0.35 },
  busStopPosition: { x: 2.9, y: 0.08, z: -4.6 },
  vehicleOrigin: { x: -2.35, y: 0, z: 0 },
  lampPositionsX: 2.05,
  lampBaseZ: [-12, -1.85, 8, 18],
  groundY: 0,
  sidewalkY: 0.08,
};

export function updateVClipCamera(
  camera: THREE.PerspectiveCamera,
  style: VClipCameraStyle,
  action: VClipAction,
  segProgress01: number,
  timeSec: number,
  beatPulse01: number,
  isPortrait: boolean,
  anchors: VClipStageAnchors = DEFAULT_ANCHORS,
  bassPulse01 = beatPulse01,
): void {
  const fn = CAMERA_PLUGINS[style] ?? CAMERA_PLUGINS.wide_establishing;
  fn({ camera, action, segProgress01, timeSec, beatPulse01: Math.max(beatPulse01, bassPulse01 * 0.85), isPortrait, anchors }, _camPos, _camTarget);
  // Subtle organic camera sway & bass-reactive breathing FOV so every second feels alive
  _camPos.x += Math.sin(timeSec * 1.7) * 0.09;
  _camPos.y += Math.cos(timeSec * 1.35) * 0.06;
  const targetFov = 42 - bassPulse01 * 3.1 - beatPulse01 * 0.9 + Math.sin(timeSec * 0.9) * 1.25;
  if (Math.abs(camera.fov - targetFov) > 0.08) {
    camera.fov = targetFov;
    camera.updateProjectionMatrix();
  }
  camera.position.copy(_camPos);
  camera.lookAt(_camTarget);
}
