import {
  buildUniqueDirectorSettings,
  buildVClipFingerprint,
  computeVClipUniquenessScore,
  DEFAULT_VCLIP_DIRECTOR_SETTINGS,
  type VClipDirectorSettings,
} from './director.ts';
import type { VClipProjectConfig } from './types.ts';

export const VCLIP_FINGERPRINT_HISTORY_KEY = 'flow_animation_vclip_fingerprints_v1';
export const VCLIP_FINGERPRINT_MAX_HISTORY = 30;
export const VCLIP_QC_WARN_THRESHOLD = 60;
export const VCLIP_QC_RISK_THRESHOLD = 35;

export interface VClipFingerprintRecord {
  id: string;
  fingerprint: string;
  title: string;
  seed: number;
  uniquenessPercent: number;
  createdAtIso: string;
}

export type VClipPreExportQcLevel = 'pass' | 'warn' | 'risk';

export interface VClipPreExportQcReport {
  fingerprint: string;
  uniquenessPercent: number;
  historyCount: number;
  similarCount: number;
  exactMatchTitle: string | null;
  level: VClipPreExportQcLevel;
  message: string;
}

export function normalizeFingerprintHistory(raw: unknown): VClipFingerprintRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: VClipFingerprintRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<VClipFingerprintRecord>;
    if (typeof rec.fingerprint !== 'string' || !rec.fingerprint.trim()) continue;
    out.push({
      id: typeof rec.id === 'string' && rec.id.trim() ? rec.id : `fp_${out.length}_${Date.now()}`,
      fingerprint: rec.fingerprint.trim(),
      title: typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim() : 'Tanpa Judul',
      seed: typeof rec.seed === 'number' && Number.isFinite(rec.seed) ? rec.seed >>> 0 : DEFAULT_VCLIP_DIRECTOR_SETTINGS.seed,
      uniquenessPercent: typeof rec.uniquenessPercent === 'number' && Number.isFinite(rec.uniquenessPercent)
        ? Math.max(0, Math.min(100, Math.round(rec.uniquenessPercent)))
        : 96,
      createdAtIso: typeof rec.createdAtIso === 'string' && rec.createdAtIso.trim()
        ? rec.createdAtIso
        : new Date(0).toISOString(),
    });
  }
  return out.slice(0, VCLIP_FINGERPRINT_MAX_HISTORY);
}

/**
 * Prepends a new export fingerprint record, deduplicating an identical older
 * fingerprint so the newest timestamp stays at the head, and caps list size.
 */
export function appendFingerprintHistory(
  history: readonly VClipFingerprintRecord[],
  record: VClipFingerprintRecord,
  maxCount = VCLIP_FINGERPRINT_MAX_HISTORY,
): VClipFingerprintRecord[] {
  const safeMax = Math.max(1, Math.floor(maxCount));
  const filtered = history.filter((h) => h.fingerprint !== record.fingerprint);
  return [record, ...filtered].slice(0, safeMax);
}

function fingerprintOverlapRatio(a: string, b: string): number {
  const pa = a.split('|');
  const pb = b.split('|');
  const len = Math.max(1, Math.min(pa.length, pb.length));
  let same = 0;
  for (let i = 0; i < len; i++) if (pa[i] === pb[i]) same++;
  return same / Math.max(1, pa.length);
}

/**
 * Evaluates whether the current VClip project looks sufficiently unique
 * relative to past exported fingerprints before rendering an MP4.
 */
export function evaluatePreExportQc(
  config: VClipProjectConfig,
  history: readonly VClipFingerprintRecord[],
): VClipPreExportQcReport {
  const prevFps = history.map((h) => h.fingerprint);
  const { fingerprint, percent } = computeVClipUniquenessScore(config, prevFps);
  const exact = history.find((h) => h.fingerprint === fingerprint) ?? null;
  const similarCount = history.filter((h) => fingerprintOverlapRatio(fingerprint, h.fingerprint) >= 0.5).length;

  if (exact || percent < VCLIP_QC_RISK_THRESHOLD) {
    return {
      fingerprint,
      uniquenessPercent: exact ? Math.min(percent, 15) : percent,
      historyCount: history.length,
      similarCount,
      exactMatchTitle: exact?.title ?? null,
      level: 'risk',
      message: exact
        ? `Duplikat dengan "${exact.title}". Acak gaya baru sebelum export.`
        : `Terlalu mirip dengan ${similarCount} export terakhir. Disarankan acak ulang.`,
    };
  }
  if (percent < VCLIP_QC_WARN_THRESHOLD) {
    return {
      fingerprint,
      uniquenessPercent: percent,
      historyCount: history.length,
      similarCount,
      exactMatchTitle: null,
      level: 'warn',
      message: `Cukup mirip dengan ${similarCount} export lalu (${percent}%).`,
    };
  }
  return {
    fingerprint,
    uniquenessPercent: percent,
    historyCount: history.length,
    similarCount,
    exactMatchTitle: null,
    level: 'pass',
    message: history.length === 0
      ? 'Aman — belum ada riwayat export sebelumnya.'
      : `Aman & unik dibanding ${history.length} export terakhir.`,
  };
}

/**
 * Deterministically searches candidate seeds to pick a Director style set
 * with the highest uniqueness score against the saved fingerprint history.
 */
export function rollUniqueDirectorForQc(
  config: VClipProjectConfig,
  history: readonly VClipFingerprintRecord[],
  seedBase?: number,
): VClipDirectorSettings {
  const baseSeed = ((seedBase ?? ((config.director?.seed ?? 202601) * 1664525 + 1013904223)) >>> 0) || 202607;
  const prevFps = history.map((h) => h.fingerprint);
  let best = buildUniqueDirectorSettings(baseSeed);
  let bestScore = -1;
  for (let i = 0; i < 12; i++) {
    const candidateSeed = ((baseSeed + i * 7919) >>> 0) || (202609 + i);
    const candidateDir = buildUniqueDirectorSettings(candidateSeed);
    const score = computeVClipUniquenessScore({ ...config, director: candidateDir }, prevFps).percent;
    if (score > bestScore) {
      bestScore = score;
      best = candidateDir;
    }
    if (score >= 85) break;
  }
  return best;
}

export function createFingerprintRecord(
  config: VClipProjectConfig,
  history: readonly VClipFingerprintRecord[],
  nowIso = new Date().toISOString(),
): VClipFingerprintRecord {
  const qc = evaluatePreExportQc(config, history);
  const seed = (config.director?.seed ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS.seed) >>> 0;
  return {
    id: `vclip_fp_${seed}_${nowIso.replace(/[^0-9]/g, '').slice(0, 14)}`,
    fingerprint: buildVClipFingerprint(config),
    title: config.title.trim() || 'Tanpa Judul',
    seed,
    uniquenessPercent: qc.uniquenessPercent,
    createdAtIso: nowIso,
  };
}
