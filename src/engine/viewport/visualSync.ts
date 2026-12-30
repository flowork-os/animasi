import * as THREE from 'three';
import { getPreset } from '../../sim/catalog.ts';
import type { TerrainState, VisualSettings } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';

export interface VisualSyncDeps {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  nightSkyGroup: THREE.Group;
  rigMap: Map<string, { rig: ModelRig }>;
}

export function applyVisualSettings(
  deps: VisualSyncDeps,
  v: VisualSettings,
  presetId: TerrainState['presetId'],
): void {
  const { renderer, canvas, scene, sun, hemi, nightSkyGroup, rigMap } = deps;
  const preset = getPreset(presetId);
  renderer.toneMappingExposure = v.exposure;
  canvas.style.filter = `contrast(${v.contrast}) saturate(${v.saturation})`;

  const az = THREE.MathUtils.degToRad(v.sunAzimuth);
  const el = THREE.MathUtils.degToRad(v.sunElevation);
  const r = 75;
  sun.position.set(
    Math.cos(el) * Math.sin(az) * r,
    Math.sin(el) * r,
    Math.cos(el) * Math.cos(az) * r,
  );

  let skyHex = preset.skyHorizon;
  let sunHex = '#fff4da';
  let hemiSky = '#c8e4ff';
  let hemiGround = '#6b624d';
  let hemiInt = 0.85;

  if (v.timeOfDay === 'sore') {
    skyHex = '#efc89b';
    sunHex = '#ffd29d';
    hemiSky = '#ffddb8';
    hemiInt = 0.72;
  } else if (v.timeOfDay === 'senja') {
    skyHex = '#a96e7d';
    sunHex = '#ff9a62';
    hemiSky = '#c2838c';
    hemiGround = '#3e3540';
    hemiInt = 0.56;
  } else if (v.timeOfDay === 'malam') {
    skyHex = preset.defaultTimeOfDay === 'malam' ? preset.skyHorizon : '#0f1729';
    sunHex =
      preset.id === 'festival_lampion'
        ? '#e8c49a'
        : preset.id === 'teluk_aurora'
          ? '#66d6d0'
          : preset.id === 'hutan_kunang'
            ? '#6de0c6'
            : '#9ab8eb';
    hemiSky =
      preset.id === 'festival_lampion'
        ? '#2c2052'
        : preset.id === 'teluk_aurora'
          ? '#11414f'
          : preset.id === 'hutan_kunang'
            ? '#123935'
            : '#283d6b';
    hemiGround =
      preset.id === 'festival_lampion'
        ? '#181120'
        : preset.id === 'teluk_aurora'
          ? '#0d1a24'
          : '#0b161a';
    hemiInt = preset.defaultTimeOfDay === 'malam' ? 0.46 : 0.42;
  }

  nightSkyGroup.visible = v.timeOfDay === 'malam';

  if (v.weather === 'mendung' && v.timeOfDay !== 'malam') {
    skyHex = '#9aa6b5';
    sunHex = '#e2e8f0';
    hemiSky = '#aeb8c7';
    hemiInt = 0.9;
  }

  scene.background = new THREE.Color(String(skyHex || '#87ceeb'));
  scene.fog = new THREE.Fog(String(skyHex || '#87ceeb'), Math.max(25, v.fogDistance * 0.42), v.fogDistance);
  sun.color.set(sunHex);
  const effSunIntensity =
    v.timeOfDay === 'malam' && preset.defaultTimeOfDay === 'malam'
      ? Math.max(0.62, Math.min(0.88, v.sunIntensity + 0.18))
      : v.sunIntensity;
  sun.intensity = v.weather === 'mendung' ? effSunIntensity * 0.55 : effSunIntensity;
  sun.shadow.radius = typeof v.shadowSoftness === 'number' ? v.shadowSoftness : 2.5;
  hemi.color.set(hemiSky);
  hemi.groundColor.set(hemiGround);
  hemi.intensity = hemiInt;

  const nightFactor = v.timeOfDay === 'malam' ? 2.6 : v.timeOfDay === 'senja' ? 1.5 : 0.18;
  rigMap.forEach(({ rig }) => {
    for (const bulb of rig.lampBulbMeshes) {
      (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = nightFactor;
    }
  });
}
