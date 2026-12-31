import { pickSplashColor } from './batch1Payloads.ts';
import type { TourMomentKind, TourMomentSpec } from './defs.ts';
import type { TourVarietyBag } from './variety.ts';

export type Batch3dSceneKind = Extract<
  TourMomentKind,
  'magnet_collect' | 'falling_boulder_dodge' | 'rocket_countdown' | 'delivery_dropoff' | 'billboard_flythrough'
>;

export const BATCH3D_SCENE_IDS: ReadonlySet<string> = new Set([
  'magnet_collect',
  'falling_boulder_dodge',
  'rocket_countdown',
  'delivery_dropoff',
  'billboard_flythrough',
]);

export const MAGNET_INTERVAL_SEC = 0.56;
export const MAGNET_DONE_SEC = 1.4;
export const BOULDER_ROLL_SEC = 2.2;
export const BOULDER_DONE_SEC = 1.2;
export const ROCKET_COUNT_SEC = 3.8;
export const ROCKET_LAUNCH_SEC = 2.0;
export const DELIVERY_STOP_SEC = 2.2;
export const DELIVERY_DONE_SEC = 1.4;
export const BILLBOARD_FLY_SEC = 2.4;

export function buildBatch3dSceneSpec(
  idSuffix: string,
  kind: Batch3dSceneKind,
  base: {
    segmentIndex: number; x: number; z: number; rotY: number;
    distAlongTour: number; segmentLength: number; adExclusionRadiusM?: number;
  },
  rng: () => number,
  variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'magnet_collect') {
    const coins = 5;
    return {
      ...base, id: `tm_mag_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
      accentColor: '#eab308',
      titleId: 'MAGNET BINTANG!', titleEn: 'MAGNET COLLECT!',
      promptId: `Sedot ${coins} koin & bintang warna ke atap mobil!`,
      promptEn: `Magnet on! Pull ${coins} golden stars onto the roof!`,
      doneId: `Keren! Semua ${coins} bintang terkumpul!`,
      doneEn: `Awesome! All ${coins} stars collected!`,
      plankCount: coins,
    };
  }

  if (kind === 'falling_boulder_dodge') {
    return {
      ...base, id: `tm_boulder_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10.5, Math.min(15.5, base.segmentLength * 0.32)),
      accentColor: '#78716c',
      titleId: 'AWAS BOLA BATU!', titleEn: 'BOULDER DODGE!',
      promptId: 'Waaa! Bola batu raksasa lewat! Menghindar!',
      promptEn: 'Whoa! Giant boulder rolling! Dodge sideways!',
      doneId: 'Fiuh! Berhasil menghindar dengan mulus!',
      doneEn: 'Phew! Smoothly dodged the boulder!',
    };
  }

  if (kind === 'rocket_countdown') {
    return {
      ...base, id: `tm_rocket_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(11, Math.min(16, base.segmentLength * 0.34)),
      accentColor: '#ef4444',
      titleId: 'PELUNCURAN ROKET!', titleEn: 'ROCKET LAUNCH!',
      promptId: 'Hitung mundur peluncuran roket: 5 sampai 1!',
      promptEn: 'Rocket launch countdown: 5 down to 1!',
      doneId: 'MELUNCUR! WUUUUSH KE ANGKASA!',
      doneEn: 'LIFTOFF! BLASTING INTO SPACE!',
      targetEmoji: '🚀',
    };
  }

  if (kind === 'delivery_dropoff') {
    const splash = pickSplashColor(rng, variety, false).color;
    return {
      ...base, id: `tm_deliv_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(14.5, base.segmentLength * 0.3)),
      accentColor: '#14b8a6',
      titleId: 'ANTAR PAKET!', titleEn: 'DELIVERY DROP!',
      promptId: `Antar kado warna ${splash.nameId} ke rumah tujuan!`,
      promptEn: `Deliver the ${splash.nameEn} gift to the house!`,
      doneId: `Terima kasih! Paket ${splash.nameId} sampai!`,
      doneEn: `Thank you! ${splash.nameEn} gift delivered!`,
      colorHex: splash.hex, colorNameId: splash.nameId, colorNameEn: splash.nameEn,
      targetEmoji: '📦',
    };
  }

  return {
    ...base, id: `tm_bill_${idSuffix}`, kind,
    triggerRadiusM: safeHalf + 1, approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
    accentColor: '#6366f1',
    titleId: 'GERBANG KILAU!', titleEn: 'SHINE GATE!',
    promptId: 'Melesat di bawah gerbang reklame berkilau!',
    promptEn: 'Zoom through the sparkling billboard arch!',
    doneId: 'WHOOSH! Lintasan super keren!',
    doneEn: 'WHOOSH! Sparkling flythrough!',
  };
}
