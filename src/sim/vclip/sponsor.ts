import { isAdCampaignActive } from '../adPlatform.ts';
import { AD_STYLE_DIMS, DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem, type AdBillboardsConfig, type AdFrameStyle } from '../adBillboards.ts';
import type { VClipColorGrade } from './types.ts';

export interface VClipSponsorSettings {
  enabled: boolean;
  /** Empty string = rotate across active VClip-eligible campaigns; non-empty = lock whole song to 1 sponsor. */
  exclusiveCampaignId: string;
  showLowerThird: boolean;
  showEndSlate: boolean;
}

export const DEFAULT_VCLIP_SPONSOR_SETTINGS: VClipSponsorSettings = {
  enabled: true,
  exclusiveCampaignId: '',
  showLowerThird: true,
  showEndSlate: true,
};

export interface VClipDiegeticTint {
  tintHex: string;
  tintStrength: number;
  emissiveIntensity: number;
  borderHex: string;
}

export interface VClipResolvedCampaigns {
  items: AdBillboardItem[];
  primary: AdBillboardItem;
  isFallback: boolean;
  isExclusive: boolean;
}

export interface SponsorFrameCandidate {
  timeSec: number;
  coverageRatio: number;
  surfaceId: string;
  campaignId: string;
  label: string;
}

const DIEGETIC_TINTS: Readonly<Record<VClipColorGrade, VClipDiegeticTint>> = {
  sad_rain_blue: { tintHex: '#254169', tintStrength: 0.28, emissiveIntensity: 0.72, borderHex: '#60a5fa' },
  warm_sunset: { tintHex: '#7c3f1d', tintStrength: 0.22, emissiveIntensity: 0.64, borderHex: '#f59e0b' },
  cyber_neon: { tintHex: '#4c1d95', tintStrength: 0.24, emissiveIntensity: 1.05, borderHex: '#ec4899' },
  monochrome_film: { tintHex: '#33363b', tintStrength: 0.58, emissiveIntensity: 0.42, borderHex: '#d1d5db' },
  clean_daylight: { tintHex: '#f8fafc', tintStrength: 0.06, emissiveIntensity: 0.28, borderHex: '#f59e0b' },
  teal_orange: { tintHex: '#155e75', tintStrength: 0.22, emissiveIntensity: 0.78, borderHex: '#fb923c' },
  golden_honey: { tintHex: '#92400e', tintStrength: 0.2, emissiveIntensity: 0.56, borderHex: '#fbbf24' },
  pastel_mint: { tintHex: '#99f6e4', tintStrength: 0.1, emissiveIntensity: 0.34, borderHex: '#2dd4bf' },
  emerald_mist: { tintHex: '#064e3b', tintStrength: 0.26, emissiveIntensity: 0.72, borderHex: '#34d399' },
  sepia_warm: { tintHex: '#78350f', tintStrength: 0.34, emissiveIntensity: 0.48, borderHex: '#d97706' },
};

export function getVClipDiegeticAdTint(grade: VClipColorGrade): VClipDiegeticTint {
  return DIEGETIC_TINTS[grade] ?? DIEGETIC_TINTS.sad_rain_blue;
}

export function normalizeVClipSponsorSettings(
  raw?: Partial<VClipSponsorSettings> | null,
): VClipSponsorSettings {
  return {
    enabled: raw?.enabled !== false,
    exclusiveCampaignId: typeof raw?.exclusiveCampaignId === 'string' ? raw.exclusiveCampaignId.trim() : '',
    showLowerThird: raw?.showLowerThird !== false,
    showEndSlate: raw?.showEndSlate !== false,
  };
}

/**
 * Resolves eligible VClip sponsor campaigns from the SSOT AdBillboardsConfig.
 * Honors schedule/pause/targetModes('vclip'), Sponsor Exclusivity Lock, and
 * falls back cleanly to DEFAULT_EMPTY_WASH_AD_ITEM when no active campaign exists.
 */
export function resolveVClipEligibleCampaigns(
  adConfig: Pick<AdBillboardsConfig, 'enabled' | 'items'>,
  sponsorInput?: Partial<VClipSponsorSettings> | null,
  nowMs = Date.now(),
): VClipResolvedCampaigns {
  const sponsor = normalizeVClipSponsorSettings(sponsorInput);
  if (!sponsor.enabled) {
    return {
      items: [DEFAULT_EMPTY_WASH_AD_ITEM],
      primary: DEFAULT_EMPTY_WASH_AD_ITEM,
      isFallback: true,
      isExclusive: false,
    };
  }

  const eligible = adConfig.enabled
    ? adConfig.items.filter((it) => isAdCampaignActive(it, nowMs, 'vclip'))
    : [];

  if (sponsor.exclusiveCampaignId) {
    const locked = eligible.find(
      (it) => (it.campaignId || it.id) === sponsor.exclusiveCampaignId || it.id === sponsor.exclusiveCampaignId,
    );
    if (locked) {
      return { items: [locked], primary: locked, isFallback: false, isExclusive: true };
    }
  }

  if (eligible.length === 0) {
    return {
      items: [DEFAULT_EMPTY_WASH_AD_ITEM],
      primary: DEFAULT_EMPTY_WASH_AD_ITEM,
      isFallback: true,
      isExclusive: false,
    };
  }

  return { items: eligible, primary: eligible[0], isFallback: false, isExclusive: false };
}

/**
 * Deterministically selects the single active banner campaign for a VClip session (segment).
 * Rotates through eligible campaigns as segmentIndex advances, and honors single-item
 * exclusive locks or fallback items without mutating the source array.
 */
export function pickVClipBannerForSession(
  items: readonly AdBillboardItem[],
  segmentIndex: number,
  seed = 0,
): AdBillboardItem {
  if (!items.length) return DEFAULT_EMPTY_WASH_AD_ITEM;
  if (items.length === 1) return items[0];
  const zeroBasedSeg = Math.max(0, Math.floor(segmentIndex) - 1);
  const seedOffset = Math.abs(Math.trunc(seed)) % items.length;
  const idx = (zeroBasedSeg + seedOffset) % items.length;
  return items[idx] ?? items[0];
}

export interface VClipBannerSpec {
  effectiveStyle: 'billboard' | 'videotron';
  aspectRatio: number;
  widthM: number;
  heightM: number;
  widthPx: number;
  heightPx: number;
  ratioLabel: string;
}

/**
 * Computes exact horizontal VClip banner dimensions from SSOT `AD_STYLE_DIMS`
 * so uploaded campaign media matches the Reklame settings without distortion or cropping.
 * Portrait `totem` items gracefully map to horizontal `billboard` (2.22:1) on the MV stage.
 */
export function getVClipBannerSpec(style: AdFrameStyle = 'billboard', baseWidthM = 3.4): VClipBannerSpec {
  const effectiveStyle: 'billboard' | 'videotron' = style === 'videotron' ? 'videotron' : 'billboard';
  const dim = AD_STYLE_DIMS[effectiveStyle];
  const aspectRatio = dim.boardW / dim.boardH;
  const widthM = Math.max(0.5, baseWidthM);
  const heightM = widthM / aspectRatio;
  return {
    effectiveStyle,
    aspectRatio,
    widthM,
    heightM,
    widthPx: 1280,
    heightPx: effectiveStyle === 'videotron' ? 640 : 576,
    ratioLabel: dim.ratioLabel,
  };
}

/**
 * Thin lower-third sponsor cue appearing briefly after the opening title card
 * (and once again near the middle chorus), staying strictly clear of the title card.
 */
export function evaluateSponsorLowerThirdAlpha(
  timeSec: number,
  durationSec: number,
  enabled: boolean,
): number {
  if (!enabled || durationSec < 12) return 0;
  const windows: Array<[number, number]> = [[6.0, 11.5]];
  if (durationSec >= 48) {
    const mid = durationSec * 0.45;
    windows.push([mid, Math.min(durationSec - 6.0, mid + 5.5)]);
  }
  let best = 0;
  for (const [start, end] of windows) {
    if (timeSec < start || timeSec > end) continue;
    const fadeIn = Math.min(1, (timeSec - start) / 0.6);
    const fadeOut = Math.min(1, (end - timeSec) / 0.7);
    best = Math.max(best, Math.min(fadeIn, fadeOut));
  }
  return Math.max(0, Math.min(1, best));
}

/** Smooth closing sponsor end-slate appearing cleanly during the outro before full black fade. */
export function evaluateSponsorEndSlateAlpha(
  timeSec: number,
  durationSec: number,
  enabled: boolean,
): number {
  if (!enabled || durationSec < 10) return 0;
  const start = Math.max(6, durationSec - 4.8);
  const end = Math.max(start + 1.2, durationSec - 0.55);
  if (timeSec < start || timeSec > end) return 0;
  const fadeIn = Math.min(1, (timeSec - start) / 0.65);
  const fadeOut = Math.min(1, (end - timeSec) / 0.65);
  return Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));
}

/**
 * Greedy selector picking up to `maxCount` highest-MRC-coverage distinct timestamps
 * separated by at least `minSpacingSec` for Sponsor Deck proof PNG snapshots.
 */
export function pickBestSponsorDeckCandidates<T extends SponsorFrameCandidate>(
  candidates: readonly T[],
  maxCount = 3,
  minSpacingSec = 3.0,
): T[] {
  const sorted = candidates
    .filter((c) => c.coverageRatio >= 0.5)
    .slice()
    .sort((a, b) => b.coverageRatio - a.coverageRatio || a.timeSec - b.timeSec);
  const picked: T[] = [];
  for (const cand of sorted) {
    if (picked.length >= maxCount) break;
    if (picked.some((p) => Math.abs(p.timeSec - cand.timeSec) < minSpacingSec)) continue;
    picked.push(cand);
  }
  return picked.sort((a, b) => a.timeSec - b.timeSec);
}
