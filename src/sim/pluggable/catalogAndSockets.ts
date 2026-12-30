import type { PluggableManifest } from '../types.ts';

export const ALPHABET_LETTERS: readonly string[] = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

export interface ShapeDef {
  id: string;
  labelId: string;
  labelEn: string;
  color: string;
  defaultColor: string;
  noteFreq: number;
}

export const SHAPE_DEFS: readonly ShapeDef[] = [
  { id: 'triangle', labelId: 'Segitiga', labelEn: 'Triangle', color: '#22c55e', defaultColor: '#22c55e', noteFreq: 329.63 },
  { id: 'cube', labelId: 'Kubus', labelEn: 'Cube', color: '#ef4444', defaultColor: '#ef4444', noteFreq: 261.63 },
  { id: 'sphere', labelId: 'Bola', labelEn: 'Sphere', color: '#3b82f6', defaultColor: '#3b82f6', noteFreq: 293.66 },
  { id: 'pyramid', labelId: 'Piramida', labelEn: 'Pyramid', color: '#f59e0b', defaultColor: '#f59e0b', noteFreq: 349.23 },
  { id: 'cylinder', labelId: 'Silinder', labelEn: 'Cylinder', color: '#a855f7', defaultColor: '#a855f7', noteFreq: 392.0 },
  { id: 'cone', labelId: 'Kerucut', labelEn: 'Cone', color: '#ec4899', defaultColor: '#ec4899', noteFreq: 440.0 },
  { id: 'diamond', labelId: 'Berlian', labelEn: 'Diamond', color: '#06b6d4', defaultColor: '#06b6d4', noteFreq: 493.88 },
  { id: 'star', labelId: 'Bintang', labelEn: 'Star', color: '#facc15', defaultColor: '#facc15', noteFreq: 523.25 },
  { id: 'donut', labelId: 'Donat', labelEn: 'Donut', color: '#fb923c', defaultColor: '#fb923c', noteFreq: 587.33 },
  { id: 'heart', labelId: 'Hati', labelEn: 'Heart', color: '#f43f5e', defaultColor: '#f43f5e', noteFreq: 659.25 },
];

export interface DetectedSockets {
  wheels: string[];
  propellers: string[];
  headlights: string[];
  taillights: string[];
  lamps: string[];
  other: string[];
  wheelNames?: string[];
  propellerNames?: string[];
  headlightNames?: string[];
  taillightNames?: string[];
  lampNames?: string[];
}

export function classifySocketName(name: string): keyof Pick<DetectedSockets, 'wheels' | 'propellers' | 'headlights' | 'taillights' | 'lamps' | 'other'> {
  const n = name.toLowerCase();
  if (n.startsWith('wheel_') || n.startsWith('tire_') || n.startsWith('roda_')) return 'wheels';
  if (n.startsWith('prop_') || n.startsWith('rotor_') || n.startsWith('baling_')) return 'propellers';
  if (n.startsWith('headlight_')) return 'headlights';
  if (n.startsWith('taillight_')) return 'taillights';
  if (n.startsWith('lamp_') || n.startsWith('bulb_')) return 'lamps';
  return 'other';
}

export function summarizeSockets(names: readonly string[]): DetectedSockets {
  const out: DetectedSockets = { wheels: [], propellers: [], headlights: [], taillights: [], lamps: [], other: [] };
  for (const name of names) {
    out[classifySocketName(name)].push(name);
  }
  out.wheelNames = out.wheels;
  out.propellerNames = out.propellers;
  out.headlightNames = out.headlights;
  out.taillightNames = out.taillights;
  out.lampNames = out.lamps;
  return out;
}

export function validateManifest(raw: unknown): { ok: boolean; errors: string[]; manifest?: PluggableManifest } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Manifest harus berupa objek JSON.'] };
  }
  const obj = raw as Record<string, unknown>;
  const errors: string[] = [];
  if (obj.name !== undefined && typeof obj.name !== 'string') errors.push('Field "name" harus string.');
  if (obj.manifestType !== undefined && obj.manifestType !== 'object' && obj.manifestType !== 'map') {
    errors.push('Field "manifestType" harus "object" atau "map".');
  }
  return errors.length === 0 ? { ok: true, errors: [], manifest: obj as PluggableManifest } : { ok: false, errors };
}

export function normalizeAlphabetLetter(raw: string | undefined): string {
  const ch = String(raw || 'A').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 1);
  return ch || 'A';
}

export function normalizeShapeKind(raw: string | undefined): string {
  const key = String(raw || 'cube').trim().toLowerCase();
  return SHAPE_DEFS.some((s) => s.id === key) ? key : 'cube';
}

export function getShapeDef(kind: string): ShapeDef {
  const k = normalizeShapeKind(kind);
  return SHAPE_DEFS.find((s) => s.id === k) ?? SHAPE_DEFS[0];
}

export function getShapeLabel(kind: string, lang: 'id' | 'en' = 'en'): string {
  const def = getShapeDef(kind);
  return lang === 'id' ? def.labelId : def.labelEn;
}

export function getShapeNoteFreq(kind: string): number {
  return getShapeDef(kind).noteFreq;
}

export function getLetterNoteFreq(letter: string): number {
  const idx = Math.max(0, ALPHABET_LETTERS.indexOf(normalizeAlphabetLetter(letter)));
  return 261.63 * Math.pow(2, (idx % 12) / 12);
}

const COLOR_MAP: Record<string, { id: string; en: string }> = {
  '#ef4444': { id: 'Merah', en: 'Red' },
  '#f97316': { id: 'Oranye', en: 'Orange' },
  '#f59e0b': { id: 'Kuning Tua', en: 'Amber' },
  '#eab308': { id: 'Kuning', en: 'Yellow' },
  '#facc15': { id: 'Kuning', en: 'Yellow' },
  '#22c55e': { id: 'Hijau', en: 'Green' },
  '#16a34a': { id: 'Hijau', en: 'Green' },
  '#06b6d4': { id: 'Biru Muda', en: 'Cyan' },
  '#38bdf8': { id: 'Biru Muda', en: 'Cyan' },
  '#3b82f6': { id: 'Biru', en: 'Blue' },
  '#2563eb': { id: 'Biru', en: 'Blue' },
  '#8b5cf6': { id: 'Ungu', en: 'Purple' },
  '#a855f7': { id: 'Ungu', en: 'Purple' },
  '#ec4899': { id: 'Merah Muda', en: 'Pink' },
  '#f472b6': { id: 'Merah Muda', en: 'Pink' },
  '#f43f5e': { id: 'Merah', en: 'Red' },
  '#f8fafc': { id: 'Putih', en: 'White' },
  '#334155': { id: 'Hitam', en: 'Black' },
};

export function detectColorNames(hex: string): { key: string; id: string; en: string; labelId: string; labelEn: string } {
  const norm = String(hex || '#ef4444').trim().toLowerCase();
  const exact = COLOR_MAP[norm];
  if (exact) return { key: exact.en.toLowerCase(), id: exact.id, en: exact.en, labelId: exact.id, labelEn: exact.en };
  const c = norm.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16) || 0;
  const g = parseInt(c.slice(2, 4), 16) || 0;
  const b = parseInt(c.slice(4, 6), 16) || 0;
  if (r > g + 40 && r > b + 40) return { key: 'red', id: 'Merah', en: 'Red', labelId: 'Merah', labelEn: 'Red' };
  if (g > r + 30 && g > b + 20) return { key: 'green', id: 'Hijau', en: 'Green', labelId: 'Hijau', labelEn: 'Green' };
  if (b > r + 30 && b > g + 20) return { key: 'blue', id: 'Biru', en: 'Blue', labelId: 'Biru', labelEn: 'Blue' };
  if (r > 180 && g > 160 && b < 110) return { key: 'yellow', id: 'Kuning', en: 'Yellow', labelId: 'Kuning', labelEn: 'Yellow' };
  if (r > 160 && b > 140 && g < 120) return { key: 'purple', id: 'Ungu', en: 'Purple', labelId: 'Ungu', labelEn: 'Purple' };
  return { key: 'orange', id: 'Oranye', en: 'Orange', labelId: 'Oranye', labelEn: 'Orange' };
}
