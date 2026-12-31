import { isEduAdMode, normalizeAdModeKey, type AdModeKey, type AdVideoFormat } from '../adPlatform.ts';
import {
  DEFAULT_AD_BILLBOARDS_CONFIG,
  MAX_COPIES_PER_AD,
  MAX_TOTAL_AD_BILLBOARDS,
} from './constants.ts';
import type {
  AdBillboardItem,
  AdBillboardsConfig,
  AdFrameStyle,
  AdMediaKind,
  AdSpreadPattern,
} from './types.ts';

export function createSeededRng(seed: number): () => number {
  let s = (Math.floor(seed) >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeHex(raw: string | undefined, fallback: string): string {
  const cleaned = String(raw ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(cleaned)) return cleaned;
  if (/^#[0-9a-f]{3}$/.test(cleaned)) {
    return `#${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}${cleaned[3]}${cleaned[3]}`;
  }
  return fallback;
}

export function createDefaultAdItem(
  kind: AdMediaKind = 'text',
  overrides: Partial<AdBillboardItem> = {},
): AdBillboardItem {
  const id = overrides.id ?? `ad_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`;
  const defaultsByKind: Record<AdMediaKind, Pick<AdBillboardItem, 'text' | 'subtext' | 'style' | 'frameColor' | 'bgColor' | 'textColor'>> = {
    text: {
      text: 'PROMO BISNIS ANDA',
      subtext: 'Hubungi Kami Sekarang',
      style: 'billboard',
      frameColor: '#f59e0b',
      bgColor: '#0f172a',
      textColor: '#f8fafc',
    },
    image: {
      text: 'Banner Gambar',
      subtext: '',
      style: 'billboard',
      frameColor: '#38bdf8',
      bgColor: '#0b1120',
      textColor: '#f8fafc',
    },
    video: {
      text: 'Video Iklan',
      subtext: '',
      style: 'videotron',
      frameColor: '#a855f7',
      bgColor: '#090d16',
      textColor: '#f8fafc',
    },
  };
  return normalizeAdItem({
    id,
    kind,
    ...defaultsByKind[kind],
    scale: 1,
    copies: 1,
    ...overrides,
  });
}

export function normalizeAdItem(raw: Partial<AdBillboardItem> & { id: string }): AdBillboardItem {
  const kind: AdMediaKind = raw.kind === 'image' || raw.kind === 'video' ? raw.kind : 'text';
  const style: AdFrameStyle =
    raw.style === 'videotron' || raw.style === 'totem' ? raw.style : 'billboard';
  const copies = Math.max(1, Math.min(MAX_COPIES_PER_AD, Math.round(Number(raw.copies) || 1)));
  const scale = Number(Math.max(0.65, Math.min(1.65, Number(raw.scale) || 1)).toFixed(2));
  const VALID_MODES: ReadonlySet<AdModeKey> = new Set([
    'colors',
    'spell',
    'az',
    'shapes',
    'quiz',
    'manual',
    'vclip',
  ]);
  const cleanDate = (v: unknown): string | undefined =>
    typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : undefined;
  const cleanModes = (v: unknown): AdModeKey[] | undefined => {
    if (!Array.isArray(v)) return undefined;
    const picked = Array.from(
      new Set(v.filter((m): m is AdModeKey => typeof m === 'string' && VALID_MODES.has(m as AdModeKey))),
    );
    return picked.length > 0 ? picked : undefined;
  };
  return {
    id: String(raw.id).trim() || `ad_${Math.floor(Math.random() * 1e6)}`,
    campaignId: typeof raw.campaignId === 'string' && raw.campaignId.trim() ? raw.campaignId.trim().slice(0, 64) : undefined,
    kind,
    text: String(raw.text ?? '').slice(0, 80),
    subtext: String(raw.subtext ?? '').slice(0, 100),
    textColor: normalizeHex(raw.textColor, '#f8fafc'),
    bgColor: normalizeHex(raw.bgColor, '#0f172a'),
    mediaId: raw.mediaId ? String(raw.mediaId) : undefined,
    mediaName: raw.mediaName ? String(raw.mediaName).slice(0, 120) : undefined,
    mediaMime: raw.mediaMime ? String(raw.mediaMime).slice(0, 60) : undefined,
    mediaWidth: Number.isFinite(Number(raw.mediaWidth)) && Number(raw.mediaWidth) > 0 ? Math.round(Number(raw.mediaWidth)) : undefined,
    mediaHeight: Number.isFinite(Number(raw.mediaHeight)) && Number(raw.mediaHeight) > 0 ? Math.round(Number(raw.mediaHeight)) : undefined,
    fitMode: raw.fitMode === 'contain' ? 'contain' : 'cover',
    style,
    frameColor: normalizeHex(raw.frameColor, '#f59e0b'),
    scale,
    copies,
    paused: Boolean(raw.paused) || undefined,
    startAt: cleanDate(raw.startAt),
    endAt: cleanDate(raw.endAt),
    targetModes: cleanModes(raw.targetModes),
    protectedSlot: Boolean(raw.protectedSlot) || undefined,
  };
}

export function shouldProtectAdBillboard(
  item: Pick<AdBillboardItem, 'protectedSlot'>,
  config: Pick<AdBillboardsConfig, 'protectInEdu'>,
  modeTag?: string | null,
): boolean {
  if (item.protectedSlot) return true;
  if (config.protectInEdu === false) return false;
  return isEduAdMode(normalizeAdModeKey(modeTag));
}

export function exportAdCampaignsJson(config: AdBillboardsConfig): string {
  return JSON.stringify(
    {
      schema: 'flow_ad_campaigns_v1',
      exportedAt: new Date().toISOString(),
      config: normalizeAdBillboardsConfig(config),
    },
    null,
    2,
  );
}

export function importAdCampaignsJson(rawJson: string): AdBillboardsConfig | null {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate =
      'config' in (parsed as Record<string, unknown>)
        ? (parsed as { config: unknown }).config
        : parsed;
    return normalizeAdBillboardsConfig(candidate);
  } catch {
    return null;
  }
}

export function normalizeAdBillboardsConfig(raw: unknown): AdBillboardsConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [] };
  const obj = raw as Partial<AdBillboardsConfig>;
  const isLegacyV1 = Number(obj.modeVersion) < 2 || obj.modeVersion === undefined;
  const pattern: AdSpreadPattern = isLegacyV1
    ? 'wash_only'
    : obj.pattern === 'ring' || obj.pattern === 'center_cluster' || obj.pattern === 'random_all'
      ? obj.pattern
      : 'wash_only';
  const items = Array.isArray(obj.items)
    ? (obj.items as unknown[])
        .filter((it): it is Partial<AdBillboardItem> & { id: string } => Boolean(it && typeof it === 'object' && 'id' in it))
        .slice(0, MAX_TOTAL_AD_BILLBOARDS)
        .map((it) => normalizeAdItem(it))
    : [];
  const respawnDelaySec = Math.max(3, Math.min(60, Math.round(Number(obj.respawnDelaySec) || 10)));
  const videoFormat: AdVideoFormat =
    obj.videoFormat === '16:9' || obj.videoFormat === '9:16' ? obj.videoFormat : 'auto';
  return {
    enabled: obj.enabled !== false,
    pattern,
    autoEduStrategic: obj.autoEduStrategic !== false,
    doubleSided: obj.doubleSided !== false,
    respawnOnHit: Boolean(obj.respawnOnHit),
    respawnDelaySec,
    protectInEdu: obj.protectInEdu !== false,
    videoFormat,
    showShortsSafeZone: obj.showShortsSafeZone !== false,
    seed: Number.isFinite(Number(obj.seed)) ? Math.floor(Number(obj.seed)) : 2026,
    modeVersion: 2,
    items,
  };
}
