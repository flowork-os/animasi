export type SceneThemeEffect =
  | 'none'
  | 'confetti'
  | 'snow'
  | 'rain'
  | 'storm'
  | 'neon_party'
  | 'rainbow_rain'
  | 'fireflies'
  | 'petals'
  | 'sparkles'
  | 'autumn';

export const THEME_EFFECT_OPTIONS: Array<{ id: SceneThemeEffect; label: string }> = [
  { id: 'none', label: 'Tanpa Efek' },
  { id: 'confetti', label: 'Konfeti Pesta' },
  { id: 'sparkles', label: 'Kilau Bintang' },
  { id: 'petals', label: 'Kelopak Sakura' },
  { id: 'fireflies', label: 'Kunang-Kunang' },
  { id: 'snow', label: 'Salju Turun' },
  { id: 'rain', label: 'Hujan Deras' },
  { id: 'storm', label: 'Badai Petir' },
  { id: 'neon_party', label: 'Pesta Neon' },
  { id: 'rainbow_rain', label: 'Hujan Pelangi' },
  { id: 'autumn', label: 'Daun Gugur' },
];

export interface ThemeEffectConfig {
  id: SceneThemeEffect;
  color: string;
  secondaryColor: string;
  count: number;
  speedY: number;
  drift: number;
  size: number;
  skyTint?: string | null;
  fogTint?: string | null;
}

export function getThemeEffectConfig(effect: SceneThemeEffect): ThemeEffectConfig {
  const map: Record<SceneThemeEffect, ThemeEffectConfig> = {
    none: { id: 'none', color: '#ffffff', secondaryColor: '#ffffff', count: 0, speedY: 0, drift: 0, size: 0, fogTint: null },
    confetti: { id: 'confetti', color: '#facc15', secondaryColor: '#f43f5e', count: 160, speedY: -4.2, drift: 2.2, size: 0.35, fogTint: null },
    sparkles: { id: 'sparkles', color: '#fef08a', secondaryColor: '#38bdf8', count: 140, speedY: 1.5, drift: 1.2, size: 0.28, fogTint: null },
    petals: { id: 'petals', color: '#f9a8d4', secondaryColor: '#fbcfe8', count: 150, speedY: -2.4, drift: 2.8, size: 0.32, fogTint: '#fce7f3' },
    fireflies: { id: 'fireflies', color: '#bef264', secondaryColor: '#facc15', count: 110, speedY: 0.6, drift: 1.4, size: 0.25, fogTint: null },
    snow: { id: 'snow', color: '#f8fafc', secondaryColor: '#e0f2fe', count: 200, speedY: -3.2, drift: 1.6, size: 0.26, fogTint: '#e0f2fe' },
    rain: { id: 'rain', color: '#bae6fd', secondaryColor: '#38bdf8', count: 260, speedY: -18, drift: 0.5, size: 0.16, fogTint: '#64748b' },
    storm: { id: 'storm', color: '#94a3b8', secondaryColor: '#e0f2fe', count: 320, speedY: -24, drift: 3.5, size: 0.2, fogTint: '#334155' },
    neon_party: { id: 'neon_party', color: '#00e5ff', secondaryColor: '#ff2bd6', count: 180, speedY: -3.0, drift: 2.4, size: 0.34, fogTint: '#1e1b4b' },
    rainbow_rain: { id: 'rainbow_rain', color: '#f43f5e', secondaryColor: '#38bdf8', count: 240, speedY: -16, drift: 1.0, size: 0.22, fogTint: null },
    autumn: { id: 'autumn', color: '#f97316', secondaryColor: '#eab308', count: 140, speedY: -2.8, drift: 2.6, size: 0.34, fogTint: '#fef3c7' },
  };
  return map[effect] ?? map.none;
}

export type ThemePackId = 'sunny_kids' | 'sakura_dream' | 'cyber_neon' | 'winter_wonder' | 'volcano_action' | 'lantern_fest';

export interface ThemePackDef {
  id: ThemePackId;
  name: string;
  description: string;
  subtitle?: string;
  effect: SceneThemeEffect;
  weatherEffect?: SceneThemeEffect;
  timeOfDay: 'siang' | 'sore' | 'senja' | 'malam';
  accent: string;
  groundTint: string;
  skyTop: string;
  skyHorizon: string;
  words?: string;
  props?: Array<{ assetId: string; x: number; z: number; scale?: number; color?: string; count?: number }>;
}

export const THEME_PACK_DEFS: ThemePackDef[] = [
  { id: 'sunny_kids', name: 'Sunny Kids', description: 'Cerah penuh warna untuk konten anak', subtitle: 'Konfeti & Warna Cerah', effect: 'confetti', weatherEffect: 'confetti', timeOfDay: 'siang', accent: '#f59e0b', groundTint: '#4ade80', skyTop: '#0284c7', skyHorizon: '#e0f2fe' },
  { id: 'sakura_dream', name: 'Sakura Dream', description: 'Kelopak bunga sakura sore hari', subtitle: 'Taman Sakura Sore', effect: 'petals', weatherEffect: 'petals', timeOfDay: 'sore', accent: '#f472b6', groundTint: '#86efac', skyTop: '#ec4899', skyHorizon: '#fce7f3' },
  { id: 'cyber_neon', name: 'Cyber Neon', description: 'Malam futuristik dengan kilau neon', subtitle: 'Kota Neon Malam', effect: 'neon_party', weatherEffect: 'neon_party', timeOfDay: 'malam', accent: '#38bdf8', groundTint: '#0f172a', skyTop: '#09071a', skyHorizon: '#4c1d95' },
  { id: 'winter_wonder', name: 'Winter Wonder', description: 'Salju lembut dan langit es', subtitle: 'Salju & Langit Es', effect: 'snow', weatherEffect: 'snow', timeOfDay: 'siang', accent: '#bae6fd', groundTint: '#f1f5f9', skyTop: '#3b82f6', skyHorizon: '#e0f2fe' },
  { id: 'volcano_action', name: 'Volcano Action', description: 'Senja dramatis untuk pertarungan epik', subtitle: 'Senja Gunung Berapi', effect: 'fireflies', weatherEffect: 'fireflies', timeOfDay: 'senja', accent: '#ef4444', groundTint: '#44403c', skyTop: '#450a0a', skyHorizon: '#ea580c' },
  { id: 'lantern_fest', name: 'Lantern Fest', description: 'Festival malam hangat dengan kunang-kunang', subtitle: 'Festival Lampion Hangat', effect: 'fireflies', weatherEffect: 'fireflies', timeOfDay: 'malam', accent: '#facc15', groundTint: '#1e293b', skyTop: '#0f172a', skyHorizon: '#78350f' },
];

export const GARAGE_COLOR_PALETTE: Array<{ key: string; hex: string; labelId: string; labelEn: string }> = [
  { key: 'red', hex: '#ef4444', labelId: 'Merah', labelEn: 'Red' },
  { key: 'blue', hex: '#3b82f6', labelId: 'Biru', labelEn: 'Blue' },
  { key: 'green', hex: '#22c55e', labelId: 'Hijau', labelEn: 'Green' },
  { key: 'yellow', hex: '#facc15', labelId: 'Kuning', labelEn: 'Yellow' },
  { key: 'orange', hex: '#f97316', labelId: 'Oranye', labelEn: 'Orange' },
  { key: 'purple', hex: '#a855f7', labelId: 'Ungu', labelEn: 'Purple' },
  { key: 'pink', hex: '#ec4899', labelId: 'Merah Muda', labelEn: 'Pink' },
  { key: 'cyan', hex: '#06b6d4', labelId: 'Biru Muda', labelEn: 'Cyan' },
];
