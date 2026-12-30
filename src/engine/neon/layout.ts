export const NEON_BRAND_DOMAIN = 'floworkos.com';
export const NEON_DEFAULT_DOMAIN_COLOR = '#00e5ff';
export const NEON_CTA_HEADLINE = 'PLEASE LIKE, COMMENT & SUBSCRIBE';
export const PROTECTED_BRANDING_PLANK_KEYS: ReadonlySet<'domain' | 'cta'> = new Set(['domain', 'cta']);

export function isProtectedBrandingPlank(key: string): boolean {
  return PROTECTED_BRANDING_PLANK_KEYS.has(key as 'domain' | 'cta');
}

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

export function normalizeNeonChannelName(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  return (trimmed.length > 0 ? trimmed : 'FLOW KIDS TV').toUpperCase().slice(0, 32);
}

export function normalizeNeonDomainText(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  return (trimmed.length > 0 ? trimmed : NEON_BRAND_DOMAIN).slice(0, 32);
}

export function normalizeNeonColor(raw?: string, fallback = NEON_DEFAULT_DOMAIN_COLOR): string {
  const trimmed = (raw ?? '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed.toLowerCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeNeonColor(hex);
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  };
}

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
