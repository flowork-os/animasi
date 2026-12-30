import type {
  BattleGameHudLayout,
  BattleKillFeedEntry,
  BattleStreakState,
  CompassHeading,
} from './types.ts';

const COMPASS_LABELS: readonly CompassHeading['cardinal'][] = [
  'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW',
];

export function projectMinimapBlip(
  worldX: number,
  worldZ: number,
  heroX: number,
  heroZ: number,
  radarRangeM = 72,
): { nx: number; ny: number; clamped: boolean } {
  const range = Math.max(12, radarRangeM);
  const dx = (worldX - heroX) / range;
  const dy = (worldZ - heroZ) / range;
  const dist = Math.hypot(dx, dy);
  const maxR = 0.94;
  if (dist > maxR) {
    const scale = maxR / dist;
    return { nx: dx * scale, ny: dy * scale, clamped: true };
  }
  return { nx: dx, ny: dy, clamped: false };
}

export function computeCompassHeading(yawRad: number): CompassHeading {
  const rawDeg = ((-yawRad * 180) / Math.PI) % 360;
  const deg = Math.round((rawDeg + 360) % 360) % 360;
  const idx = Math.round(deg / 45) % 8;
  return { deg, cardinal: COMPASS_LABELS[idx] ?? 'N' };
}

export function getStreakLabel(count: number): string | null {
  if (count >= 6) return 'GODLIKE';
  if (count === 5) return 'RAMPAGE';
  if (count === 4) return 'QUADRA KO';
  if (count === 3) return 'TRIPLE KO';
  if (count === 2) return 'DOUBLE KO';
  return null;
}

export function updateBattleStreak(
  prev: BattleStreakState,
  nowSec: number,
  windowSec = 6.0,
): BattleStreakState {
  const withinWindow = prev.count > 0 && nowSec - prev.lastKoAt <= windowSec;
  const nextCount = withinWindow ? prev.count + 1 : 1;
  return { count: nextCount, label: getStreakLabel(nextCount), lastKoAt: nowSec };
}

export function pushKillFeedEntry(
  feed: readonly BattleKillFeedEntry[],
  next: BattleKillFeedEntry,
  nowSec: number,
  maxItems = 3,
  ttlSec = 6.5,
): BattleKillFeedEntry[] {
  const alive = feed.filter((item) => nowSec - item.createdAt <= ttlSec);
  return [next, ...alive].slice(0, Math.max(1, maxItems));
}

export function pruneKillFeed(
  feed: readonly BattleKillFeedEntry[],
  nowSec: number,
  ttlSec = 6.5,
): BattleKillFeedEntry[] {
  return feed.filter((item) => nowSec - item.createdAt <= ttlSec);
}

export function formatCallsign(raw: string, maxLen = 11): string {
  const cleaned = raw
    .replace(/Monster\s*/gi, 'MONSTER ')
    .replace(/Rival\s*/gi, 'RIVAL ')
    .replace(/Gank Motor\s*/gi, 'BIKER ')
    .replace(/Mobil\s*/gi, 'CAR ')
    .replace(/Truk\s*/gi, 'TRUCK ')
    .replace(/[^a-zA-Z0-9 #_-]/g, '')
    .trim()
    .toUpperCase();
  if (!cleaned) return 'HOSTILE';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

export function computeBattleGameHudLayout(w: number, h: number): BattleGameHudLayout {
  const isPortrait = h > w;
  const scale = isPortrait
    ? Math.max(0.42, Math.min(2.0, w / 1080))
    : Math.max(0.42, Math.min(2.0, h / 1080));
  const padX = Math.round(w * (isPortrait ? 0.048 : 0.032));

  const topBarW = Math.min(w - padX * 2, Math.round((isPortrait ? 960 : 760) * scale));
  const topBarH = Math.round((isPortrait ? 102 : 84) * scale);
  const topBarX = Math.round((w - topBarW) / 2);
  const topBarY = Math.round(h * (isPortrait ? 0.036 : 0.026));
  const compassY = topBarY + topBarH + Math.round(8 * scale);

  const subRowY = compassY + Math.round(34 * scale);
  const padBottom = Math.round(h * (isPortrait ? 0.022 : 0.055));
  const radarSize = Math.round((isPortrait ? 204 : 182) * scale);
  const radarX = padX;
  const radarY = isPortrait ? h - padBottom - radarSize : subRowY;

  const weaponW = Math.round((isPortrait ? 390 : 340) * scale);
  const weaponH = Math.round((isPortrait ? 124 : 108) * scale);
  const weaponX = w - padX - weaponW;
  const weaponY = isPortrait ? h - padBottom - weaponH : Math.round(h * 0.945) - weaponH;

  const eventBadgeY = weaponY - Math.round(46 * scale);
  const killFeedW = Math.min(
    Math.round((isPortrait ? 430 : 390) * scale),
    Math.max(120, w - padX * 2 - radarSize - Math.round(24 * scale)),
  );
  const killFeedX = w - padX - killFeedW;
  const killFeedY = isPortrait ? Math.max(subRowY, eventBadgeY - Math.round(138 * scale)) : subRowY;
  const streakCenterY = Math.round(h * (isPortrait ? 0.255 : 0.24));

  return {
    scale, padX, topBarW, topBarH, topBarX, topBarY, compassY,
    radarSize, radarX, radarY, killFeedX, killFeedY, killFeedW,
    weaponW, weaponH, weaponX, weaponY, streakCenterY, eventBadgeY,
  };
}
