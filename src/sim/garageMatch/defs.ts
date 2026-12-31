import type { EngineSoundClass } from '../types/primitives.ts';
import type { GarageSizeKey } from './catalog.ts';

export type GarageCtaKey = 'like' | 'comment' | 'share';

export interface GarageCtaDef {
  key: GarageCtaKey;
  labelId: string;
  labelEn: string;
  badgeColor: string;
  badgeAccent: string;
  icon: string;
  voicePromptId: string;
  voicePromptEn: string;
  displayPromptId: string;
  displayPromptEn: string;
}

/**
 * Interactive Shorts CTAs replacing A / B / C choices across the 3 adventure garages.
 */
export const GARAGE_CTA_DEFS: readonly GarageCtaDef[] = [
  {
    key: 'like',
    labelId: 'LIKE',
    labelEn: 'LIKE',
    badgeColor: '#38bdf8',
    badgeAccent: '#0369a1',
    icon: '👍',
    voicePromptId: 'Like kalau kamu anggap ini benar!',
    voicePromptEn: 'Like if you think this is right!',
    displayPromptId: 'LIKE kalau kamu anggap ini benar!',
    displayPromptEn: 'LIKE if you think this is right!',
  },
  {
    key: 'comment',
    labelId: 'COMMENT',
    labelEn: 'COMMENT',
    badgeColor: '#fb7185',
    badgeAccent: '#be123c',
    icon: '💬',
    voicePromptId: 'Komen ya kalau kamu pikir ini yang benar!',
    voicePromptEn: 'Comment if you think this is right!',
    displayPromptId: 'COMMENT ya kalau kamu pikir ini yang benar!',
    displayPromptEn: 'COMMENT if you think this is right!',
  },
  {
    key: 'share',
    labelId: 'SHARE',
    labelEn: 'SHARE',
    badgeColor: '#fbbf24',
    badgeAccent: '#b45309',
    icon: '🔁',
    voicePromptId: 'Share kalau kamu anggap ini benar!',
    voicePromptEn: 'Share if you think this is right!',
    displayPromptId: 'SHARE kalau kamu anggap ini benar!',
    displayPromptEn: 'SHARE if you think this is right!',
  },
] as const;

export interface RoleDef {
  key: string;
  assetId: string;
  vehId: string;
  vehEn: string;
  vehEmoji: string;
  soundClass: EngineSoundClass;
  hasSiren: boolean;
  bayId: string;
  bayEn: string;
  bayIcon: string;
  colorHex: string;
  accentHex: string;
  glowHex: string;
  sizeKey: GarageSizeKey;
}

export const ROLE_DEFS: readonly RoleDef[] = [
  { key: 'police', assetId: 'police_car', vehId: 'Mobil Polisi', vehEn: 'Police Car', vehEmoji: '🚓', soundClass: 'sedan', hasSiren: true, bayId: 'Kantor Polisi', bayEn: 'Police Station', bayIcon: '🚨', colorHex: '#2563eb', accentHex: '#1e3a8a', glowHex: '#93c5fd', sizeKey: 'medium' },
  { key: 'ambulance', assetId: 'ambulance', vehId: 'Ambulans', vehEn: 'Ambulance', vehEmoji: '🚑', soundClass: 'truck', hasSiren: true, bayId: 'Rumah Sakit', bayEn: 'Hospital', bayIcon: '🏥', colorHex: '#ef4444', accentHex: '#991b1b', glowHex: '#fca5a5', sizeKey: 'medium' },
  { key: 'fire', assetId: 'fire_truck', vehId: 'Mobil Damkar', vehEn: 'Fire Truck', vehEmoji: '🚒', soundClass: 'truck', hasSiren: true, bayId: 'Pos Damkar', bayEn: 'Fire Station', bayIcon: '🔥', colorHex: '#f97316', accentHex: '#9a3412', glowHex: '#fdba74', sizeKey: 'large' },
  { key: 'truck', assetId: 'dump_truck', vehId: 'Truk Dump', vehEn: 'Dump Truck', vehEmoji: '🚚', soundClass: 'truck', hasSiren: false, bayId: 'Gudang', bayEn: 'Warehouse', bayIcon: '📦', colorHex: '#f59e0b', accentHex: '#92400e', glowHex: '#fde68a', sizeKey: 'large' },
  { key: 'bus', assetId: 'city_bus', vehId: 'Bus Kota', vehEn: 'City Bus', vehEmoji: '🚌', soundClass: 'truck', hasSiren: false, bayId: 'Terminal', bayEn: 'Bus Station', bayIcon: '🚏', colorHex: '#10b981', accentHex: '#065f46', glowHex: '#6ee7b7', sizeKey: 'large' },
  { key: 'tractor', assetId: 'farm_tractor', vehId: 'Traktor', vehEn: 'Tractor', vehEmoji: '🚜', soundClass: 'tractor', hasSiren: false, bayId: 'Ladang Tani', bayEn: 'Farm Barn', bayIcon: '🌾', colorHex: '#22c55e', accentHex: '#166534', glowHex: '#86efac', sizeKey: 'medium' },
] as const;

export const COLOR_DEFS = [
  { key: 'red', id: 'Merah', en: 'Red', hex: '#ef4444', accent: '#991b1b', glow: '#fca5a5', icon: '🔴' },
  { key: 'blue', id: 'Biru', en: 'Blue', hex: '#3b82f6', accent: '#1d4ed8', glow: '#93c5fd', icon: '🔵' },
  { key: 'yellow', id: 'Kuning', en: 'Yellow', hex: '#facc15', accent: '#a16207', glow: '#fef08a', icon: '🟡' },
  { key: 'green', id: 'Hijau', en: 'Green', hex: '#22c55e', accent: '#15803d', glow: '#86efac', icon: '🟢' },
  { key: 'orange', id: 'Oranye', en: 'Orange', hex: '#f97316', accent: '#c2410c', glow: '#fdba74', icon: '🟠' },
  { key: 'purple', id: 'Ungu', en: 'Purple', hex: '#a855f7', accent: '#7e22ce', glow: '#d8b4fe', icon: '🟣' },
] as const;

export const COLOR_VEHICLES = [
  { assetId: 'sport_car', id: 'Mobil Sport', en: 'Sports Car', emoji: '🏎️', soundClass: 'sedan' as EngineSoundClass, hasSiren: false, scale: 1.02 },
  { assetId: 'suv_offroad', id: 'SUV Offroad', en: 'Offroad SUV', emoji: '🚙', soundClass: 'sedan' as EngineSoundClass, hasSiren: false, scale: 1.02 },
  { assetId: 'pickup_raptor', id: 'Truk Pikap', en: 'Pickup Truck', emoji: '🛻', soundClass: 'truck' as EngineSoundClass, hasSiren: false, scale: 1.0 },
  { assetId: 'supercar_svj', id: 'Supercar', en: 'Supercar', emoji: '🚘', soundClass: 'sedan' as EngineSoundClass, hasSiren: false, scale: 1.02 },
] as const;

export const SIZE_DEFS = [
  { key: 'small' as GarageSizeKey, id: 'Kecil', en: 'Small', icon: 'S', hex: '#38bdf8', accent: '#0369a1', glow: '#bae6fd', doorHeightScale: 0.68, veh: { assetId: 'sport_car', id: 'Mobil Kecil', en: 'Small Car', emoji: '🚗', soundClass: 'sedan' as EngineSoundClass, hasSiren: false, scale: 0.72 } },
  { key: 'medium' as GarageSizeKey, id: 'Sedang', en: 'Medium', icon: 'M', hex: '#f59e0b', accent: '#92400e', glow: '#fde68a', doorHeightScale: 0.94, veh: { assetId: 'suv_offroad', id: 'SUV Sedang', en: 'Medium SUV', emoji: '🚙', soundClass: 'sedan' as EngineSoundClass, hasSiren: false, scale: 1.02 } },
  { key: 'large' as GarageSizeKey, id: 'Besar', en: 'Large', icon: 'L', hex: '#ec4899', accent: '#9d174d', glow: '#f9a8d4', doorHeightScale: 1.24, veh: { assetId: 'dump_truck', id: 'Truk Besar', en: 'Big Truck', emoji: '🚚', soundClass: 'truck' as EngineSoundClass, hasSiren: false, scale: 1.26 } },
] as const;
