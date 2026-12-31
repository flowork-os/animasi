import * as THREE from 'three';
import type { VClipAction, VClipCameraStyle, VClipWeather } from '../../sim/vclip/index.ts';

export interface VClipWeatherSystem {
  group: THREE.Group;
  update: (weather: VClipWeather, timeSec: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Deterministic particle weather system so scrubbing and offline MP4 rendering stay identical.
 */
export function createVClipWeatherSystem(isSoftwareGl: boolean): VClipWeatherSystem {
  const group = new THREE.Group();
  const count = isSoftwareGl ? 140 : 380;

  const basePositions = new Float32Array(count * 3);
  const posArr = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = (seededRand(i * 3 + 1) - 0.5) * 24;
    const y = seededRand(i * 3 + 2) * 11;
    const z = (seededRand(i * 3 + 3) - 0.5) * 24;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
    posArr[i * 3] = x;
    posArr[i * 3 + 1] = y;
    posArr[i * 3 + 2] = z;
    seeds[i] = seededRand(i * 7 + 5);
  }

  const pointGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(posArr, 3);
  pointGeo.setAttribute('position', posAttr);

  const pointMat = new THREE.PointsMaterial({
    color: '#cbd5e1',
    size: 0.14,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  const points = new THREE.Points(pointGeo, pointMat);
  points.frustumCulled = false;
  group.add(points);

  // Separate soft vertical rain streaks so rain feels distinctly cinematic
  const rainCount = isSoftwareGl ? 120 : 280;
  const rainVerts = new Float32Array(rainCount * 6);
  const rainSeeds = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainSeeds[i * 3] = (seededRand(i * 11 + 1) - 0.5) * 22;
    rainSeeds[i * 3 + 1] = seededRand(i * 11 + 2) * 11;
    rainSeeds[i * 3 + 2] = (seededRand(i * 11 + 3) - 0.5) * 22;
  }
  const rainGeo = new THREE.BufferGeometry();
  const rainAttr = new THREE.BufferAttribute(rainVerts, 3);
  rainGeo.setAttribute('position', rainAttr);
  const rainMat = new THREE.LineBasicMaterial({
    color: '#c4dbf5',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  const update = (weather: VClipWeather, timeSec: number) => {
    if (weather === 'none') {
      points.visible = false;
      rainLines.visible = false;
      return;
    }

    if (weather === 'rain_soft') {
      points.visible = false;
      rainLines.visible = true;
      for (let i = 0; i < rainCount; i++) {
        const bx = rainSeeds[i * 3];
        const by = rainSeeds[i * 3 + 1];
        const bz = rainSeeds[i * 3 + 2];
        const y = ((by - timeSec * 12.5) % 11 + 11) % 11;
        const x = bx + Math.sin(i) * 0.15;
        const base = i * 6;
        rainVerts[base] = x;
        rainVerts[base + 1] = y;
        rainVerts[base + 2] = bz;
        rainVerts[base + 3] = x + 0.08;
        rainVerts[base + 4] = y - 0.58;
        rainVerts[base + 5] = bz;
      }
      rainAttr.needsUpdate = true;
      return;
    }

    rainLines.visible = false;
    points.visible = true;

    let fallSpeed = 0.8;
    let drift = 0.6;
    if (weather === 'sakura_petals') {
      pointMat.color.set('#f7b2c9');
      pointMat.size = 0.19;
      pointMat.opacity = 0.88;
      fallSpeed = 1.05;
      drift = 1.1;
    } else if (weather === 'snow_drift') {
      pointMat.color.set('#eef6ff');
      pointMat.size = 0.16;
      pointMat.opacity = 0.85;
      fallSpeed = 0.85;
      drift = 0.7;
    } else if (weather === 'dust_golden') {
      pointMat.color.set('#fcd996');
      pointMat.size = 0.13;
      pointMat.opacity = 0.65;
      fallSpeed = -0.18;
      drift = 0.45;
    } else {
      // lantern_rise
      pointMat.color.set('#ffba5a');
      pointMat.size = 0.34;
      pointMat.opacity = 0.92;
      fallSpeed = -0.75;
      drift = 0.35;
    }

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const bz = basePositions[i * 3 + 2];
      const yRaw = by - timeSec * fallSpeed * (0.7 + s * 0.6);
      const y = ((yRaw % 11) + 11) % 11;
      const swayX = Math.sin(timeSec * (0.8 + s * 0.7) + s * 6.28) * drift;
      const swayZ = Math.cos(timeSec * (0.6 + s * 0.5) + s * 5.1) * drift * 0.7;
      posArr[i * 3] = bx + swayX;
      posArr[i * 3 + 1] = y;
      posArr[i * 3 + 2] = bz + swayZ;
    }
    posAttr.needsUpdate = true;
  };

  const dispose = () => {
    pointGeo.dispose();
    pointMat.dispose();
    rainGeo.dispose();
    rainMat.dispose();
  };

  return { group, update, dispose };
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

/**
 * Choreographs smooth cinematic camera framing per action, camera preset, and beat pulse.
 */
export function updateVClipCamera(
  camera: THREE.PerspectiveCamera,
  style: VClipCameraStyle,
  action: VClipAction,
  segProgress01: number,
  timeSec: number,
  beatPulse01: number,
  isPortrait: boolean,
): void {
  const isCar = action === 'drive_cruise' || action === 'car_window_view';
  const isSitting = action === 'sit_bench' || action === 'sit_think';
  const p = segProgress01;
  const distMul = isPortrait ? 1.32 : 1.0;

  if (isCar) {
    _camTarget.set(-2.35, 1.04, 0.0);
    if (style === 'car_side_rig') {
      _camPos.set(-2.35 - (3.1 * distMul + p * 0.35), 1.38 + Math.sin(timeSec * 0.6) * 0.06, 0.95 - p * 0.8);
    } else if (style === 'low_hero') {
      _camPos.set(-2.35 + (-2.4 + p * 0.9) * distMul, 0.92, 4.1 * distMul);
    } else {
      _camPos.set(-2.35 + (-3.4 + p * 1.2) * distMul, 1.85, 4.0 * distMul);
    }
  } else {
    const baseY = isSitting ? 0.96 : 1.24;
    const focusX = isSitting ? 1.15 : 1.05;
    _camTarget.set(focusX, baseY + 0.12, -0.35);

    switch (style) {
      case 'side_track':
        _camPos.set((-2.6 + Math.sin(timeSec * 0.35) * 0.25) * distMul, baseY + 0.3, -1.2 + p * 1.4);
        break;
      case 'over_shoulder':
        _camPos.set((2.6 + p * 0.25) * distMul, baseY + 0.52, -2.85 * distMul);
        _camTarget.set(-0.6, baseY + 0.1, 1.4);
        break;
      case 'low_hero':
        _camPos.set((-2.0 + p * 0.65) * distMul, 0.82, 2.8 * distMul);
        _camTarget.set(focusX, baseY + 0.25, -0.25);
        break;
      case 'orbit_chorus': {
        const ang = -1.6 + p * 1.8 + timeSec * 0.14;
        const rad = 4.25 * distMul - beatPulse01 * 0.14;
        _camPos.set(focusX + Math.sin(ang) * rad, baseY + 0.62 + Math.sin(timeSec * 0.5) * 0.12, -0.25 + Math.cos(ang) * rad);
        break;
      }
      case 'wide_establishing':
      default:
        _camPos.set((-3.0 + p * 0.55) * distMul, baseY + 0.55, (3.25 - p * 0.5) * distMul);
        break;
    }
  }

  camera.position.copy(_camPos);
  camera.lookAt(_camTarget);
}
