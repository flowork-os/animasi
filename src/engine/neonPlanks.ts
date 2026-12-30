import * as THREE from 'three';
import {
  computeNeonPlanksLayout,
  normalizeNeonChannelName,
  normalizeNeonColor,
  normalizeNeonDomainText,
} from './neon/layout.ts';
import {
  createNeonHaloTexture,
  paintNeonCtaCanvas,
  paintNeonDomainCanvas,
} from './neon/canvasPaint.ts';
import { buildBillboardFrame } from './neon/billboardFrame.ts';

export {
  NEON_BRAND_DOMAIN,
  NEON_DEFAULT_DOMAIN_COLOR,
  NEON_CTA_HEADLINE,
  PROTECTED_BRANDING_PLANK_KEYS,
  isProtectedBrandingPlank,
  NEON_COLOR_PRESETS,
  normalizeNeonChannelName,
  normalizeNeonDomainText,
  normalizeNeonColor,
  hexToRgb,
  computeNeonPlanksLayout,
  buildNeonPlanksSpec,
  type NeonPlankPlacement,
  type NeonPlanksSpec,
} from './neon/layout.ts';

export interface NeonPlanksRig {
  group: THREE.Group;
  domainPlank: THREE.Group;
  ctaPlank: THREE.Group;
  domainGlowMat: THREE.MeshBasicMaterial;
  ctaGlowMat: THREE.MeshBasicMaterial;
  domainHaloMat: THREE.MeshBasicMaterial;
  ctaHaloMat: THREE.MeshBasicMaterial;
  domainLight: THREE.PointLight;
  ctaLight: THREE.PointLight;
  domainCanvas: HTMLCanvasElement;
  domainTexture: THREE.CanvasTexture;
  ctaCanvas: HTMLCanvasElement;
  ctaTexture: THREE.CanvasTexture;
  lastChannelText: string;
  lastDomainText: string;
  lastDomainColor: string;
  lastGlowEnabled: boolean;
  updateChannelName: (rawName?: string) => void;
  updateDomainPlank: (rawText?: string, rawColor?: string, glowEnabled?: boolean) => void;
  updatePlacement: (terrainSize: number, getGroundY: (x: number, z: number) => number) => void;
  updatePulse: (elapsed: number) => void;
  dispose: () => void;
}

export function createNeonPlanksRig(
  initialChannelName?: string,
  initialDomainText?: string,
  initialDomainGlowColor?: string,
  initialGlowEnabled = true,
): NeonPlanksRig {
  const group = new THREE.Group();
  group.name = 'mandatory_neon_planks';
  const haloTexture = createNeonHaloTexture();
  const startDomain = normalizeNeonDomainText(initialDomainText);
  const startDomainColor = normalizeNeonColor(initialDomainGlowColor);
  const startGlowEnabled = initialGlowEnabled !== false;

  const domainCanvas = document.createElement('canvas');
  domainCanvas.width = 1024;
  domainCanvas.height = 288;
  paintNeonDomainCanvas(domainCanvas, startDomain, startDomainColor, startGlowEnabled);
  const domainTexture = new THREE.CanvasTexture(domainCanvas);
  domainTexture.colorSpace = THREE.SRGBColorSpace;
  domainTexture.anisotropy = 4;

  const ctaCanvas = document.createElement('canvas');
  ctaCanvas.width = 1024;
  ctaCanvas.height = 288;
  const startChannel = normalizeNeonChannelName(initialChannelName);
  paintNeonCtaCanvas(ctaCanvas, startChannel, startGlowEnabled);
  const ctaTexture = new THREE.CanvasTexture(ctaCanvas);
  ctaTexture.colorSpace = THREE.SRGBColorSpace;
  ctaTexture.anisotropy = 4;

  const left = buildBillboardFrame(domainTexture, haloTexture, startDomainColor);
  left.group.name = 'neon_plank_floworkos';
  const right = buildBillboardFrame(ctaTexture, haloTexture, '#ff2bd6');
  right.group.name = 'neon_plank_cta';
  group.add(left.group, right.group);

  let lastChannelText = startChannel;
  let lastDomainText = startDomain;
  let lastDomainColor = startDomainColor;
  let lastGlowEnabled = startGlowEnabled;

  const applyDomainVisualColor = (hex: string, glowOn: boolean) => {
    const colorObj = new THREE.Color(hex);
    left.glowMat.color.copy(colorObj);
    left.haloMat.color.copy(colorObj);
    left.frontVeilMat.color.copy(colorObj);
    left.cornerMat.color.copy(colorObj);
    left.pointLightFront.color.copy(colorObj);
    left.haloMat.visible = glowOn;
    left.frontVeilMat.visible = glowOn;
    left.coreMat.visible = glowOn;
    right.haloMat.visible = glowOn;
    right.frontVeilMat.visible = glowOn;
    right.coreMat.visible = glowOn;
  };
  applyDomainVisualColor(startDomainColor, startGlowEnabled);

  return {
    group,
    domainPlank: left.group,
    ctaPlank: right.group,
    domainGlowMat: left.glowMat,
    ctaGlowMat: right.glowMat,
    domainHaloMat: left.haloMat,
    ctaHaloMat: right.haloMat,
    domainLight: left.pointLightFront,
    ctaLight: right.pointLightFront,
    domainCanvas,
    domainTexture,
    ctaCanvas,
    ctaTexture,
    get lastChannelText() { return lastChannelText; },
    get lastDomainText() { return lastDomainText; },
    get lastDomainColor() { return lastDomainColor; },
    get lastGlowEnabled() { return lastGlowEnabled; },
    updateChannelName(rawName?: string) {
      const next = normalizeNeonChannelName(rawName);
      if (next === lastChannelText) return;
      lastChannelText = next;
      paintNeonCtaCanvas(ctaCanvas, next, lastGlowEnabled);
      ctaTexture.needsUpdate = true;
    },
    updateDomainPlank(rawText?: string, rawColor?: string, glowEnabled = true) {
      const nextText = normalizeNeonDomainText(rawText);
      const nextColor = normalizeNeonColor(rawColor);
      const nextGlow = glowEnabled !== false;
      const glowChanged = nextGlow !== lastGlowEnabled;
      if (nextText === lastDomainText && nextColor === lastDomainColor && !glowChanged) return;
      lastDomainText = nextText;
      lastDomainColor = nextColor;
      lastGlowEnabled = nextGlow;
      paintNeonDomainCanvas(domainCanvas, nextText, nextColor, nextGlow);
      domainTexture.needsUpdate = true;
      applyDomainVisualColor(nextColor, nextGlow);
      if (glowChanged) {
        paintNeonCtaCanvas(ctaCanvas, lastChannelText, nextGlow);
        ctaTexture.needsUpdate = true;
      }
    },
    updatePlacement(terrainSize: number, getGroundY: (x: number, z: number) => number) {
      const { leftPlank, rightPlank } = computeNeonPlanksLayout(terrainSize);
      left.group.position.set(leftPlank.x, getGroundY(leftPlank.x, leftPlank.z), leftPlank.z);
      left.group.rotation.y = leftPlank.rotY;
      right.group.position.set(rightPlank.x, getGroundY(rightPlank.x, rightPlank.z), rightPlank.z);
      right.group.rotation.y = rightPlank.rotY;
    },
    updatePulse(elapsed: number) {
      if (!lastGlowEnabled) {
        left.glowMat.opacity = 0.42; right.glowMat.opacity = 0.42;
        left.cornerMat.opacity = 0.42; right.cornerMat.opacity = 0.42;
        left.pointLightFront.intensity = 0; right.pointLightFront.intensity = 0;
        return;
      }
      const waveL = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
      const waveR = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + 1.5);
      const shimmerL = 0.96 + 0.04 * Math.sin(elapsed * 29.0);
      const shimmerR = 0.96 + 0.04 * Math.sin(elapsed * 27.0 + 2.1);
      left.glowMat.opacity = (0.86 + waveL * 0.14) * shimmerL;
      left.coreMat.opacity = (0.88 + waveL * 0.12) * shimmerL;
      left.haloMat.opacity = (0.68 + waveL * 0.3) * shimmerL;
      left.frontVeilMat.opacity = (0.11 + waveL * 0.08) * shimmerL;
      left.cornerMat.opacity = (0.88 + waveL * 0.12) * shimmerL;
      left.pointLightFront.intensity = (13 + waveL * 9) * shimmerL;
      right.glowMat.opacity = (0.86 + waveR * 0.14) * shimmerR;
      right.coreMat.opacity = (0.88 + waveR * 0.12) * shimmerR;
      right.haloMat.opacity = (0.62 + waveR * 0.28) * shimmerR;
      right.frontVeilMat.opacity = (0.1 + waveR * 0.07) * shimmerR;
      right.cornerMat.opacity = (0.88 + waveR * 0.12) * shimmerR;
      right.pointLightFront.intensity = (11 + waveR * 7) * shimmerR;
    },
    dispose() {
      haloTexture.dispose();
      domainTexture.dispose();
      ctaTexture.dispose();
      group.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
        else if (mat) mat.dispose();
      });
    },
  };
}
