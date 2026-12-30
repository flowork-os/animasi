import * as THREE from 'three';
import { stepLightningState, type LightningState } from '../../sim/realism.ts';
import type { SpellingLayout } from '../../sim/spelling.ts';
import { getThemeEffectConfig, type SceneThemeEffect } from '../../sim/studioPro.ts';
import { getBiomeVisualConfig } from '../../sim/traffic.ts';
import type { TerrainState, VisualSettings } from '../../sim/types.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface WeatherAndNeonState {
  appliedWeatherMode: SceneThemeEffect;
  lightningState: LightningState;
}

export interface WeatherAndNeonDeps {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  weatherCount: number;
  weatherSpeeds: Float32Array;
  weatherGeo: THREE.BufferGeometry;
  weatherMat: THREE.PointsMaterial;
  weatherPoints: THREE.Points;
  rainStreakTex: THREE.Texture;
  softSnowTex: THREE.Texture;
  neonStageLight: THREE.PointLight;
  neonPlanks: {
    updateChannelName: (name?: string) => void;
    updateDomainPlank: (text?: string, glowColor?: string, enabled?: boolean) => void;
    updatePulse: (elapsed: number) => void;
  };
  adBillboardEntries: Map<string, AdBillboardEntry>;
  syncVisual: (v: VisualSettings, presetId: TerrainState['presetId']) => void;
  syncAdBillboards: (force?: boolean, activeSpellingLayout?: SpellingLayout | null) => void;
}

export function stepWeatherAndNeon(
  deps: WeatherAndNeonDeps,
  state: WeatherAndNeonState,
  cur: SimulatorViewportProps,
  spellingLayout: SpellingLayout | null,
  dt: number,
  clockElapsed: number,
): void {
  const autoSnowBiome = getBiomeVisualConfig(cur.terrain.presetId).autoSnow;
  const wEffect: SceneThemeEffect =
    cur.themeEffect && cur.themeEffect !== 'none'
      ? cur.themeEffect
      : autoSnowBiome
        ? 'snow'
        : 'none';
  const wCfg = getThemeEffectConfig(wEffect);
  if (wEffect !== state.appliedWeatherMode) {
    state.appliedWeatherMode = wEffect;
    if (wCfg.skyTint) {
      deps.scene.background = new THREE.Color(wCfg.skyTint);
      deps.scene.fog = new THREE.Fog(wCfg.fogTint ?? wCfg.skyTint, 30, Math.max(120, cur.visual.fogDistance * 0.85));
    } else {
      deps.syncVisual(cur.visual, cur.terrain.presetId);
    }
    const colAttr = deps.weatherGeo.getAttribute('color') as THREE.BufferAttribute;
    const rbCols = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
    const tmpC = new THREE.Color();
    for (let i = 0; i < deps.weatherCount; i++) {
      if (wEffect === 'snow') tmpC.set('#ffffff');
      else if (wEffect === 'storm') tmpC.set('#bae6fd');
      else if (wEffect === 'rainbow_rain' || wEffect === 'neon_party') tmpC.set(rbCols[i % rbCols.length]);
      else tmpC.set('#ffffff');
      colAttr.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
    }
    colAttr.needsUpdate = true;
    deps.weatherMat.map =
      wEffect === 'storm' || wEffect === 'rainbow_rain'
        ? deps.rainStreakTex
        : wEffect === 'snow'
          ? deps.softSnowTex
          : null;
    deps.weatherMat.alphaTest = 0;
    deps.weatherMat.size = wEffect === 'snow' ? 0.62 : wEffect === 'storm' ? 1.85 : wEffect === 'rainbow_rain' ? 1.35 : 0.85;
    deps.weatherMat.opacity = wEffect === 'storm' ? 0.72 : 0.88;
    deps.weatherMat.needsUpdate = true;
    deps.weatherPoints.visible = wEffect !== 'none';
    deps.neonStageLight.intensity = wEffect === 'neon_party' ? 3.5 : 0;
    if (wEffect === 'neon_party') {
      deps.sun.intensity = Math.min(deps.sun.intensity, 0.55);
      deps.hemi.intensity = 0.35;
    } else if (wEffect === 'storm') {
      deps.sun.intensity = 0.55;
      deps.hemi.intensity = 0.48;
    }
  }
  deps.neonPlanks.updateChannelName(cur.brandingSettings?.channelName);
  deps.neonPlanks.updateDomainPlank(
    cur.brandingSettings?.domainText,
    cur.brandingSettings?.domainGlowColor,
    cur.brandingSettings?.neonGlowEnabled !== false,
  );
  deps.neonPlanks.updatePulse(clockElapsed);
  deps.syncAdBillboards(false, spellingLayout);
  const adNightFactor = cur.visual.timeOfDay === 'malam' ? 1 : cur.visual.timeOfDay === 'senja' ? 0.55 : 0.08;
  deps.adBillboardEntries.forEach((entry) => entry.rig.setLitBoost(adNightFactor));

  if (wEffect !== 'none') {
    const pAttr = deps.weatherGeo.getAttribute('position') as THREE.BufferAttribute;
    const fallMul = wEffect === 'storm' ? 3.8 : wEffect === 'rainbow_rain' ? 2.8 : wEffect === 'snow' ? 0.65 : -0.35;
    for (let i = 0; i < deps.weatherCount; i++) {
      let py = pAttr.getY(i) - deps.weatherSpeeds[i] * fallMul * dt;
      let px = pAttr.getX(i) + (wEffect === 'snow' ? Math.sin(clockElapsed + i) * 0.7 * dt : wEffect === 'storm' ? -2.2 * dt : 0);
      if (py < 0) {
        py = 36;
        px = (Math.random() - 0.5) * 95;
      } else if (py > 38) {
        py = 1;
      }
      pAttr.setXY(i, px, py);
    }
    pAttr.needsUpdate = true;
    if (wEffect === 'neon_party') {
      const hue = (clockElapsed * 0.25) % 1;
      deps.neonStageLight.color.setHSL(hue, 0.9, 0.6);
      deps.neonStageLight.position.set(Math.sin(clockElapsed * 0.8) * 18, 16, Math.cos(clockElapsed * 0.8) * 18);
    }
  }
  state.lightningState = stepLightningState(state.lightningState, clockElapsed, dt, wEffect === 'storm');
  if (wEffect === 'storm') {
    if (state.lightningState.justStruck) cur.audioEngine.playThunder();
    const baseBg = new THREE.Color('#334155');
    const flashCol = new THREE.Color('#e2e8f0');
    deps.scene.background = baseBg.lerp(flashCol, state.lightningState.flashIntensity * 0.75);
    deps.hemi.intensity = 0.48 + state.lightningState.flashIntensity * 1.9;
  }
}
