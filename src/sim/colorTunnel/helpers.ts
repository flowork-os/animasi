import type { MapPresetId, SceneObject, Waypoint } from '../types.ts';
import {
  BUILTIN_COLOR_TUNNEL_PALETTE,
  COLOR_TUNNEL_DECAL_PREFIX,
  COLOR_TUNNEL_STORAGE_KEY,
  DEFAULT_COLOR_TUNNEL_SETTINGS,
  type ColorTunnelOption,
  type ColorTunnelOrder,
  type ColorTunnelPhraseStyle,
  type ColorTunnelSettings,
  type ColorTunnelVoiceLang,
  type PaintTunnelSpec,
} from './types.ts';

export function clampTunnelSpeed(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.speed;
  return Math.max(5, Math.min(24, Math.round(v)));
}

export function clampIntervalSec(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.intervalSec;
  return Math.max(3, Math.min(35, Math.round(v)));
}

export function clampIntervalRange(minRaw: number, maxRaw: number): { min: number; max: number } {
  const min = Math.max(3, Math.min(30, Math.round(Number.isFinite(minRaw) ? minRaw : DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMinSec)));
  const max = Math.max(min + 1, Math.min(40, Math.round(Number.isFinite(maxRaw) ? maxRaw : DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMaxSec)));
  return { min, max };
}

export function clampWashDurationSec(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.washDurationSec;
  return Math.max(1.2, Math.min(4.5, Number(v.toFixed(1))));
}

export function clampZoomDurationSec(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.zoomDurationSec;
  return Math.max(1.5, Math.min(4.5, Number(v.toFixed(1))));
}

export function clampSprayIntensity(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.sprayIntensity;
  return Math.max(0.5, Math.min(2.0, Number(v.toFixed(1))));
}

export function pickLegDurationSec(
  settings: Pick<ColorTunnelSettings, 'intervalSec' | 'randomInterval' | 'intervalMinSec' | 'intervalMaxSec'>,
  rng: () => number = Math.random,
): number {
  if (!settings.randomInterval) return clampIntervalSec(settings.intervalSec);
  const { min, max } = clampIntervalRange(settings.intervalMinSec, settings.intervalMaxSec);
  const t = Math.max(0, Math.min(0.9999, rng()));
  return Number((min + (max - min) * t).toFixed(1));
}

export function normalizeHexColor(raw: string): string {
  const cleaned = String(raw ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(cleaned)) return cleaned;
  if (/^#[0-9a-f]{3}$/.test(cleaned)) {
    return `#${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}${cleaned[3]}${cleaned[3]}`;
  }
  return '#3b82f6';
}

export function getAllColorOptions(customColors: ReadonlyArray<ColorTunnelOption> = []): ColorTunnelOption[] {
  return [...BUILTIN_COLOR_TUNNEL_PALETTE, ...customColors];
}

export function resolveActiveColorList(
  settings: Pick<ColorTunnelSettings, 'selectedColorIds' | 'customColors'>,
): ColorTunnelOption[] {
  const all = getAllColorOptions(settings.customColors);
  const byId = new Map<string, ColorTunnelOption>();
  for (const c of all) byId.set(c.id, c);

  const picked: ColorTunnelOption[] = [];
  for (const id of settings.selectedColorIds) {
    const found = byId.get(id);
    if (found && !picked.some((p) => p.id === found.id)) picked.push(found);
  }
  return picked.length > 0 ? picked : [BUILTIN_COLOR_TUNNEL_PALETTE[0], BUILTIN_COLOR_TUNNEL_PALETTE[1]];
}

export function formatPaintTunnelDecal(opt: Pick<ColorTunnelOption, 'id' | 'hex' | 'nameEn' | 'nameId'>): string {
  const safe = (s: string) => s.replace(/[|\n\r]/g, ' ').trim();
  return `${COLOR_TUNNEL_DECAL_PREFIX}${normalizeHexColor(opt.hex)}|${safe(opt.nameEn)}|${safe(opt.nameId)}|${safe(opt.id)}`;
}

export function parsePaintTunnelSpec(decalText?: string | null): PaintTunnelSpec | null {
  if (!decalText || !decalText.startsWith(COLOR_TUNNEL_DECAL_PREFIX)) return null;
  const body = decalText.slice(COLOR_TUNNEL_DECAL_PREFIX.length);
  const [rawHex, rawEn, rawId, rawOptId] = body.split('|');
  if (!rawHex) return null;
  const hex = normalizeHexColor(rawHex);
  const nameEn = (rawEn ?? '').trim() || 'Color';
  const nameId = (rawId ?? '').trim() || nameEn;
  const id = (rawOptId ?? '').trim() || nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  return { id, hex, nameEn, nameId };
}

export function isPaintTunnelObject(obj: Pick<SceneObject, 'assetId' | 'decalText'>): boolean {
  return obj.assetId === 'color_tunnel' && parsePaintTunnelSpec(obj.decalText) !== null;
}

export function pickNextBoothColor(
  palette: ReadonlyArray<ColorTunnelOption>,
  currentIndex: number,
  currentHex: string,
  order: ColorTunnelOrder,
  rng: () => number = Math.random,
): { color: ColorTunnelOption; nextIndex: number } {
  const safe = palette.length > 0 ? palette : [BUILTIN_COLOR_TUNNEL_PALETTE[0], BUILTIN_COLOR_TUNNEL_PALETTE[1]];
  if (safe.length === 1) return { color: safe[0], nextIndex: 0 };
  if (order === 'sequential') {
    const nextIndex = (Math.max(0, currentIndex) + 1) % safe.length;
    return { color: safe[nextIndex], nextIndex };
  }
  const curHex = currentHex.toLowerCase();
  const candidates = safe.map((c, idx) => ({ c, idx })).filter(({ c }) => c.hex.toLowerCase() !== curHex);
  const pool = candidates.length > 0 ? candidates : safe.map((c, idx) => ({ c, idx }));
  const pick = pool[Math.floor(Math.max(0, Math.min(0.9999, rng())) * pool.length)];
  return { color: pick.c, nextIndex: pick.idx };
}

export function buildColorExitPhrase(
  spec: Pick<PaintTunnelSpec, 'nameEn' | 'nameId'>,
  lang: ColorTunnelVoiceLang,
  phraseStyle: ColorTunnelPhraseStyle,
  vehicleNameEn?: string,
  vehicleNameId?: string,
): string {
  const vEn = (vehicleNameEn ?? 'Car').trim();
  const vId = (vehicleNameId ?? 'Mobil').trim();
  if (phraseStyle === 'color_vehicle') {
    if (lang === 'id') return `${vId} ${spec.nameId}!`;
    if (lang === 'both') return `${spec.nameEn} ${vEn}! ${vId} ${spec.nameId}!`;
    return `${spec.nameEn} ${vEn}!`;
  }
  if (lang === 'id') return `${spec.nameId}!`;
  if (lang === 'both') return `${spec.nameEn}! ${spec.nameId}!`;
  return `${spec.nameEn}!`;
}

export function buildColorTunnelBadgeLabel(
  spec: Pick<PaintTunnelSpec, 'nameEn' | 'nameId'>,
  lang: ColorTunnelVoiceLang,
): string {
  if (lang === 'id') return spec.nameId.toUpperCase();
  if (lang === 'both') return `${spec.nameEn.toUpperCase()} · ${spec.nameId.toUpperCase()}`;
  return spec.nameEn.toUpperCase();
}

export function isPointNearCorridor(
  px: number,
  pz: number,
  waypoints: ReadonlyArray<Waypoint>,
  clearance = 9,
): boolean {
  const c2 = clearance * clearance;
  for (let i = 0; i < waypoints.length; i++) {
    const dx = px - waypoints[i].x;
    const dz = pz - waypoints[i].z;
    if (dx * dx + dz * dz < c2) return true;
    const next = waypoints[(i + 1) % waypoints.length];
    if (!next || i === waypoints.length - 1) continue;
    const vx = next.x - waypoints[i].x;
    const vz = next.z - waypoints[i].z;
    const len2 = vx * vx + vz * vz;
    if (len2 > 0.001) {
      const t = Math.max(0, Math.min(1, ((px - waypoints[i].x) * vx + (pz - waypoints[i].z) * vz) / len2));
      const pdx = px - (waypoints[i].x + vx * t);
      const pdz = pz - (waypoints[i].z + vz * t);
      if (pdx * pdx + pdz * pdz < c2) return true;
    }
  }
  return false;
}

export function pickSafeColorTunnelMap(
  allPresetIds: ReadonlyArray<MapPresetId>,
  excludeId?: MapPresetId,
): MapPresetId {
  const excluded = new Set(['laut', 'udara']);
  const candidates = allPresetIds.filter((id) => !excluded.has(id));
  const pool = candidates.length > 1 && excludeId ? candidates.filter((id) => id !== excludeId) : candidates;
  return pool[Math.floor(Math.random() * pool.length)] ?? allPresetIds[0];
}

export function loadColorTunnelSettings(): ColorTunnelSettings {
  try {
    const raw = localStorage.getItem(COLOR_TUNNEL_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_COLOR_TUNNEL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ColorTunnelSettings>;
    const customColors: ColorTunnelOption[] = Array.isArray(parsed.customColors)
      ? parsed.customColors
          .filter((c): c is ColorTunnelOption => Boolean(c && typeof c.id === 'string' && typeof c.hex === 'string'))
          .map((c) => ({
            id: c.id,
            hex: normalizeHexColor(c.hex),
            nameEn: String(c.nameEn || 'Custom').trim().slice(0, 24),
            nameId: String(c.nameId || c.nameEn || 'Kustom').trim().slice(0, 24),
            isCustom: true,
          }))
      : [];
    const validIds = new Set(getAllColorOptions(customColors).map((c) => c.id));
    const filteredIds = Array.isArray(parsed.selectedColorIds)
      ? parsed.selectedColorIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
      : [];
    const uniqueValidIds = Array.from(new Set(filteredIds));
    const selectedColorIds =
      uniqueValidIds.length >= 2
        ? uniqueValidIds
        : [...DEFAULT_COLOR_TUNNEL_SETTINGS.selectedColorIds];
    const range = clampIntervalRange(
      Number(parsed.intervalMinSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMinSec),
      Number(parsed.intervalMaxSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMaxSec),
    );
    return {
      active: false,
      vehicleAssetId: typeof parsed.vehicleAssetId === 'string' && parsed.vehicleAssetId.trim() ? parsed.vehicleAssetId : DEFAULT_COLOR_TUNNEL_SETTINGS.vehicleAssetId,
      selectedColorIds,
      customColors,
      layoutMode: parsed.layoutMode === 'single' ? 'single' : 'spread',
      speed: clampTunnelSpeed(Number(parsed.speed ?? DEFAULT_COLOR_TUNNEL_SETTINGS.speed)),
      intervalSec: clampIntervalSec(Number(parsed.intervalSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.intervalSec)),
      randomInterval: parsed.randomInterval !== false,
      intervalMinSec: range.min,
      intervalMaxSec: range.max,
      washDurationSec: clampWashDurationSec(Number(parsed.washDurationSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.washDurationSec)),
      zoomDurationSec: clampZoomDurationSec(Number(parsed.zoomDurationSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.zoomDurationSec)),
      order: parsed.order === 'random' ? 'random' : 'sequential',
      voiceLang: parsed.voiceLang === 'id' || parsed.voiceLang === 'both' ? parsed.voiceLang : 'en',
      phraseStyle: parsed.phraseStyle === 'color_vehicle' ? 'color_vehicle' : 'color',
      sprayIntensity: clampSprayIntensity(Number(parsed.sprayIntensity ?? DEFAULT_COLOR_TUNNEL_SETTINGS.sprayIntensity)),
      loop: parsed.loop !== false,
      preferTts: Boolean(parsed.preferTts),
      cleanCorridor: parsed.cleanCorridor !== false,
    };
  } catch {
    return { ...DEFAULT_COLOR_TUNNEL_SETTINGS };
  }
}

export function saveColorTunnelSettings(settings: ColorTunnelSettings): void {
  try {
    localStorage.setItem(COLOR_TUNNEL_STORAGE_KEY, JSON.stringify({ ...settings, active: false }));
  } catch {
    // ignore storage errors
  }
}
