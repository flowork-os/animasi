import * as THREE from 'three';
import type { BrandingSettings } from '../../sim/studioPro.ts';
import { createNeonPlanksRig, type NeonPlanksRig } from '../neonPlanks.ts';

export interface WeatherAndNeonHandle {
  WEATHER_COUNT: number;
  weatherPositions: Float32Array;
  weatherColors: Float32Array;
  weatherSpeeds: Float32Array;
  weatherGeo: THREE.BufferGeometry;
  weatherMat: THREE.PointsMaterial;
  weatherPoints: THREE.Points;
  neonStageLight: THREE.PointLight;
  neonPlanks: NeonPlanksRig;
}

export function createWeatherAndNeonSetup(
  scene: THREE.Scene,
  branding?: BrandingSettings,
): WeatherAndNeonHandle {
  const WEATHER_COUNT = 220;
  const weatherPositions = new Float32Array(WEATHER_COUNT * 3);
  const weatherColors = new Float32Array(WEATHER_COUNT * 3);
  const weatherSpeeds = new Float32Array(WEATHER_COUNT);
  for (let i = 0; i < WEATHER_COUNT; i++) {
    weatherPositions[i * 3] = (Math.random() - 0.5) * 95;
    weatherPositions[i * 3 + 1] = Math.random() * 38;
    weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 95;
    weatherSpeeds[i] = 4 + Math.random() * 7;
    weatherColors[i * 3] = 1;
    weatherColors[i * 3 + 1] = 1;
    weatherColors[i * 3 + 2] = 1;
  }

  const weatherGeo = new THREE.BufferGeometry();
  weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
  weatherGeo.setAttribute('color', new THREE.BufferAttribute(weatherColors, 3));
  const weatherMat = new THREE.PointsMaterial({
    size: 0.58,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
  weatherPoints.visible = false;
  scene.add(weatherPoints);

  const neonStageLight = new THREE.PointLight('#ec4899', 0, 90);
  neonStageLight.position.set(0, 18, 0);
  scene.add(neonStageLight);

  const neonPlanks = createNeonPlanksRig(
    branding?.channelName,
    branding?.domainText,
    branding?.domainGlowColor,
    branding?.neonGlowEnabled !== false,
  );
  scene.add(neonPlanks.group);

  return {
    WEATHER_COUNT,
    weatherPositions,
    weatherColors,
    weatherSpeeds,
    weatherGeo,
    weatherMat,
    weatherPoints,
    neonStageLight,
    neonPlanks,
  };
}
