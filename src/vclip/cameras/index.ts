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
  wide_establishing: ({ action, segProgress01: p, isPortrait, anchors }, pos, target) => {
    const isCar = action === 'drive_cruise' || action === 'car_window_view';
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const d = isPortrait ? 1.32 : 1.0;
    if (isCar) {
      target.set(anchors.vehicleOrigin.x, 0.96, anchors.vehicleOrigin.z);
      pos.set(anchors.vehicleOrigin.x + (-4.1 + p * 1.2) * d, 1.98, 4.9 * d);
    } else {
      const baseY = isSit ? 0.96 : 1.24;
      const fx = isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
      target.set(fx, baseY + 0.12, -0.35);
      pos.set((-3.0 + p * 0.55) * d, baseY + 0.55, (3.25 - p * 0.5) * d);
    }
  },
  side_track: ({ action, segProgress01: p, timeSec, isPortrait, anchors }, pos, target) => {
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const d = isPortrait ? 1.32 : 1.0;
    const baseY = isSit ? 0.96 : 1.24;
    const fx = isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
    target.set(fx, baseY + 0.12, -0.35);
    pos.set((-2.6 + Math.sin(timeSec * 0.35) * 0.25) * d, baseY + 0.3, -1.2 + p * 1.4);
  },
  over_shoulder: ({ action, segProgress01: p, isPortrait }, pos, target) => {
    const baseY = action === 'sit_bench' || action === 'sit_think' ? 0.96 : 1.24;
    const d = isPortrait ? 1.32 : 1.0;
    pos.set((2.6 + p * 0.25) * d, baseY + 0.52, -2.85 * d);
    target.set(-0.6, baseY + 0.1, 1.4);
  },
  low_hero: ({ action, segProgress01: p, isPortrait, anchors }, pos, target) => {
    const isCar = action === 'drive_cruise' || action === 'car_window_view';
    const d = isPortrait ? 1.32 : 1.0;
    if (isCar) {
      target.set(anchors.vehicleOrigin.x, 1.04, anchors.vehicleOrigin.z);
      pos.set(anchors.vehicleOrigin.x + (-2.4 + p * 0.9) * d, 0.92, 4.1 * d);
    } else {
      const isSit = action === 'sit_bench' || action === 'sit_think';
      const baseY = isSit ? 0.96 : 1.24;
      target.set(isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x, baseY + 0.25, -0.25);
      pos.set((-2.0 + p * 0.65) * d, 0.82, 2.8 * d);
    }
  },
  orbit_chorus: ({ action, segProgress01: p, timeSec, beatPulse01, isPortrait, anchors }, pos, target) => {
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const baseY = isSit ? 0.96 : 1.24;
    const fx = isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x;
    const d = isPortrait ? 1.32 : 1.0;
    const ang = -1.6 + p * 1.8 + timeSec * 0.14;
    const rad = 4.25 * d - beatPulse01 * 0.14;
    target.set(fx, baseY + 0.12, -0.35);
    pos.set(fx + Math.sin(ang) * rad, baseY + 0.62 + Math.sin(timeSec * 0.5) * 0.12, -0.25 + Math.cos(ang) * rad);
  },
  car_side_rig: ({ segProgress01: p, timeSec, isPortrait, anchors }, pos, target) => {
    const d = isPortrait ? 1.32 : 1.0;
    target.set(anchors.vehicleOrigin.x, 1.04, anchors.vehicleOrigin.z);
    pos.set(anchors.vehicleOrigin.x - (3.1 * d + p * 0.35), 1.38 + Math.sin(timeSec * 0.6) * 0.06, 0.95 - p * 0.8);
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
): void {
  const fn = CAMERA_PLUGINS[style] ?? CAMERA_PLUGINS.wide_establishing;
  fn({ camera, action, segProgress01, timeSec, beatPulse01, isPortrait, anchors }, _camPos, _camTarget);
  camera.position.copy(_camPos);
  camera.lookAt(_camTarget);
}
