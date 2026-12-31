/**
 * Proof of Play & IAB/MRC Viewable Impression tracker (pure TypeScript, zero DOM/Three.js).
 *
 * Standards enforced:
 *   - Viewable Impression: >= 50% of billboard screen bounds inside viewport continuously for >= 1.0s.
 *   - Aggregated cleanly per `(campaignId, mode, mapId)` so advertisers receive transparent reports.
 */

import {
  MRC_MIN_SCREEN_COVERAGE,
  MRC_MIN_VIEWABLE_SEC,
  type AdModeKey,
} from './adPlatform.ts';

export const AD_PROOF_OF_PLAY_STORAGE_KEY = 'flow_ad_proof_of_play_v1';

export interface ProofOfPlayEntry {
  campaignId: string;
  label: string;
  mode: AdModeKey;
  mapId: string;
  impressions: number;
  viewableSeconds: number;
  lastSeenAt: string;
}

export interface ProofOfPlayActiveTrack {
  continuousVisibleSec: number;
  countedThisPass: boolean;
}

export interface ProofOfPlayStore {
  entries: Record<string, ProofOfPlayEntry>;
  /** Transient per-billboard-instance tracking state (not serialized). */
  runtime: Record<string, ProofOfPlayActiveTrack>;
}

export function makeProofKey(campaignId: string, mode: AdModeKey, mapId: string): string {
  return `${campaignId}::${mode}::${mapId}`;
}

export function createProofOfPlayStore(
  initialEntries: Record<string, ProofOfPlayEntry> = {},
): ProofOfPlayStore {
  return {
    entries: { ...initialEntries },
    runtime: {},
  };
}

/**
 * Computes how much of a 2D projected bounding rectangle (in NDC `[-1, 1]`) overlaps
 * the visible camera viewport relative to its own projected area (`0..1`).
 */
export function computeShortsNdcClipHalfX(viewportAspect: number): number {
  const safeAspect = viewportAspect > 0.1 && Number.isFinite(viewportAspect) ? viewportAspect : 16 / 9;
  const target = 9 / 16;
  return Math.max(0.15, Math.min(1, target / safeAspect));
}

export function computeProjectedCoverageRatio(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  allBehindCamera = false,
  clipHalfX = 1,
): number {
  if (allBehindCamera) return 0;
  const w = maxX - minX;
  const h = maxY - minY;
  if (!(w > 1e-4) || !(h > 1e-4)) return 0;
  const totalArea = w * h;
  const hx = Math.max(0.05, Math.min(1, clipHalfX));
  const clippedMinX = Math.max(-hx, minX);
  const clippedMaxX = Math.min(hx, maxX);
  const clippedMinY = Math.max(-1, minY);
  const clippedMaxY = Math.min(1, maxY);
  const iw = clippedMaxX - clippedMinX;
  const ih = clippedMaxY - clippedMinY;
  if (iw <= 0 || ih <= 0) return 0;
  return Math.max(0, Math.min(1, (iw * ih) / totalArea));
}

/**
 * Records a visibility sample for one physical billboard instance.
 * Increments `impressions` strictly ONCE per continuous >= 1.0s MRC-viewable pass,
 * and accumulates exact `viewableSeconds` whenever coverage >= 50%.
 */
export function recordVisibilitySample(
  store: ProofOfPlayStore,
  sample: {
    instanceId: string;
    campaignId: string;
    label: string;
    mode: AdModeKey;
    mapId: string;
    coverageRatio: number;
    dtSec: number;
    nowIso?: string;
  },
): boolean {
  const safeDt = Math.max(0, Math.min(1.0, sample.dtSec));
  let track = store.runtime[sample.instanceId];
  if (!track) {
    track = { continuousVisibleSec: 0, countedThisPass: false };
    store.runtime[sample.instanceId] = track;
  }

  const isViewable = sample.coverageRatio >= MRC_MIN_SCREEN_COVERAGE;
  if (!isViewable) {
    track.continuousVisibleSec = 0;
    track.countedThisPass = false;
    return false;
  }

  track.continuousVisibleSec += safeDt;
  const key = makeProofKey(sample.campaignId, sample.mode, sample.mapId);
  let entry = store.entries[key];
  if (!entry) {
    entry = {
      campaignId: sample.campaignId,
      label: sample.label || sample.campaignId,
      mode: sample.mode,
      mapId: sample.mapId,
      impressions: 0,
      viewableSeconds: 0,
      lastSeenAt: sample.nowIso ?? new Date().toISOString(),
    };
    store.entries[key] = entry;
  }
  entry.label = sample.label || entry.label;
  entry.viewableSeconds = Number((entry.viewableSeconds + safeDt).toFixed(2));
  entry.lastSeenAt = sample.nowIso ?? new Date().toISOString();

  if (!track.countedThisPass && track.continuousVisibleSec >= MRC_MIN_VIEWABLE_SEC) {
    entry.impressions += 1;
    track.countedThisPass = true;
    return true;
  }
  return false;
}

export interface ProofOfPlaySummaryRow {
  campaignId: string;
  label: string;
  totalImpressions: number;
  totalViewableSec: number;
  modes: AdModeKey[];
  maps: string[];
  lastSeenAt: string;
}

export function summarizeProofOfPlay(
  entries: Record<string, ProofOfPlayEntry>,
): ProofOfPlaySummaryRow[] {
  const byCampaign = new Map<
    string,
    {
      campaignId: string;
      label: string;
      totalImpressions: number;
      totalViewableSec: number;
      modes: Set<AdModeKey>;
      maps: Set<string>;
      lastSeenAt: string;
    }
  >();

  for (const e of Object.values(entries)) {
    let agg = byCampaign.get(e.campaignId);
    if (!agg) {
      agg = {
        campaignId: e.campaignId,
        label: e.label,
        totalImpressions: 0,
        totalViewableSec: 0,
        modes: new Set(),
        maps: new Set(),
        lastSeenAt: e.lastSeenAt,
      };
      byCampaign.set(e.campaignId, agg);
    }
    agg.totalImpressions += e.impressions;
    agg.totalViewableSec += e.viewableSeconds;
    agg.modes.add(e.mode);
    agg.maps.add(e.mapId);
    if (e.lastSeenAt > agg.lastSeenAt) agg.lastSeenAt = e.lastSeenAt;
  }

  return Array.from(byCampaign.values())
    .map((r) => ({
      campaignId: r.campaignId,
      label: r.label,
      totalImpressions: r.totalImpressions,
      totalViewableSec: Number(r.totalViewableSec.toFixed(1)),
      modes: Array.from(r.modes),
      maps: Array.from(r.maps),
      lastSeenAt: r.lastSeenAt,
    }))
    .sort((a, b) => b.totalImpressions - a.totalImpressions || b.totalViewableSec - a.totalViewableSec);
}

function escapeCsv(v: string | number): string {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportProofOfPlayCsv(entries: Record<string, ProofOfPlayEntry>): string {
  const header = ['campaign_id', 'label', 'mode', 'map_id', 'impressions_mrc', 'viewable_seconds', 'last_seen_at'];
  const rows = Object.values(entries)
    .sort((a, b) => b.impressions - a.impressions || b.viewableSeconds - a.viewableSeconds)
    .map((e) =>
      [
        escapeCsv(e.campaignId),
        escapeCsv(e.label),
        escapeCsv(e.mode),
        escapeCsv(e.mapId),
        e.impressions,
        e.viewableSeconds.toFixed(2),
        escapeCsv(e.lastSeenAt),
      ].join(','),
    );
  return [header.join(','), ...rows].join('\n');
}

export function loadProofOfPlayEntries(): Record<string, ProofOfPlayEntry> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(AD_PROOF_OF_PLAY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, ProofOfPlayEntry> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const e = v as Partial<ProofOfPlayEntry>;
      if (typeof e.campaignId !== 'string' || typeof e.mapId !== 'string') continue;
      out[k] = {
        campaignId: e.campaignId,
        label: typeof e.label === 'string' ? e.label : e.campaignId,
        mode:
          e.mode === 'colors' ||
          e.mode === 'spell' ||
          e.mode === 'az' ||
          e.mode === 'shapes' ||
          e.mode === 'quiz' ||
          e.mode === 'vclip'
            ? e.mode
            : 'manual',
        mapId: e.mapId,
        impressions: Math.max(0, Math.floor(Number(e.impressions) || 0)),
        viewableSeconds: Math.max(0, Number(Number(e.viewableSeconds) || 0)),
        lastSeenAt: typeof e.lastSeenAt === 'string' ? e.lastSeenAt : '',
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveProofOfPlayEntries(entries: Record<string, ProofOfPlayEntry>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(AD_PROOF_OF_PLAY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearProofOfPlayEntries(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(AD_PROOF_OF_PLAY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
