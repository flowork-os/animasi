export type VClipSetpieceId =
  | 'none'
  | 'train_sunset'
  | 'rooftop_rain'
  | 'night_cafe'
  | 'bedroom_window'
  | 'wooden_pier'
  | 'acoustic_stage'
  | 'bus_stop_rain'
  | 'night_park'
  | 'sunset_pier'
  | 'apartment_balcony'
  | 'neon_konbini'
  | 'warm_library'
  | 'beach_campfire'
  | 'string_light_park';

export interface VClipSetpieceAdAnchor {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
}

export interface VClipSetpieceMeta {
  id: VClipSetpieceId;
  label: string;
  isInterior: boolean;
  allowOutdoorWeather: boolean;
  adAnchor: VClipSetpieceAdAnchor;
}

export const VCLIP_SETPIECE_OPTIONS: readonly VClipSetpieceMeta[] = [
  { id: 'none', label: 'Outdoor (Default)', isInterior: false, allowOutdoorWeather: true, adAnchor: { x: 5.65, y: 0.06, z: -0.85, rotY: -Math.PI * 0.37, scale: 1 } },
  { id: 'train_sunset', label: 'Gerbong Kereta Senja', isInterior: true, allowOutdoorWeather: false, adAnchor: { x: 2.38, y: 2.15, z: -3.55, rotY: -Math.PI * 0.5, scale: 0.44 } },
  { id: 'rooftop_rain', label: 'Rooftop Hujan', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 4.5, y: 2.35, z: -3.2, rotY: -Math.PI * 0.36, scale: 0.78 } },
  { id: 'night_cafe', label: 'Kafe Malam', isInterior: true, allowOutdoorWeather: false, adAnchor: { x: 2.86, y: 2.08, z: -2.95, rotY: -Math.PI * 0.5, scale: 0.56 } },
  { id: 'bedroom_window', label: 'Jendela Kamar', isInterior: true, allowOutdoorWeather: false, adAnchor: { x: 2.75, y: 2.05, z: -2.15, rotY: -Math.PI * 0.5, scale: 0.46 } },
  { id: 'wooden_pier', label: 'Dermaga Kayu', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 3.9, y: 1.85, z: -2.75, rotY: -Math.PI * 0.38, scale: 0.66 } },
  { id: 'acoustic_stage', label: 'Panggung Akustik', isInterior: true, allowOutdoorWeather: false, adAnchor: { x: 3.05, y: 2.55, z: -2.25, rotY: -Math.PI * 0.42, scale: 0.62 } },
  { id: 'bus_stop_rain', label: 'Halte Bus Hujan', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 2.05, y: 1.4, z: -2.4, rotY: -Math.PI * 0.12, scale: 0.52 } },
  { id: 'night_park', label: 'Taman Kota Malam', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 3.4, y: 1.7, z: -2.8, rotY: -Math.PI * 0.35, scale: 0.64 } },
  { id: 'sunset_pier', label: 'Dermaga Senja', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 3.6, y: 1.8, z: -2.9, rotY: -Math.PI * 0.36, scale: 0.66 } },
  { id: 'apartment_balcony', label: 'Balkon Apartemen', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 2.8, y: 1.8, z: -1.9, rotY: -Math.PI * 0.3, scale: 0.54 } },
  { id: 'neon_konbini', label: 'Minimarket Neon 24 Jam', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 2.9, y: 2.2, z: -2.6, rotY: -Math.PI * 0.25, scale: 0.56 } },
  { id: 'warm_library', label: 'Perpustakaan Hangat', isInterior: true, allowOutdoorWeather: false, adAnchor: { x: 2.8, y: 2.1, z: -2.8, rotY: -Math.PI * 0.4, scale: 0.52 } },
  { id: 'beach_campfire', label: 'Pantai Api Unggun Senja', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 3.4, y: 1.6, z: -2.6, rotY: -Math.PI * 0.35, scale: 0.62 } },
  { id: 'string_light_park', label: 'Taman Lampu String', isInterior: true, allowOutdoorWeather: true, adAnchor: { x: 3.2, y: 1.8, z: -2.4, rotY: -Math.PI * 0.32, scale: 0.58 } },
];

export function getVClipSetpieceMeta(id?: VClipSetpieceId | string | null): VClipSetpieceMeta {
  return VCLIP_SETPIECE_OPTIONS.find((s) => s.id === id) ?? VCLIP_SETPIECE_OPTIONS[0];
}
