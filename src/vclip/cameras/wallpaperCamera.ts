import * as THREE from 'three';
import {
  computeWallpaperBandLayout,
  type BillboardShotStyle,
} from '../../sim/vclip/index.ts';

const ease = (p: number) => p * p * (3 - 2 * p);

function lockHorizonTarget(camera: THREE.PerspectiveCamera, lookDirX: number, lookDirZ: number, lookDist: number): void {
  const layout = computeWallpaperBandLayout(camera.fov);
  const len = Math.max(1e-4, Math.hypot(lookDirX, lookDirZ));
  const nx = lookDirX / len;
  const nz = lookDirZ / len;
  const lookY = camera.position.y + Math.tan(layout.horizonPitchRad) * lookDist;
  camera.lookAt(camera.position.x + nx * lookDist, lookY, camera.position.z + nz * lookDist);
}

/**
 * Applies the single exact-once (1x) cinematic billboard camera move
 * (`gantry_zoom_in`, `gantry_zoom_out`, or `gantry_orbit`) aimed at the overhead
 * gantry billboard while KEEPING the 34% wallpaper / 66% ground horizon locked!
 */
export function applyBillboardHeroCamera(params: {
  camera: THREE.PerspectiveCamera;
  style: BillboardShotStyle;
  panelCenter: THREE.Vector3;
  panelYaw: number;
  segProgress01: number;
  isPortrait: boolean;
  timeSec: number;
}): void {
  const { camera, style, panelCenter, panelYaw, segProgress01, isPortrait, timeSec } = params;
  const e = ease(Math.max(0, Math.min(1, segProgress01)));
  const portBoost = isPortrait ? 1.48 : 1.0;

  const fx = Math.sin(panelYaw);
  const fz = Math.cos(panelYaw);
  const rx = fz;
  const rz = -fx;

  let dist = 15.0;
  let side = 0;
  let camY = 4.6;
  let fov = isPortrait ? 46 : 42;

  if (style === 'gantry_zoom_in') {
    dist = (24.0 - e * 10.5) * portBoost;
    camY = 4.2 + e * 0.85;
    side = (1 - e) * 1.4;
    fov = (isPortrait ? 46 : 42) - e * 3.0;
  } else if (style === 'gantry_zoom_out') {
    dist = (13.5 + e * 11.0) * portBoost;
    camY = 5.0 - e * 0.8;
    side = e * -1.8;
    fov = (isPortrait ? 43 : 39) + e * 4.0;
  } else {
    const ang = -0.58 + e * 1.16;
    const rad = 16.5 * portBoost;
    const ox = Math.sin(ang) * rad;
    const oz = Math.cos(ang) * rad;
    const rotX = ox * Math.cos(panelYaw) + oz * Math.sin(panelYaw);
    const rotZ = -ox * Math.sin(panelYaw) + oz * Math.cos(panelYaw);
    camera.position.set(
      panelCenter.x + rotX,
      4.65 + Math.sin(e * Math.PI) * 0.55,
      panelCenter.z + rotZ,
    );
    camera.fov = fov;
    camera.updateProjectionMatrix();
    lockHorizonTarget(camera, panelCenter.x - camera.position.x, panelCenter.z - camera.position.z, rad);
    return;
  }

  camera.position.set(
    panelCenter.x + fx * dist + rx * side + Math.sin(timeSec * 0.45) * 0.08,
    camY,
    panelCenter.z + fz * dist + rz * side,
  );
  camera.fov = fov;
  camera.updateProjectionMatrix();
  lockHorizonTarget(camera, panelCenter.x - camera.position.x, panelCenter.z - camera.position.z, dist);
}

/**
 * Strictly locks regular outdoor camera pitch to the Rule #1 horizon split
 * (34% upper wallpaper / 66% textured ground) across all aspect ratios & motion.
 */
export function enforceWallpaperHorizonFraming(
  camera: THREE.PerspectiveCamera,
  focusPos: THREE.Vector3,
  isPortrait: boolean,
): void {
  const dx = camera.position.x - focusPos.x;
  const dz = camera.position.z - focusPos.z;
  const horizDist = Math.max(3.6, Math.hypot(dx, dz));

  const rawAng = Math.atan2(dx, dz);
  const clampedAng = Math.max(-0.92, Math.min(0.92, rawAng));
  const useDist = Math.max(isPortrait ? 6.6 : 5.8, Math.min(13.8, horizDist));
  const cx = focusPos.x + Math.sin(clampedAng) * useDist;
  const cz = focusPos.z + Math.cos(clampedAng) * useDist;

  const desiredY = Math.max(focusPos.y + 1.4, Math.min(isPortrait ? 5.2 : 4.4, focusPos.y + 1.65 + useDist * 0.1));
  camera.position.set(cx, camera.position.y * 0.25 + desiredY * 0.75, cz);

  const dirX = -Math.sin(clampedAng);
  const dirZ = -Math.cos(clampedAng);
  lockHorizonTarget(camera, dirX, dirZ, Math.max(8.0, useDist + 6.0));
}
