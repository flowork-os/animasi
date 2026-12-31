import type { EngineSoundClass } from '../types/primitives.ts';

export type ConvoySequenceMode = 'numbers_10' | 'numbers_20' | 'letters_az' | 'custom';

export interface ConvoyLeaderDef {
  assetId: string;
  labelId: string;
  labelEn: string;
  emoji: string;
  soundClass: EngineSoundClass;
  hasSiren: boolean;
  scale: number;
}

export interface ConvoyTokenDef {
  token: string;
  kind: 'number' | 'letter';
  numericValue?: number;
}

export const CONVOY_LEADERS: readonly ConvoyLeaderDef[] = [
  { assetId: 'farm_tractor', labelId: 'Traktor', labelEn: 'Tractor', emoji: '🚜', soundClass: 'tractor', hasSiren: false, scale: 1.05 },
  { assetId: 'city_bus', labelId: 'Bus Kota', labelEn: 'City Bus', emoji: '🚌', soundClass: 'truck', hasSiren: false, scale: 1.02 },
  { assetId: 'police_car', labelId: 'Mobil Polisi', labelEn: 'Police Car', emoji: '🚓', soundClass: 'sedan', hasSiren: true, scale: 1.06 },
  { assetId: 'fire_truck', labelId: 'Mobil Damkar', labelEn: 'Fire Truck', emoji: '🚒', soundClass: 'truck', hasSiren: true, scale: 1.02 },
  { assetId: 'dump_truck', labelId: 'Truk Dump', labelEn: 'Dump Truck', emoji: '🚚', soundClass: 'truck', hasSiren: false, scale: 1.04 },
  { assetId: 'pickup_raptor', labelId: 'Truk Pikap', labelEn: 'Pickup Truck', emoji: '🛻', soundClass: 'truck', hasSiren: false, scale: 1.04 },
] as const;

export const CONVOY_COLORS: ReadonlyArray<{ hex: string; accent: string }> = [
  { hex: '#ef4444', accent: '#991b1b' },
  { hex: '#f59e0b', accent: '#92400e' },
  { hex: '#22c55e', accent: '#166534' },
  { hex: '#38bdf8', accent: '#0369a1' },
  { hex: '#a855f7', accent: '#6b21a8' },
  { hex: '#ec4899', accent: '#9d174d' },
  { hex: '#14b8a6', accent: '#115e59' },
  { hex: '#f97316', accent: '#9a3412' },
] as const;

export const CUSTOM_CONVOY_PRESETS: readonly string[] = [
  'jeruk,anggur,durian',
  'kucing,gajah,singa',
  'bima,alya,raka',
  'GAJAH',
  'KUCING',
] as const;

export const MAX_CUSTOM_CONVOY_CHARS = 14;
export const WAGON_FIRST_OFFSET_M = 5.4;
export const WAGON_SPACING_M = 4.35;
export const CONVOY_SPEED_MPS = 12.8;

export function sanitizeCustomConvoyText(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  let kept = 0;
  let out = '';
  for (const ch of cleaned) {
    if (ch === ' ') {
      if (kept > 0 && kept < MAX_CUSTOM_CONVOY_CHARS && !out.endsWith(' ')) out += ' ';
      continue;
    }
    if (kept >= MAX_CUSTOM_CONVOY_CHARS) break;
    out += ch;
    kept += 1;
  }
  return out.trim();
}

export function parseCustomConvoyList(raw: string): string[] {
  const entries = raw
    .split(',')
    .map((part) => sanitizeCustomConvoyText(part))
    .filter((word) => word.length > 0);
  return entries.length > 0 ? entries : ['GAJAH'];
}

export function buildCustomTokens(raw: string): { displayWord: string; tokens: ConvoyTokenDef[] } {
  const sanitized = sanitizeCustomConvoyText(raw);
  const displayWord = sanitized.length > 0 ? sanitized : 'GAJAH';
  const tokens: ConvoyTokenDef[] = [];
  for (const ch of displayWord) {
    if (ch === ' ') continue;
    if (ch >= '0' && ch <= '9') {
      tokens.push({ token: ch, kind: 'number', numericValue: Number(ch) });
    } else {
      tokens.push({ token: ch, kind: 'letter' });
    }
  }
  return { displayWord, tokens };
}

export function buildSequenceTokens(
  mode: ConvoySequenceMode,
  count: number,
  startOffset: number,
  customText?: string,
): ConvoyTokenDef[] {
  if (mode === 'custom') {
    return buildCustomTokens(customText ?? '').tokens;
  }
  if (mode === 'letters_az') {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const clampedCount = Math.max(3, Math.min(26, count));
    const maxStart = Math.max(0, alphabet.length - clampedCount);
    const start = Math.max(0, Math.min(maxStart, startOffset));
    return Array.from({ length: clampedCount }, (_, i) => ({
      token: alphabet[start + i],
      kind: 'letter' as const,
    }));
  }
  const maxNum = mode === 'numbers_20' ? 20 : 10;
  const clampedCount = Math.max(3, Math.min(maxNum, count));
  const maxStart = Math.max(0, maxNum - clampedCount);
  const start = Math.max(0, Math.min(maxStart, startOffset)) + 1;
  return Array.from({ length: clampedCount }, (_, i) => ({
    token: String(start + i),
    kind: 'number' as const,
    numericValue: start + i,
  }));
}
