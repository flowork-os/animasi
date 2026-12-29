import * as THREE from 'three';

export const NEON_BRAND_DOMAIN = 'floworkos.com';
export const NEON_DEFAULT_DOMAIN_COLOR = '#00e5ff';
export const NEON_CTA_HEADLINE = 'PLEASE LIKE, COMMENT & SUBSCRIBE';

export const NEON_COLOR_PRESETS: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Cyan', hex: '#00e5ff' },
  { label: 'Pink', hex: '#ff2bd6' },
  { label: 'Hijau', hex: '#22ff88' },
  { label: 'Emas', hex: '#fbbf24' },
  { label: 'Biru', hex: '#38bdf8' },
  { label: 'Ungu', hex: '#a855f7' },
];

export interface NeonPlankPlacement {
  x: number;
  z: number;
  rotY: number;
}

export interface NeonPlanksSpec {
  domainText: string;
  domainGlowColor: string;
  neonGlowEnabled: boolean;
  ctaHeadline: string;
  channelText: string;
  leftPlank: NeonPlankPlacement;
  rightPlank: NeonPlankPlacement;
}

/**
 * Pure helper returning normalized display copy for the customizable channel CTA plank.
 */
export function normalizeNeonChannelName(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  const safe = trimmed.length > 0 ? trimmed : 'FLOW KIDS TV';
  return safe.toUpperCase().slice(0, 32);
}

/**
 * Pure helper returning normalized display copy for the customizable domain neon plank.
 * Preserves user casing so domains like "floworkos.com" remain crisp and readable.
 */
export function normalizeNeonDomainText(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  const safe = trimmed.length > 0 ? trimmed : NEON_BRAND_DOMAIN;
  return safe.slice(0, 32);
}

/**
 * Validates and normalizes a CSS hex color (#rgb or #rrggbb) for neon glow effects.
 */
export function normalizeNeonColor(raw?: string, fallback = NEON_DEFAULT_DOMAIN_COLOR): string {
  const trimmed = (raw ?? '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed.toLowerCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

/**
 * Converts a normalized hex color to integer RGB channels.
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeNeonColor(hex);
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  };
}

function rgba(rgb: { r: number; g: number; b: number }, alpha: number): string {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function mixRgb(
  base: { r: number; g: number; b: number },
  target: { r: number; g: number; b: number },
  t: number,
): { r: number; g: number; b: number } {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(base.r + (target.r - base.r) * clamped),
    g: Math.round(base.g + (target.g - base.g) * clamped),
    b: Math.round(base.b + (target.b - base.b) * clamped),
  };
}

function rgbCss(c: { r: number; g: number; b: number }): string {
  return `rgb(${c.r}, ${c.g}, ${c.b})`;
}

/**
 * Pure helper computing balanced opposite-flank arena coordinates scaled safely to any map size.
 */
export function computeNeonPlanksLayout(terrainSize: number): {
  leftPlank: NeonPlankPlacement;
  rightPlank: NeonPlankPlacement;
} {
  const half = Math.max(24, terrainSize / 2);
  const spreadX = Math.min(20, Math.max(11, half * 0.34));
  const depthZ = -Math.min(24, Math.max(12, half * 0.38));
  return {
    leftPlank: { x: -spreadX, z: depthZ, rotY: 0.38 },
    rightPlank: { x: spreadX, z: depthZ, rotY: -0.38 },
  };
}

export function buildNeonPlanksSpec(
  terrainSize: number,
  channelName?: string,
  domainText?: string,
  domainGlowColor?: string,
  neonGlowEnabled = true,
): NeonPlanksSpec {
  const layout = computeNeonPlanksLayout(terrainSize);
  return {
    domainText: normalizeNeonDomainText(domainText),
    domainGlowColor: normalizeNeonColor(domainGlowColor),
    neonGlowEnabled,
    ctaHeadline: NEON_CTA_HEADLINE,
    channelText: normalizeNeonChannelName(channelName),
    leftPlank: layout.leftPlank,
    rightPlank: layout.rightPlank,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startPx: number,
  minPx: number,
  weight = '900',
): number {
  let px = startPx;
  while (px > minPx) {
    ctx.font = `${weight} ${px}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) return px;
    px -= 2;
  }
  return minPx;
}

function paintNeonDomainCanvas(
  canvas: HTMLCanvasElement,
  rawDomainText?: string,
  rawGlowColor?: string,
  glowEnabled = true,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const text = normalizeNeonDomainText(rawDomainText);
  const colorHex = normalizeNeonColor(rawGlowColor);
  const baseRgb = hexToRgb(colorHex);
  const brightRgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.58);
  const coreRgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.9);
  const darkTop = mixRgb(baseRgb, { r: 5, g: 9, b: 18 }, 0.86);
  const darkMid = mixRgb(baseRgb, { r: 3, g: 6, b: 14 }, 0.93);
  const darkBot = mixRgb(baseRgb, { r: 6, g: 12, b: 24 }, 0.82);

  ctx.clearRect(0, 0, w, h);

  // Dark tinted glass housing
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, rgbCss(darkTop));
  bg.addColorStop(0.5, rgbCss(darkMid));
  bg.addColorStop(1, rgbCss(darkBot));
  drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 30);
  ctx.fillStyle = bg;
  ctx.fill();

  // Backlit radial neon aura behind text
  if (glowEnabled) {
    ctx.save();
    drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24);
    ctx.clip();
    const radial = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, w * 0.52);
    radial.addColorStop(0, rgba(baseRgb, 0.42));
    radial.addColorStop(0.45, rgba(baseRgb, 0.18));
    radial.addColorStop(1, rgba(baseRgb, 0.02));
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Subtle scanlines + top specular glass sheen
  ctx.save();
  drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24);
  ctx.clip();
  ctx.fillStyle = rgba(baseRgb, glowEnabled ? 0.065 : 0.025);
  for (let y = 14; y < h - 14; y += 8) {
    ctx.fillRect(14, y, w - 28, 2);
  }
  const sheen = ctx.createLinearGradient(0, 14, 0, h * 0.48);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(14, 14, w - 28, h * 0.42);
  ctx.restore();

  // Double neon tube border
  ctx.save();
  drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 22);
  if (glowEnabled) {
    ctx.strokeStyle = rgba(baseRgb, 0.55);
    ctx.lineWidth = 22;
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 42;
    ctx.stroke();

    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 10;
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 24;
    ctx.stroke();

    ctx.strokeStyle = rgbCss(coreRgb);
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10;
    ctx.stroke();
  } else {
    ctx.strokeStyle = rgba(baseRgb, 0.45);
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  ctx.restore();

  // Inner thin accent rail
  if (glowEnabled) {
    ctx.save();
    drawRoundedRect(ctx, 34, 34, w - 68, h - 68, 14);
    ctx.strokeStyle = rgba(brightRgb, 0.38);
    ctx.lineWidth = 2;
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();
  }

  // Glowing corner mount LEDs
  const corners = [
    [46, 46],
    [w - 46, 46],
    [46, h - 46],
    [w - 46, h - 46],
  ];
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, glowEnabled ? 8 : 6, 0, Math.PI * 2);
    ctx.fillStyle = glowEnabled ? rgbCss(coreRgb) : rgba(baseRgb, 0.45);
    if (glowEnabled) {
      ctx.shadowColor = colorHex;
      ctx.shadowBlur = 22;
    }
    ctx.fill();
    ctx.restore();
  }

  // Multi-pass glowing neon tube typography
  const px = fitFontSize(ctx, text, w - 130, 120, 40, '900');
  ctx.font = `900 ${px}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  if (glowEnabled) {
    // Wide outer bloom
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 52;
    ctx.fillStyle = rgba(baseRgb, 0.9);
    ctx.fillText(text, w / 2, h / 2 + 2);
    // Dense halo pass
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 28;
    ctx.fillStyle = rgbCss(baseRgb);
    ctx.fillText(text, w / 2, h / 2 + 2);
    // Inner neon tube sheath
    ctx.shadowColor = rgbCss(brightRgb);
    ctx.shadowBlur = 14;
    ctx.fillStyle = rgbCss(brightRgb);
    ctx.fillText(text, w / 2, h / 2 + 2);
    // White-hot filament core
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, w / 2, h / 2 + 2);
  } else {
    ctx.fillStyle = rgba(brightRgb, 0.72);
    ctx.fillText(text, w / 2, h / 2 + 2);
  }
  ctx.restore();
}

function paintNeonCtaCanvas(
  canvas: HTMLCanvasElement,
  channelName: string,
  glowEnabled = true,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const ch = normalizeNeonChannelName(channelName);

  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1e0826');
  bg.addColorStop(0.5, '#0b0614');
  bg.addColorStop(1, '#220b1f');
  drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 30);
  ctx.fillStyle = bg;
  ctx.fill();

  if (glowEnabled) {
    ctx.save();
    drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24);
    ctx.clip();
    const radial = ctx.createRadialGradient(w * 0.5, h * 0.55, 22, w * 0.5, h * 0.55, w * 0.5);
    radial.addColorStop(0, 'rgba(255, 43, 214, 0.32)');
    radial.addColorStop(0.5, 'rgba(245, 158, 11, 0.14)');
    radial.addColorStop(1, 'rgba(255, 43, 214, 0.02)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  ctx.save();
  drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24);
  ctx.clip();
  ctx.fillStyle = glowEnabled ? 'rgba(255, 43, 214, 0.06)' : 'rgba(255, 43, 214, 0.025)';
  for (let y = 14; y < h - 14; y += 8) {
    ctx.fillRect(14, y, w - 28, 2);
  }
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 22);
  if (glowEnabled) {
    ctx.strokeStyle = 'rgba(255, 43, 214, 0.55)';
    ctx.lineWidth = 22;
    ctx.shadowColor = '#ff2bd6';
    ctx.shadowBlur = 40;
    ctx.stroke();

    ctx.strokeStyle = '#ff2bd6';
    ctx.lineWidth = 10;
    ctx.shadowColor = '#ff2bd6';
    ctx.shadowBlur = 24;
    ctx.stroke();

    ctx.strokeStyle = '#fff0fc';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10;
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(255, 43, 214, 0.45)';
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  ctx.restore();

  const topLine = NEON_CTA_HEADLINE;
  const topPx = fitFontSize(ctx, topLine, w - 136, 46, 24, '900');
  ctx.font = `900 ${topPx}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  if (glowEnabled) {
    ctx.shadowColor = '#ff2bd6';
    ctx.shadowBlur = 32;
    ctx.fillStyle = '#f472b6';
    ctx.fillText(topLine, w / 2, h * 0.36);
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#fff5fb';
    ctx.fillText(topLine, w / 2, h * 0.36);
  } else {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.72)';
    ctx.fillText(topLine, w / 2, h * 0.36);
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = glowEnabled ? 4 : 2.5;
  if (glowEnabled) {
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 18;
  }
  ctx.beginPath();
  ctx.moveTo(96, h * 0.53);
  ctx.lineTo(w - 96, h * 0.53);
  ctx.stroke();
  ctx.restore();

  const chPx = fitFontSize(ctx, ch, w - 120, 80, 32, '900');
  ctx.font = `900 ${chPx}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
  ctx.save();
  if (glowEnabled) {
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 42;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(ch, w / 2, h * 0.74);
    ctx.shadowColor = '#fde68a';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(ch, w / 2, h * 0.74);
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ch, w / 2, h * 0.74);
  } else {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.fillText(ch, w / 2, h * 0.74);
  }
  ctx.restore();
}

/**
 * Generates a soft rectangular radial bloom texture tinted in white so its
 * material color can be changed live at zero cost.
 */
function createNeonHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Horizontal & vertical falloff envelope
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 22, w * 0.5, h * 0.5, w * 0.5);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.48)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(1, h / (w * 0.78));
    ctx.translate(-w * 0.5, -h * 0.5);
    ctx.fillStyle = grad;
    ctx.fillRect(0, -h, w, h * 3);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

const BOARD_W = 16.5;
const BOARD_H = 4.6;
const POLE_H = 5.4;

interface BillboardFrameResult {
  group: THREE.Group;
  glowMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  frontVeilMat: THREE.MeshBasicMaterial;
  cornerMat: THREE.MeshBasicMaterial;
  pointLightFront: THREE.PointLight;
}

function buildBillboardFrame(
  texture: THREE.CanvasTexture,
  haloTexture: THREE.CanvasTexture,
  rimColor: string,
): BillboardFrameResult {
  const group = new THREE.Group();

  const poleMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.75,
    roughness: 0.35,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.4,
    roughness: 0.7,
  });

  const poleOffsetX = BOARD_W * 0.34;
  for (const sx of [-poleOffsetX, poleOffsetX]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.3, POLE_H + 2.2, 10),
      poleMat,
    );
    pole.position.set(sx, (POLE_H - 1.8) * 0.5 + 0.6, 0);
    pole.castShadow = true;
    group.add(pole);

    const footing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.68, 0.75, 10),
      baseMat,
    );
    footing.position.set(sx, 0.15, 0);
    group.add(footing);
  }

  const truss = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_W * 0.78, 0.32, 0.38),
    poleMat,
  );
  truss.position.set(0, POLE_H + BOARD_H * 0.25, 0);
  group.add(truss);

  const boardCenterY = POLE_H + BOARD_H * 0.5 - 0.15;
  const casing = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_W + 0.42, BOARD_H + 0.42, 0.46),
    new THREE.MeshStandardMaterial({
      color: '#090d16',
      metalness: 0.65,
      roughness: 0.28,
    }),
  );
  casing.position.set(0, boardCenterY, 0);
  group.add(casing);

  // Bright emissive board faces (unlit so colors pop vibrantly even at night or dusk)
  const faceMat = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), faceMat);
  frontFace.position.set(0, boardCenterY, 0.26);
  group.add(frontFace);

  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), faceMat);
  backFace.position.set(0, boardCenterY, -0.26);
  backFace.rotation.y = Math.PI;
  group.add(backFace);

  // Outer additive aura halo planes behind the opaque face so neon bleeds strongly around the edges
  // without washing out the high-contrast text inside the sign
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTexture,
    color: new THREE.Color(rimColor),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const frontHalo = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 7.6, BOARD_H + 5.8), haloMat);
  frontHalo.position.set(0, boardCenterY, 0.24);
  group.add(frontHalo);

  const backHalo = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 7.6, BOARD_H + 5.8), haloMat);
  backHalo.position.set(0, boardCenterY, -0.24);
  group.add(backHalo);

  // Gentle front air-glow veil so neon light subtly kisses the front of the glass
  const frontVeilMat = new THREE.MeshBasicMaterial({
    map: haloTexture,
    color: new THREE.Color(rimColor),
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const frontVeil = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 3.2, BOARD_H + 2.6), frontVeilMat);
  frontVeil.position.set(0, boardCenterY, 0.34);
  group.add(frontVeil);

  const backVeil = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 3.2, BOARD_H + 2.6), frontVeilMat);
  backVeil.position.set(0, boardCenterY, -0.34);
  group.add(backVeil);

  // Outer neon tube border (saturated thick glowing frame)
  const glowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(rimColor),
    transparent: true,
    opacity: 0.96,
    toneMapped: false,
  });
  const barThick = 0.28;
  const frameDepth = 0.68;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + 0.88, barThick, frameDepth), glowMat);
  topBar.position.set(0, boardCenterY + BOARD_H * 0.5 + 0.28, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + 0.88, barThick, frameDepth), glowMat);
  botBar.position.set(0, boardCenterY - BOARD_H * 0.5 - 0.28, 0);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, BOARD_H + 0.88, frameDepth), glowMat);
  leftBar.position.set(-(BOARD_W * 0.5 + 0.28), boardCenterY, 0);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, BOARD_H + 0.88, frameDepth), glowMat);
  rightBar.position.set(BOARD_W * 0.5 + 0.28, boardCenterY, 0);
  group.add(topBar, botBar, leftBar, rightBar);

  // Inner white-hot neon filament core running along both faces of the frame
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffffff'),
    transparent: true,
    opacity: 0.95,
    toneMapped: false,
  });
  const coreThick = 0.1;
  const coreDepth = 0.74;
  const topCore = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + 0.72, coreThick, coreDepth), coreMat);
  topCore.position.set(0, boardCenterY + BOARD_H * 0.5 + 0.28, 0);
  const botCore = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + 0.72, coreThick, coreDepth), coreMat);
  botCore.position.set(0, boardCenterY - BOARD_H * 0.5 - 0.28, 0);
  const leftCore = new THREE.Mesh(new THREE.BoxGeometry(coreThick, BOARD_H + 0.72, coreDepth), coreMat);
  leftCore.position.set(-(BOARD_W * 0.5 + 0.28), boardCenterY, 0);
  const rightCore = new THREE.Mesh(new THREE.BoxGeometry(coreThick, BOARD_H + 0.72, coreDepth), coreMat);
  rightCore.position.set(BOARD_W * 0.5 + 0.28, boardCenterY, 0);
  group.add(topCore, botCore, leftCore, rightCore);

  // Glowing corner bulb caps
  const cornerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(rimColor),
    transparent: true,
    opacity: 1,
    toneMapped: false,
  });
  const cornerGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const cxOff = BOARD_W * 0.5 + 0.34;
  const cyOff = BOARD_H * 0.5 + 0.34;
  for (const [cx, cy] of [
    [-cxOff, cyOff],
    [cxOff, cyOff],
    [-cxOff, -cyOff],
    [cxOff, -cyOff],
  ]) {
    const bulb = new THREE.Mesh(cornerGeo, cornerMat);
    bulb.position.set(cx, boardCenterY + cy, 0);
    group.add(bulb);
  }

  // Real local PointLight casting colored neon glow onto poles & ground below the plank
  const pointLightFront = new THREE.PointLight(rimColor, 14, 30, 1.4);
  pointLightFront.position.set(0, boardCenterY, 2.4);
  group.add(pointLightFront);

  return { group, glowMat, coreMat, haloMat, frontVeilMat, cornerMat, pointLightFront };
}

/**
 * Builds the two mandatory glowing 3D neon billboard planks mounted on every map:
 *   1. Customizable domain plank (default "floworkos.com", customizable neon glow color)
 *   2. "PLEASE LIKE, COMMENT & SUBSCRIBE" + customizable channel name (magenta/gold neon glow)
 */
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

  const updateChannelName = (rawName?: string) => {
    const next = normalizeNeonChannelName(rawName);
    if (next === lastChannelText) return;
    lastChannelText = next;
    paintNeonCtaCanvas(ctaCanvas, next, lastGlowEnabled);
    ctaTexture.needsUpdate = true;
  };

  const updateDomainPlank = (rawText?: string, rawColor?: string, glowEnabled = true) => {
    const nextText = normalizeNeonDomainText(rawText);
    const nextColor = normalizeNeonColor(rawColor);
    const nextGlow = glowEnabled !== false;
    const glowChanged = nextGlow !== lastGlowEnabled;
    if (
      nextText === lastDomainText &&
      nextColor === lastDomainColor &&
      !glowChanged
    ) {
      return;
    }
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
  };

  const updatePlacement = (terrainSize: number, getGroundY: (x: number, z: number) => number) => {
    const { leftPlank, rightPlank } = computeNeonPlanksLayout(terrainSize);
    left.group.position.set(leftPlank.x, getGroundY(leftPlank.x, leftPlank.z), leftPlank.z);
    left.group.rotation.y = leftPlank.rotY;

    right.group.position.set(rightPlank.x, getGroundY(rightPlank.x, rightPlank.z), rightPlank.z);
    right.group.rotation.y = rightPlank.rotY;
  };

  const updatePulse = (elapsed: number) => {
    if (!lastGlowEnabled) {
      left.glowMat.opacity = 0.42;
      right.glowMat.opacity = 0.42;
      left.cornerMat.opacity = 0.42;
      right.cornerMat.opacity = 0.42;
      left.pointLightFront.intensity = 0;
      right.pointLightFront.intensity = 0;
      return;
    }
    const waveL = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
    const waveR = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + 1.5);
    // Subtle authentic neon tube shimmer
    const shimmerL = 0.96 + 0.04 * Math.sin(elapsed * 29.0);
    const shimmerR = 0.96 + 0.04 * Math.sin(elapsed * 27.0 + 2.1);

    left.glowMat.opacity = (0.86 + waveL * 0.14) * shimmerL;
    left.coreMat.opacity = (0.88 + waveL * 0.12) * shimmerL;
    left.haloMat.opacity = (0.68 + waveL * 0.30) * shimmerL;
    left.frontVeilMat.opacity = (0.11 + waveL * 0.08) * shimmerL;
    left.cornerMat.opacity = (0.88 + waveL * 0.12) * shimmerL;
    left.pointLightFront.intensity = (13 + waveL * 9) * shimmerL;

    right.glowMat.opacity = (0.86 + waveR * 0.14) * shimmerR;
    right.coreMat.opacity = (0.88 + waveR * 0.12) * shimmerR;
    right.haloMat.opacity = (0.62 + waveR * 0.28) * shimmerR;
    right.frontVeilMat.opacity = (0.10 + waveR * 0.07) * shimmerR;
    right.cornerMat.opacity = (0.88 + waveR * 0.12) * shimmerR;
    right.pointLightFront.intensity = (11 + waveR * 7) * shimmerR;
  };

  const dispose = () => {
    haloTexture.dispose();
    domainTexture.dispose();
    ctaTexture.dispose();
    group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material;
      if (Array.isArray(mat)) {
        mat.forEach((mm) => mm.dispose());
      } else if (mat) {
        mat.dispose();
      }
    });
  };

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
    get lastChannelText() {
      return lastChannelText;
    },
    get lastDomainText() {
      return lastDomainText;
    },
    get lastDomainColor() {
      return lastDomainColor;
    },
    get lastGlowEnabled() {
      return lastGlowEnabled;
    },
    updateChannelName,
    updateDomainPlank,
    updatePlacement,
    updatePulse,
    dispose,
  };
}
