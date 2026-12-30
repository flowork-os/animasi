import { BATTLE_LANDSCAPE_DURATION_PRESETS, BATTLE_SHORT_DURATION_PRESETS } from './constants.ts';
import type { BattleHudState, BattleRecordAspect } from './types.ts';

/** Sanitize customizable gamer username shown in the top battle HUD & recorded Shorts */
export function sanitizeHeroUsername(raw: string | undefined | null): string {
  const cleaned = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.slice(0, 16);
}

/** Compute total kills across all enemy types for the top battle HUD */
export function computeBattleTotalKills(
  hud: Pick<BattleHudState, 'heroKos' | 'monsterKos' | 'gankKos' | 'carKos'>,
): number {
  return (
    Math.max(0, hud.heroKos || 0) +
    Math.max(0, hud.monsterKos || 0) +
    Math.max(0, hud.gankKos || 0) +
    Math.max(0, hud.carKos || 0)
  );
}

/** Returns quick duration preset buttons suited for vertical Shorts (9:16) or long Landscape YT videos (16:9). */
export function getBattleDurationPresets(aspect: BattleRecordAspect = '9:16'): readonly number[] {
  return aspect === '16:9' ? BATTLE_LANDSCAPE_DURATION_PRESETS : BATTLE_SHORT_DURATION_PRESETS;
}

/** Formats duration preset/button label compactly (e.g. 59s, 1m, 5m, 10m, or 90s). */
export function formatBattleDurationChip(sec: number): string {
  const s = Math.max(1, Math.round(Number.isFinite(sec) ? sec : 59));
  if (s >= 60 && s % 60 === 0) {
    return `${s / 60}m`;
  }
  return `${s}s`;
}

/**
 * Clamp custom recording duration:
 * - 9:16 Short: 5s..180s (default 59s YT Shorts safe limit)
 * - 16:9 Landscape: 5s..1800s (up to 30 min long YouTube video, default 300s / 5m)
 */
export function clampRecordDurationSec(
  raw: number | undefined | null,
  aspect: BattleRecordAspect = '9:16',
): number {
  const n = Number(raw);
  const fallback = aspect === '16:9' ? 300 : 59;
  const maxSec = aspect === '16:9' ? 1800 : 180;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(5, Math.min(maxSec, Math.round(n)));
}

/** Format remaining seconds as MM:SS for the discreet recording timer outside the video crop */
export function formatCountdownSec(sec: number): string {
  const s = Math.max(0, Math.ceil(Number.isFinite(sec) ? sec : 0));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
