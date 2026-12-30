import type { EduLanguage, SceneObject } from '../types.ts';
import { detectColorNames } from '../pluggable.ts';

export const NUMBER_VALUES: number[] = Array.from({ length: 20 }, (_, i) => i + 1);

export const NUMBER_WORDS_EN: Record<number, string> = {
  1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five',
  6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten',
  11: 'Eleven', 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen', 15: 'Fifteen',
  16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty',
};

export const NUMBER_WORDS_ID: Record<number, string> = {
  1: 'Satu', 2: 'Dua', 3: 'Tiga', 4: 'Empat', 5: 'Lima',
  6: 'Enam', 7: 'Tujuh', 8: 'Delapan', 9: 'Sembilan', 10: 'Sepuluh',
  11: 'Sebelas', 12: 'Dua Belas', 13: 'Tiga Belas', 14: 'Empat Belas', 15: 'Lima Belas',
  16: 'Enam Belas', 17: 'Tujuh Belas', 18: 'Delapan Belas', 19: 'Sembilan Belas', 20: 'Dua Puluh',
};

export function normalizeNumberValue(raw?: string | number | null): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(1, Math.min(20, Math.round(raw)));
  }
  const match = String(raw ?? '').match(/\d+/);
  if (!match) return 1;
  return Math.max(1, Math.min(20, Number(match[0]) || 1));
}

export function getNumberWordEn(raw?: string | number | null): string {
  return NUMBER_WORDS_EN[normalizeNumberValue(raw)] ?? 'One';
}

export function getNumberWordId(raw?: string | number | null): string {
  return NUMBER_WORDS_ID[normalizeNumberValue(raw)] ?? 'Satu';
}

const NUMBER_SCALE_HZ = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];

export function getNumberNoteFreq(raw?: string | number | null): number {
  const n = normalizeNumberValue(raw);
  const idx = (n - 1) % NUMBER_SCALE_HZ.length;
  const oct = Math.floor((n - 1) / NUMBER_SCALE_HZ.length);
  return Number((NUMBER_SCALE_HZ[idx] * (oct === 1 ? 1.122 : oct >= 2 ? 1.26 : 1)).toFixed(2));
}

export interface AnimalEduDef {
  assetId: 'cow' | 'dog' | 'horse' | 'sheep';
  labelEn: string;
  labelId: string;
  soundEn: string;
  voiceLineEn: string;
  voiceLineId: string;
  badgeColor: string;
  emoji: string;
  pitchHz: number;
}

export const ANIMAL_EDU_DEFS: Record<string, AnimalEduDef> = {
  cow: {
    assetId: 'cow', labelEn: 'Cow', labelId: 'Sapi', soundEn: 'Moo!',
    voiceLineEn: 'Cow! Moo!', voiceLineId: 'Sapi! Moo!',
    badgeColor: '#0284c7', emoji: 'COW', pitchHz: 196,
  },
  dog: {
    assetId: 'dog', labelEn: 'Dog', labelId: 'Anjing', soundEn: 'Woof!',
    voiceLineEn: 'Dog! Woof! Woof!', voiceLineId: 'Anjing! Guk guk!',
    badgeColor: '#d97706', emoji: 'DOG', pitchHz: 392,
  },
  horse: {
    assetId: 'horse', labelEn: 'Horse', labelId: 'Kuda', soundEn: 'Neigh!',
    voiceLineEn: 'Horse! Neigh!', voiceLineId: 'Kuda! Hiii!',
    badgeColor: '#92400e', emoji: 'HORSE', pitchHz: 523,
  },
  sheep: {
    assetId: 'sheep', labelEn: 'Sheep', labelId: 'Domba', soundEn: 'Baa!',
    voiceLineEn: 'Sheep! Baa!', voiceLineId: 'Domba! Mbek!',
    badgeColor: '#64748b', emoji: 'SHEEP', pitchHz: 349,
  },
};

export function getAnimalEduInfo(assetId: string): AnimalEduDef | null {
  return ANIMAL_EDU_DEFS[assetId] ?? null;
}

export const TUNNEL_PAINT_COLORS: { hex: string; en: string; id: string }[] = [
  { hex: '#ef4444', en: 'Red', id: 'Merah' },
  { hex: '#3b82f6', en: 'Blue', id: 'Biru' },
  { hex: '#22c55e', en: 'Green', id: 'Hijau' },
  { hex: '#facc15', en: 'Yellow', id: 'Kuning' },
  { hex: '#ec4899', en: 'Pink', id: 'Pink' },
  { hex: '#a855f7', en: 'Purple', id: 'Ungu' },
  { hex: '#f97316', en: 'Orange', id: 'Oranye' },
  { hex: '#06b6d4', en: 'Cyan', id: 'Toska' },
];

export function pickRandomTunnelColor(currentHex: string, rng: () => number = Math.random): {
  hex: string; en: string; id: string;
} {
  const cur = currentHex.toLowerCase();
  const candidates = TUNNEL_PAINT_COLORS.filter((c) => c.hex.toLowerCase() !== cur);
  const pool = candidates.length > 0 ? candidates : TUNNEL_PAINT_COLORS;
  return pool[Math.floor(Math.max(0, Math.min(0.9999, rng())) * pool.length)];
}

const VEHICLE_TYPE_EN: Record<string, string> = {
  dump_truck: 'Dump Truck', cargo_truck: 'Cargo Truck', city_bus: 'Bus', suv_offroad: 'SUV',
  sport_car: 'Race Car', supercar_svj: 'Aventador SVJ', suv_g63: 'G-Class 63 AMG',
  pickup_raptor: 'F-150 Raptor R', farm_tractor: 'Tractor', heavy_tractor: 'Heavy Tractor',
  prop_plane: 'Airplane', light_jet: 'Jet', helicopter: 'Helicopter', robot_unit: 'Robot',
  satria_bintang: 'Star Hero', penjaga_lampion: 'Lantern Keeper',
  penjelajah_aurora: 'Aurora Explorer', siluman_rubah: 'Light Kitsune', citizen: 'Friend',
};

const VEHICLE_TYPE_ID: Record<string, string> = {
  dump_truck: 'Truk Dump', cargo_truck: 'Truk Kargo', city_bus: 'Bus', suv_offroad: 'SUV',
  sport_car: 'Mobil Balap', supercar_svj: 'Aventador SVJ', suv_g63: 'G-Class 63 AMG',
  pickup_raptor: 'F-150 Raptor R', farm_tractor: 'Traktor', heavy_tractor: 'Traktor Berat',
  prop_plane: 'Pesawat', light_jet: 'Jet', helicopter: 'Helikopter', robot_unit: 'Robot',
  satria_bintang: 'Satria Bintang', penjaga_lampion: 'Penjaga Lampion',
  penjelajah_aurora: 'Penjelajah Aurora', siluman_rubah: 'Kitsune Cahaya', citizen: 'Warga',
};

function titleCase(str: string): string {
  return str.toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export function formatColoredVehicleName(
  assetId: string,
  fallbackName: string,
  colorHex: string,
  lang: 'en' | 'id' | 'bilingual' = 'en',
): string {
  const col = detectColorNames(colorHex);
  const typeEn = VEHICLE_TYPE_EN[assetId] ?? titleCase(fallbackName);
  const typeId = VEHICLE_TYPE_ID[assetId] ?? fallbackName;
  const colEn = titleCase(col.en);
  const colId = titleCase(col.id);
  if (lang === 'id') return `${typeId} ${colId}!`;
  if (lang === 'bilingual') return `${colEn} ${typeEn} / ${typeId} ${colId}`;
  return `${colEn} ${typeEn}!`;
}

export function formatEduCardCombined(
  obj: Pick<SceneObject, 'name' | 'assetId' | 'color' | 'eduColorName' | 'eduLabelEn'>,
  lang: EduLanguage,
): { title: string; subtitle: string; colorDot: string } | null {
  if (lang === 'off') return null;
  const col = detectColorNames(obj.color);
  const typeEn = VEHICLE_TYPE_EN[obj.assetId] ?? obj.eduLabelEn ?? obj.name;
  const typeId = VEHICLE_TYPE_ID[obj.assetId] ?? obj.name;
  const colEn = titleCase(col.en);
  const colId = titleCase(obj.eduColorName || col.id);
  if (lang === 'id') return { title: `${typeId} ${colId}`.toUpperCase(), subtitle: `WARNA ${colId}`.toUpperCase(), colorDot: obj.color };
  if (lang === 'en') return { title: `${colEn} ${typeEn}`.toUpperCase(), subtitle: `${colEn} COLOR`.toUpperCase(), colorDot: obj.color };
  return { title: `${colEn} ${typeEn}`.toUpperCase(), subtitle: `${typeId} ${colId}`.toUpperCase(), colorDot: obj.color };
}
