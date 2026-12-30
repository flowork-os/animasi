import type { PluggableManifest, SceneObject, VisualSettings } from './types.ts';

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
  { id: 'cube', labelId: 'Kubus', labelEn: 'Cube', color: '#ef4444', defaultColor: '#ef4444', noteFreq: 261.63 },
  { id: 'sphere', labelId: 'Bola', labelEn: 'Sphere', color: '#3b82f6', defaultColor: '#3b82f6', noteFreq: 293.66 },
  { id: 'triangle', labelId: 'Segitiga', labelEn: 'Triangle', color: '#22c55e', defaultColor: '#22c55e', noteFreq: 329.63 },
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
}

export function classifySocketName(name: string): keyof DetectedSockets {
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

export function computeBounceSpeed(speed: number, restitution = 0.55): number {
  return Math.max(0, Math.abs(speed) * restitution);
}

export function computeCoverCrop(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const srcAspect = srcW / Math.max(1, srcH);
  const dstAspect = dstW / Math.max(1, dstH);
  if (srcAspect > dstAspect) {
    const sw = srcH * dstAspect;
    return { sx: (srcW - sw) * 0.5, sy: 0, sw, sh: srcH };
  }
  const sh = srcW / dstAspect;
  return { sx: 0, sy: (srcH - sh) * 0.5, sw: srcW, sh };
}

export function computeDayNightPhase(clockSec: number, cycleMin = 15): {
  phase: number;
  timeOfDay: VisualSettings['timeOfDay'];
  sunElevation: number;
  sunAzimuth: number;
  sunIntensity: number;
} {
  const dur = Math.max(30, cycleMin * 60);
  const phase = ((clockSec % dur) + dur) % dur / dur;
  const sunElevation = Math.sin(phase * Math.PI * 2) * 58;
  const sunAzimuth = phase * 360;
  let timeOfDay: VisualSettings['timeOfDay'] = 'siang';
  if (sunElevation < -5) timeOfDay = 'malam';
  else if (sunElevation < 12) timeOfDay = 'senja';
  else if (sunElevation < 28) timeOfDay = phase > 0.5 ? 'sore' : 'siang';
  const sunIntensity = sunElevation < -5 ? 0.45 : Math.max(0.85, Math.sin(Math.max(0, phase) * Math.PI) * 2.2);
  return { phase, timeOfDay, sunElevation, sunAzimuth, sunIntensity };
}

export function computeHotSwapPatch(oldObj: SceneObject, newAsset: Partial<SceneObject>): SceneObject {
  return {
    ...oldObj,
    ...newAsset,
    id: oldObj.id,
    position: { ...oldObj.position },
    rotationY: oldObj.rotationY,
    waypoints: oldObj.waypoints ? [...oldObj.waypoints] : undefined,
  };
}

export function computeTreeToppleState(
  elapsedSec: number,
  fallDur = 0.75,
  holdDur = 7.0,
  regrowDur = 1.4,
): { phase: 'falling' | 'down' | 'regrowing' | 'standing'; scale: number; tiltRad: number; rotX: number; rotZ: number; fallen: boolean } {
  const e = Math.max(0, elapsedSec);
  if (e < fallDur) {
    const t = e / Math.max(0.05, fallDur);
    const tiltRad = Math.pow(t, 2.2) * (Math.PI * 0.46);
    return { phase: 'falling', scale: 1, tiltRad, rotX: 0, rotZ: -tiltRad, fallen: false };
  }
  if (e < fallDur + holdDur) {
    const tiltRad = Math.PI * 0.46;
    const shrink = Math.max(0.05, 1 - (e - fallDur) / 1.8);
    return { phase: 'down', scale: shrink, tiltRad, rotX: 0, rotZ: -tiltRad, fallen: true };
  }
  if (e < fallDur + holdDur + regrowDur) {
    const t = (e - fallDur - holdDur) / Math.max(0.05, regrowDur);
    return { phase: 'regrowing', scale: Math.max(0.05, Math.min(1, t)), tiltRad: 0, rotX: 0, rotZ: 0, fallen: false };
  }
  return { phase: 'standing', scale: 1, tiltRad: 0, rotX: 0, rotZ: 0, fallen: false };
}

export function computeVehicleDent(damage: number): { scaleY: number; scaleZ: number; roughness: number } {
  const d = Math.max(0, Math.min(1, damage));
  return { scaleY: 1 - d * 0.06, scaleZ: 1 - d * 0.05, roughness: 0.35 + d * 0.5 };
}

export function generateMapWideScatterPoints(
  count: number,
  arenaHalf = 70,
  minSpacing = 10,
  seed = 1337,
): Array<{ x: number; z: number }> {
  const out: Array<{ x: number; z: number }> = [];
  let s = seed | 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
  for (let i = 0; i < count * 8 && out.length < count; i++) {
    const x = (rand() * 2 - 1) * arenaHalf;
    const z = (rand() * 2 - 1) * arenaHalf;
    if (out.every((p) => Math.hypot(p.x - x, p.z - z) >= minSpacing)) {
      out.push({ x, z });
    }
  }
  return out;
}

export function getKidsThemePatch(themeId: string): Partial<VisualSettings> {
  if (themeId === 'sunset' || themeId === 'sore') {
    return { timeOfDay: 'sore', sunElevation: 24, sunAzimuth: 245, sunIntensity: 1.9, exposure: 1.05, fogDistance: 270 };
  }
  if (themeId === 'night' || themeId === 'malam') {
    return { timeOfDay: 'malam', sunElevation: 38, sunAzimuth: 120, sunIntensity: 0.55, exposure: 0.9, fogDistance: 210 };
  }
  if (themeId === 'golden' || themeId === 'senja') {
    return { timeOfDay: 'senja', sunElevation: 12, sunAzimuth: 265, sunIntensity: 1.6, exposure: 1.0, fogDistance: 230 };
  }
  return { timeOfDay: 'siang', sunElevation: 56, sunAzimuth: 52, sunIntensity: 2.15, exposure: 1.08, fogDistance: 340 };
}

export function getRecordDimensions(
  aspect: '16:9' | '9:16',
  resolution: '720p' | '1080p' | '1440p' | '4k' = '1080p',
): { width: number; height: number } {
  const short = resolution === '720p' ? 720 : resolution === '1440p' ? 1440 : resolution === '4k' ? 2160 : 1080;
  const long = Math.round((short * 16) / 9 / 2) * 2;
  return aspect === '9:16' ? { width: short, height: long } : { width: long, height: short };
}

export function isHeavyStructure(assetId: string): boolean {
  return assetId === 'barn' || assetId === 'house' || assetId === 'bridge' || assetId === 'color_garage' || assetId === 'color_tunnel' || assetId === 'counting_tower' || assetId === 'foam_car_wash';
}

export function isTreeAsset(assetId: string): boolean {
  return assetId === 'oak_tree' || assetId === 'pine_tree' || assetId.includes('tree') || assetId.includes('pohon');
}

export function isSolidObstacle(obj: Pick<SceneObject, 'assetId' | 'interaction'>): boolean {
  if (obj.interaction === 'surface') return false;
  return isHeavyStructure(obj.assetId) || isTreeAsset(obj.assetId) || obj.assetId === 'rock_cluster' || obj.assetId === 'barrier';
}

export function isWeaponHittable(obj: Pick<SceneObject, 'interaction' | 'assetId' | 'visible'>): boolean {
  if (obj.visible === false) return false;
  return obj.interaction !== 'surface' && !obj.assetId.includes('road');
}

export function isObjectStuckOrOutOfBounds(x: number, y: number, z: number, arenaHalf = 110): boolean {
  return Math.abs(x) > arenaHalf || Math.abs(z) > arenaHalf || y < -20 || !Number.isFinite(x) || !Number.isFinite(z);
}

const AUTO_SHOTS = ['follow', 'orbit', 'wide', 'top', 'cinematic', 'hood'] as const;
export function pickAutoCameraShot(prev?: string): string {
  const pool = AUTO_SHOTS.filter((s) => s !== prev);
  return pool[Math.floor(Math.random() * pool.length)] ?? 'follow';
}
