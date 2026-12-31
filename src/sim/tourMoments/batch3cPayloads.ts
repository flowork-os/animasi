import { pickSplashColor } from './batch1Payloads.ts';
import type { TourMomentKind, TourMomentSpec } from './defs.ts';
import type { TourVarietyBag } from './variety.ts';

export type Batch3cSceneKind = Extract<
  TourMomentKind,
  'drawbridge_boat' | 'speed_bump_bounce' | 'ice_slide_drift'
>;

export const BATCH3C_SCENE_IDS: ReadonlySet<string> = new Set([
  'drawbridge_boat',
  'speed_bump_bounce',
  'ice_slide_drift',
]);

export const DRAWBRIDGE_OPEN_SEC = 3.0;
export const DRAWBRIDGE_READY_SEC = 1.6;
export const BUMP_INTERVAL_SEC = 0.62;
export const BUMP_DONE_SEC = 1.4;
export const ICE_DRIFT_SEC = 2.1;
export const ICE_DONE_SEC = 1.5;

const BOAT_STYLES = [
  { id: 'sailboat', labelId: 'Kapal Layar', labelEn: 'Sailboat', emoji: '⛵', color: '#0ea5e9' },
  { id: 'ferry', labelId: 'Kapal Feri', labelEn: 'Ferry Boat', emoji: '⛴️', color: '#0284c7' },
  { id: 'speedboat', labelId: 'Kapal Cepat', labelEn: 'Speedboat', emoji: '🚤', color: '#f97316' },
] as const;

export function buildBatch3cSceneSpec(
  idSuffix: string,
  kind: Batch3cSceneKind,
  base: {
    segmentIndex: number; x: number; z: number; rotY: number;
    distAlongTour: number; segmentLength: number; adExclusionRadiusM?: number;
  },
  rng: () => number,
  variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'drawbridge_boat') {
    const boat = BOAT_STYLES[Math.floor(rng() * BOAT_STYLES.length)];
    return {
      ...base, id: `tm_draw_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10.5, Math.min(15.5, base.segmentLength * 0.32)),
      accentColor: boat.color,
      titleId: 'JEMBATAN ANGKAT!', titleEn: 'DRAWBRIDGE UP!',
      promptId: `Berhenti! ${boat.labelId} mau lewat! Tut-tut!`,
      promptEn: `Stop! The ${boat.labelEn} is passing! Toot-toot!`,
      doneId: 'Kapal lewat! Jembatan turun, ayo jalan!',
      doneEn: 'Boat passed! Bridge down, let us go!',
      targetAssetId: boat.id, targetLabelId: boat.labelId, targetLabelEn: boat.labelEn,
      targetEmoji: boat.emoji, colorHex: boat.color,
    };
  }

  if (kind === 'speed_bump_bounce') {
    const bumps = rng() < 0.45 ? 4 : rng() < 0.7 ? 5 : 3;
    return {
      ...base, id: `tm_bump_${idSuffix}`, kind,
      triggerRadiusM: Math.max(5.5, Math.min(8.5, base.segmentLength * 0.22)),
      approachRadiusM: Math.max(9.5, Math.min(14.5, base.segmentLength * 0.3)),
      accentColor: '#f97316',
      titleId: 'POLISI TIDUR PELANGI', titleEn: 'RAINBOW BUMPS',
      promptId: `Boing! Ayo lompat & hitung ${bumps} polisi tidur!`,
      promptEn: `Boing! Bounce and count ${bumps} rainbow bumps!`,
      doneId: `Hore! ${bumps} lompatan boing selesai!`,
      doneEn: `Yay! All ${bumps} boing hops done!`,
      plankCount: bumps,
    };
  }

  const splash = pickSplashColor(rng, variety, false).color;
  return {
    ...base, id: `tm_ice_${idSuffix}`, kind,
    triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
    accentColor: '#38bdf8',
    titleId: 'ZONA ES & BOWLING!', titleEn: 'ICE DRIFT STRIKE!',
    promptId: 'Wuuush! Hati-hati es licin, senggol pin bowling!',
    promptEn: 'Whoosh! Slippery ice! Drift into the pins!',
    doneId: 'STRIKE! Semua pin bowling jatuh!',
    doneEn: 'STRIKE! All bowling pins down!',
    colorHex: splash.hex, colorNameId: splash.nameId, colorNameEn: splash.nameEn,
  };
}
