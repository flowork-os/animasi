import * as THREE from 'three';
import type { VClipAction, VClipCameraStyle } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { isSittingVClipAction } from '../actions/index.ts';
import { EXTRA_CAMERA_PLUGINS, type ExtraCameraId } from './extraCameras.ts';
import type { VClipAngleProfile } from '../../sim/vclip/angleProfiles.ts';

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

const ease = (p: number) => p * p * (3 - 2 * p);

function focusFor(action: VClipAction, anchors: VClipStageAnchors): { x: number; y: number; z: number; isCar: boolean } {
  const isCar = action === 'drive_cruise' || action === 'car_window_view' || action === 'roll_car_window';
  if (isCar) return { x: anchors.vehicleOrigin.x, y: 1.24, z: anchors.vehicleOrigin.z, isCar: true };
  const isSit = isSittingVClipAction(action);
  return { x: isSit ? anchors.actorSittingOrigin.x : anchors.actorOrigin.x, y: isSit ? 1.02 : 1.26, z: -0.3, isCar: false };
}

const CAMERA_PLUGINS: Record<VClipCameraStyle, CameraFn> = {
  // High-to-low descending crane sweep revealing the map down onto the hero
  wide_establishing: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.3 : 1.0;
    const f = focusFor(action, anchors);
    target.set(f.x, f.y, f.z);
    if (f.isCar) {
      pos.set(f.x + (-5.8 + e * 2.2) * d, 2.3 - e * 0.95, (7.0 - e * 2.1) * d);
    } else {
      pos.set(f.x + (-3.4 + e * 1.4) * d, 3.1 - e * 1.55, (4.8 - e * 1.9) * d);
    }
  },
  // True parallel horizontal Steadicam dolly slide along the actor/road axis
  side_track: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.3 : 1.0;
    const f = focusFor(action, anchors);
    target.set(f.x, f.y + 0.08, f.z - 0.6 + e * 1.2);
    pos.set(f.x - 3.3 * d, f.y + 0.16, -2.2 + e * 4.4);
  },
  // Tight intimate over-shoulder push-in looking past hero toward horizon
  over_shoulder: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.28 : 1.0;
    const f = focusFor(action, anchors);
    pos.set(f.x + (1.9 - e * 0.75) * d, f.y + 0.56 - e * 0.2, f.z - (2.9 - e * 1.1) * d);
    target.set(f.x - 0.6, f.y + 0.06, f.z + 1.8);
  },
  // Dramatic upward pedestal rise from ground asphalt tilting up at the hero
  low_hero: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.3 : 1.0;
    const f = focusFor(action, anchors);
    target.set(f.x, f.y + 0.18 + e * 0.14, f.z);
    if (f.isCar) {
      pos.set(f.x - 3.6 * d, 0.52 + e * 1.15, (5.8 - e * 1.6) * d);
    } else {
      pos.set(f.x - 1.9 * d, 0.48 + e * 1.18, (3.2 - e * 0.9) * d);
    }
  },
  // Half-arc sweeping boom (rises mid-shot, NOT a flat endless spinning circle)
  orbit_chorus: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.32 : 1.0;
    const f = focusFor(action, anchors);
    const ang = -1.15 + e * 2.1;
    const rad = (f.isCar ? 6.2 : 3.5) * d - Math.sin(e * Math.PI) * 0.5;
    target.set(f.x, f.y + 0.08, f.z);
    pos.set(f.x + Math.sin(ang) * rad, f.y + (f.isCar ? 0.55 : 0.32) + Math.sin(e * Math.PI) * 1.25, f.z + Math.cos(ang) * rad);
  },
  // Authentic low rolling-shot rig aimed straight through the open side window at driver's torso & face
  car_side_rig: ({ segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.24 : 1.0;
    const vx = anchors.vehicleOrigin.x;
    const vz = anchors.vehicleOrigin.z;
    target.set(vx - 0.34, 1.28, vz - 0.08);
    pos.set(vx - (3.45 - e * 0.4) * d, 1.3 + Math.sin(e * Math.PI) * 0.08, vz + (1.25 - e * 1.9) * d);
  },
  // Pure straight frontal dolly push-in into hero close-up
  dolly_push: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.28 : 1.0;
    const f = focusFor(action, anchors);
    target.set(f.x, f.y + 0.14, f.z);
    if (f.isCar) {
      pos.set(f.x - 1.1 * d, 1.56 - e * 0.16, f.z + (7.0 - e * 3.1) * d);
    } else {
      pos.set(f.x - 0.35 * d, f.y + 0.18 - e * 0.08, f.z + (4.2 - e * 2.15) * d);
    }
  },
  // Dramatic boom-up & pull-back crane reveal soaring above the street/map
  crane_reveal: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.32 : 1.0;
    const f = focusFor(action, anchors);
    target.set(f.x, f.y - e * 0.18, f.z);
    pos.set(f.x + (1.2 + e * 2.8) * d, f.y + 0.25 + e * 3.4, f.z + (2.6 + e * 4.4) * d);
  },
  // Hood / windshield cockpit POV peering straight inside at driver & passenger upper body
  cockpit_hood: ({ segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.18 : 1.0;
    const vx = anchors.vehicleOrigin.x;
    const vz = anchors.vehicleOrigin.z;
    target.set(vx - 0.3 + e * 0.22, 1.28, vz - 0.14);
    pos.set(vx - 0.42 + e * 0.56, 1.34 - e * 0.04, vz + (2.4 - e * 0.22) * d);
  },
  // Dynamic diagonal flyby sweeping at cabin height for cars, higher arc for pedestrians
  diagonal_flyby: ({ action, segProgress01, isPortrait, anchors }, pos, target) => {
    const e = ease(segProgress01);
    const d = isPortrait ? 1.32 : 1.0;
    const f = focusFor(action, anchors);
    target.set(f.x, f.y + 0.06, f.z);
    const span = f.isCar ? 6.0 : 4.2;
    const topH = f.isCar ? 0.95 : 2.35;
    const drop = f.isCar ? 0.55 : 1.7;
    pos.set(f.x + (span * 0.85 - e * span * 1.65) * d, f.y + topH - e * drop, f.z + (span * 0.75 - e * span * 1.4) * d);
  },
  dolly_zoom: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.dolly_zoom(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  pedestal_rise: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.pedestal_rise(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  silhouette_backtrack: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.silhouette_backtrack(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  rack_focus_closeup: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.rack_focus_closeup(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.24 : 1.0, pos, target); },
  topdown_drone: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.topdown_drone(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.32 : 1.0, pos, target); },
  low_wheel_chase: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.low_wheel_chase(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.26 : 1.0, pos, target); },
  foreground_prop_reveal: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.foreground_prop_reveal(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  low_chase_side_pan: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.low_chase_side_pan(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  through_object_peek: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.through_object_peek(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  pullback_env_reveal: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.pullback_env_reveal(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  diagonal_leading_track: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.diagonal_leading_track(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
  over_shoulder_follow: (ctx, pos, target) => { EXTRA_CAMERA_PLUGINS.over_shoulder_follow(ctx, focusFor(ctx.action, ctx.anchors), ease(ctx.segProgress01), ctx.isPortrait ? 1.28 : 1.0, pos, target); },
};

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _smoothPos = new THREE.Vector3();
const _smoothTarget = new THREE.Vector3();
let _camPrimed = false;
let _lastShotKey = '';
let _lastTimeSec = -999;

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
  angleProfile?: VClipAngleProfile,
): void {
  const extraFn = (EXTRA_CAMERA_PLUGINS as Record<string, typeof EXTRA_CAMERA_PLUGINS[ExtraCameraId]>)[style];
  const ctx: VClipCameraContext = { camera, action, segProgress01, timeSec, beatPulse01, isPortrait, anchors };
  const focus = focusFor(action, anchors);
  const customFov = extraFn
    ? extraFn(ctx, focus, ease(segProgress01), isPortrait ? 1.28 : 1.0, _camPos, _camTarget)
    : undefined;
  if (!extraFn) {
    const fn = CAMERA_PLUGINS[style] ?? CAMERA_PLUGINS.wide_establishing;
    fn(ctx, _camPos, _camTarget);
  }
  if (angleProfile && !focus.isCar) {
    const dx = _camPos.x - _camTarget.x;
    const dz = _camPos.z - _camTarget.z;
    const baseDist = Math.max(2.0, Math.hypot(dx, dz));
    const wideBoost = angleProfile.angleClass === 'ultra_wide_vista' ? 1.55 : angleProfile.angleClass === 'side_long_lens' ? 1.45 : 1.0;
    const newDist = Math.max(1.9, Math.min(22.0, baseDist * angleProfile.spec.distMul * wideBoost));
    const rotRad = angleProfile.azimuthRad * angleProfile.sideSign;
    const c = Math.cos(rotRad), s = Math.sin(rotRad);
    const rx = ((dx * c - dz * s) / baseDist) * newDist;
    const rz = ((dx * s + dz * c) / baseDist) * newDist;
    _camPos.x = _camTarget.x + rx;
    _camPos.z = _camTarget.z + rz;
    const maxCamY = angleProfile.angleClass === 'elevated_aerial' ? 8.5 : angleProfile.angleClass === 'ultra_wide_vista' ? 5.2 : 3.4;
    const elevBoost = angleProfile.angleClass === 'elevated_aerial' ? 2.6 : 0;
    _camPos.y = Math.max(0.42, Math.min(maxCamY, _camPos.y + angleProfile.spec.heightOffsetM + elevBoost));
    _camTarget.y += angleProfile.angleClass === 'elevated_aerial' ? 0.05 : 0.22;
    _camTarget.x += angleProfile.spec.ruleOfThirdsX * (isPortrait ? 0.35 : 0.65);
  }
  _camPos.x += Math.sin(timeSec * 0.52) * 0.028;
  _camPos.y += Math.cos(timeSec * 0.44) * 0.018;
  const baseFov = angleProfile ? angleProfile.fov : (typeof customFov === 'number' ? customFov : 42);
  const targetFov = baseFov - bassPulse01 * 1.4 + Math.sin(timeSec * 0.45) * 0.45;
  const isTimeJump = Math.abs(timeSec - _lastTimeSec) > 0.25;
  camera.fov = isTimeJump ? targetFov : camera.fov + (targetFov - camera.fov) * 0.14;
  camera.updateProjectionMatrix();

  const shotKey = `${style}|${action}|${isPortrait ? 'P' : 'L'}|${angleProfile?.angleClass ?? 'std'}`;
  const isNewShot = !_camPrimed || isTimeJump || shotKey !== _lastShotKey || _smoothPos.distanceToSquared(_camPos) > 80;
  if (isNewShot) {
    _smoothPos.copy(_camPos);
    _smoothTarget.copy(_camTarget);
    _camPrimed = true;
    _lastShotKey = shotKey;
  } else {
    _smoothPos.lerp(_camPos, 0.22);
    _smoothTarget.lerp(_camTarget, 0.22);
  }
  _lastTimeSec = timeSec;
  camera.position.copy(_smoothPos);
  camera.lookAt(_smoothTarget);
}
