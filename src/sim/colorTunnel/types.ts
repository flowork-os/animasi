import type { Waypoint } from '../types.ts';

export interface ColorTunnelOption {
  id: string;
  hex: string;
  nameEn: string;
  nameId: string;
  isCustom?: boolean;
}

export type ColorTunnelOrder = 'sequential' | 'random';
export type ColorTunnelVoiceLang = 'en' | 'id' | 'both';
export type ColorTunnelPhraseStyle = 'color' | 'color_vehicle';
export type ColorTunnelLayoutMode = 'spread' | 'single';
export type BoothPhase = 'driving' | 'washing' | 'exiting' | 'showcase';

export interface ColorTunnelSettings {
  active: boolean;
  vehicleAssetId: string;
  selectedColorIds: string[];
  customColors: ColorTunnelOption[];
  layoutMode: ColorTunnelLayoutMode;
  speed: number;
  intervalSec: number;
  randomInterval: boolean;
  intervalMinSec: number;
  intervalMaxSec: number;
  washDurationSec: number;
  zoomDurationSec: number;
  order: ColorTunnelOrder;
  voiceLang: ColorTunnelVoiceLang;
  phraseStyle: ColorTunnelPhraseStyle;
  sprayIntensity: number;
  loop: boolean;
  preferTts: boolean;
  cleanCorridor: boolean;
}

export interface PaintTunnelSpec {
  id: string;
  hex: string;
  nameEn: string;
  nameId: string;
}

export interface ColorTunnelPlacement {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  colorOpt: ColorTunnelOption;
  decalText: string;
}

export interface ColorTunnelLayoutResult {
  layoutMode: ColorTunnelLayoutMode;
  booth: ColorTunnelPlacement;
  tunnels: ColorTunnelPlacement[];
  waypoints: Waypoint[];
  startPos: { x: number; y: number; z: number; rotationY: number };
  legDurationsSec: number[];
  spreadRadius: number;
}

export interface TunnelPassComputation {
  localX: number;
  localZ: number;
  inside: boolean;
  depthProgress: number;
}

export interface BoothCycleState {
  phase: BoothPhase;
  phaseStartedAt: number;
  painted: boolean;
  colorIndex: number;
  activeSpec: PaintTunnelSpec;
  lastSprayAt: number;
  lastExitAt: number;
  travelDir: 1 | -1;
}

export const COLOR_TUNNEL_STORAGE_KEY = 'flow_color_tunnel_settings_v6';
export const COLOR_TUNNEL_DECAL_PREFIX = 'PAINT:';

/** Built-in palette — first 8 match pre-recorded clips under public/sfx/edu/warna_{en,id}/. */
export const BUILTIN_COLOR_TUNNEL_PALETTE: ReadonlyArray<ColorTunnelOption> = [
  { id: 'red', hex: '#ef4444', nameEn: 'Red', nameId: 'Merah' },
  { id: 'blue', hex: '#3b82f6', nameEn: 'Blue', nameId: 'Biru' },
  { id: 'green', hex: '#22c55e', nameEn: 'Green', nameId: 'Hijau' },
  { id: 'yellow', hex: '#facc15', nameEn: 'Yellow', nameId: 'Kuning' },
  { id: 'pink', hex: '#ec4899', nameEn: 'Pink', nameId: 'Pink' },
  { id: 'purple', hex: '#a855f7', nameEn: 'Purple', nameId: 'Ungu' },
  { id: 'orange', hex: '#f97316', nameEn: 'Orange', nameId: 'Oranye' },
  { id: 'cyan', hex: '#06b6d4', nameEn: 'Cyan', nameId: 'Toska' },
  { id: 'lime', hex: '#84cc16', nameEn: 'Lime', nameId: 'Hijau Muda' },
  { id: 'brown', hex: '#92400e', nameEn: 'Brown', nameId: 'Cokelat' },
  { id: 'white', hex: '#f8fafc', nameEn: 'White', nameId: 'Putih' },
  { id: 'black', hex: '#1e293b', nameEn: 'Black', nameId: 'Hitam' },
];

export const COLOR_TUNNEL_QUICK_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  colorIds: string[];
}> = [
  { id: 'primary', label: 'Dasar (4)', colorIds: ['red', 'blue', 'yellow', 'green'] },
  { id: 'rainbow', label: 'Pelangi (6)', colorIds: ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] },
  { id: 'all8', label: '8 Warna', colorIds: ['red', 'blue', 'green', 'yellow', 'pink', 'purple', 'orange', 'cyan'] },
  { id: 'all12', label: 'Semua (12)', colorIds: BUILTIN_COLOR_TUNNEL_PALETTE.map((c) => c.id) },
];

export const DEFAULT_COLOR_TUNNEL_SETTINGS: ColorTunnelSettings = {
  active: false,
  vehicleAssetId: 'sport_car',
  selectedColorIds: ['red', 'blue', 'yellow', 'green', 'pink', 'purple', 'orange', 'cyan'],
  customColors: [],
  layoutMode: 'spread',
  speed: 16,
  intervalSec: 7,
  randomInterval: true,
  intervalMinSec: 5,
  intervalMaxSec: 10,
  washDurationSec: 1.8,
  zoomDurationSec: 2.0,
  order: 'sequential',
  voiceLang: 'en',
  phraseStyle: 'color',
  sprayIntensity: 1.35,
  loop: true,
  preferTts: false,
  cleanCorridor: true,
};
