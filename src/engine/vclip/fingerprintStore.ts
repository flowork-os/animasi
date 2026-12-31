import {
  appendFingerprintHistory,
  createFingerprintRecord,
  normalizeFingerprintHistory,
  VCLIP_FINGERPRINT_HISTORY_KEY,
  type VClipFingerprintRecord,
} from '../../sim/vclip/fingerprintHistory.ts';
import type { VClipProjectConfig } from '../../sim/vclip/types.ts';

/**
 * Loads saved VClip export fingerprints from localStorage safely.
 */
export function loadVClipFingerprintHistory(): VClipFingerprintRecord[] {
  try {
    const raw = window.localStorage.getItem(VCLIP_FINGERPRINT_HISTORY_KEY);
    if (!raw) return [];
    return normalizeFingerprintHistory(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveVClipFingerprintHistory(history: readonly VClipFingerprintRecord[]): void {
  try {
    window.localStorage.setItem(VCLIP_FINGERPRINT_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota or private-mode failures cleanly.
  }
}

/**
 * Records a successfully exported VClip project's fingerprint and returns the updated list.
 */
export function recordVClipExportFingerprint(
  config: VClipProjectConfig,
  nowIso?: string,
): VClipFingerprintRecord[] {
  const prev = loadVClipFingerprintHistory();
  const next = appendFingerprintHistory(prev, createFingerprintRecord(config, prev, nowIso));
  saveVClipFingerprintHistory(next);
  return next;
}

export function clearVClipFingerprintHistory(): void {
  try {
    window.localStorage.removeItem(VCLIP_FINGERPRINT_HISTORY_KEY);
  } catch {
    // Ignore storage errors cleanly.
  }
}
