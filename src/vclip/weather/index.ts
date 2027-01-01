import * as THREE from 'three';
import type { VClipWeather } from '../../sim/vclip/types.ts';
import { VCLIP_WEATHER_SPECS } from './specs.ts';

export interface VClipWeatherSystem {
  group: THREE.Group;
  update: (weather: VClipWeather, timeSec: number, treble01?: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Deterministic weather plugin host (separated cleanly from camera choreography).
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
    basePositions[i * 3] = x; basePositions[i * 3 + 1] = y; basePositions[i * 3 + 2] = z;
    posArr[i * 3] = x; posArr[i * 3 + 1] = y; posArr[i * 3 + 2] = z;
    seeds[i] = seededRand(i * 7 + 5);
  }

  const pointGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(posArr, 3);
  pointGeo.setAttribute('position', posAttr);
  const pointMat = new THREE.PointsMaterial({ color: '#cbd5e1', size: 0.14, transparent: true, opacity: 0.72, depthWrite: false });
  const points = new THREE.Points(pointGeo, pointMat);
  points.frustumCulled = false;
  group.add(points);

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
  const rainMat = new THREE.LineBasicMaterial({ color: '#c4dbf5', transparent: true, opacity: 0.42, depthWrite: false });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  const lightning = new THREE.PointLight('#e0f2fe', 0, 60);
  lightning.position.set(0, 14, -14);
  group.add(lightning);

  const update = (weather: VClipWeather, timeSec: number, treble01 = 0) => {
    lightning.intensity = 0;
    if (weather === 'none') {
      points.visible = false; rainLines.visible = false; return;
    }
    const sparkle = Math.max(0, Math.min(1, treble01));
    const isRain = weather === 'rain_soft' || weather === 'heavy_storm' || weather === 'sunshower';
    if (isRain) {
      points.visible = weather === 'sunshower';
      rainLines.visible = true;
      const storm = weather === 'heavy_storm';
      const sun = weather === 'sunshower';
      const speed = storm ? 21.5 : sun ? 10.5 : 12.5;
      const streak = storm ? 1.15 : sun ? 0.44 : 0.58;
      rainMat.color.set(sun ? '#fde68a' : storm ? '#bae6fd' : '#c4dbf5');
      rainMat.opacity = (storm ? 0.56 : sun ? 0.28 : 0.36) + sparkle * 0.24;
      for (let i = 0; i < rainCount; i++) {
        const bx = rainSeeds[i * 3], by = rainSeeds[i * 3 + 1], bz = rainSeeds[i * 3 + 2];
        const y = ((by - timeSec * speed) % 11 + 11) % 11;
        const x = bx + Math.sin(i) * (storm ? 0.25 : 0.15);
        const b = i * 6;
        rainVerts[b] = x; rainVerts[b + 1] = y; rainVerts[b + 2] = bz;
        rainVerts[b + 3] = x + (storm ? 0.22 : 0.08);
        rainVerts[b + 4] = y - streak - sparkle * 0.18;
        rainVerts[b + 5] = bz;
      }
      rainAttr.needsUpdate = true;
      if (storm) {
        const cyc = timeSec % 7.5;
        if (cyc > 6.8 && cyc < 7.08) lightning.intensity = 28 * Math.sin(((cyc - 6.8) / 0.28) * Math.PI);
      }
      if (!sun) return;
    } else {
      rainLines.visible = false;
      points.visible = true;
    }
    const specKey = weather === 'sunshower' ? 'dust_golden' : weather;
    const spec = VCLIP_WEATHER_SPECS[specKey] ?? VCLIP_WEATHER_SPECS.lantern_rise;
    pointMat.color.set(spec.color);
    pointMat.size = spec.size * (1 + sparkle * 0.58);
    pointMat.opacity = Math.min(0.98, spec.opacity + sparkle * 0.22);
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const yRaw = basePositions[i * 3 + 1] - timeSec * spec.fallSpeed * (0.7 + s * 0.6);
      posArr[i * 3] = basePositions[i * 3] + Math.sin(timeSec * (0.8 + s * 0.7) + s * 6.28) * (spec.drift + sparkle * 0.16);
      posArr[i * 3 + 1] = ((yRaw % 11) + 11) % 11;
      posArr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(timeSec * (0.6 + s * 0.5) + s * 5.1) * spec.drift * 0.7;
    }
    posAttr.needsUpdate = true;
  };

  return {
    group, update,
    dispose: () => { pointGeo.dispose(); pointMat.dispose(); rainGeo.dispose(); rainMat.dispose(); },
  };
}
