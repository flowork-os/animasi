import { pickSplashColor } from './batch1Payloads.ts';
import type { TourKind, TourMomentKind, TourMomentSpec } from './defs.ts';
import type { TourVarietyBag } from './variety.ts';

export type Batch2bSceneKind = Extract<
  TourMomentKind,
  'crane_drop' | 'pit_stop_refuel' | 'tunnel_surprise'
>;

export const BATCH2B_SCENE_IDS: ReadonlySet<string> = new Set([
  'crane_drop',
  'pit_stop_refuel',
  'tunnel_surprise',
]);

const CRANE_BLOCKS_AZ = ['A', 'B', 'C', 'D', 'E', 'K', 'M', 'S', 'T', 'Z'] as const;
const CRANE_BLOCKS_SHAPES = ['★', '●', '■', '▲', '◆'] as const;

export function buildBatch2bSceneSpec(
  idSuffix: string,
  kind: Batch2bSceneKind,
  tourKind: TourKind,
  base: {
    segmentIndex: number;
    x: number;
    z: number;
    rotY: number;
    distAlongTour: number;
    segmentLength: number;
    adExclusionRadiusM?: number;
  },
  rng: () => number,
  variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));
  const pickedColor = pickSplashColor(rng, variety, kind === 'tunnel_surprise').color;

  if (kind === 'crane_drop') {
    const labels = tourKind === 'shapes' ? CRANE_BLOCKS_SHAPES : CRANE_BLOCKS_AZ;
    const dropLabel = labels[Math.floor(rng() * labels.length)];
    return {
      ...base,
      id: `tm_crane_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
      accentColor: '#f59e0b',
      titleId: 'DEREK BALOK!',
      titleEn: 'CRANE DROP!',
      promptId: `Awas! Derek menurunkan balok ${dropLabel}!`,
      promptEn: `Look up! Crane dropping block ${dropLabel}!`,
      doneId: `Balok ${dropLabel} mendarat! Lanjut yuk!`,
      doneEn: `Block ${dropLabel} landed! Let us roll!`,
      colorHex: pickedColor.hex,
      colorNameId: pickedColor.nameId,
      colorNameEn: pickedColor.nameEn,
      dropLabel,
    };
  }

  if (kind === 'pit_stop_refuel') {
    return {
      ...base,
      id: `tm_pit_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(9.5, Math.min(14, base.segmentLength * 0.28)),
      accentColor: '#22c55e',
      titleId: 'PIT STOP ENERGI',
      titleEn: 'PIT STOP REFUEL',
      promptId: 'Isi energi dulu: ban, baterai, siap!',
      promptEn: 'Quick pit stop: tires, energy, ready!',
      doneId: 'Energi penuh! Meluncur cepat!',
      doneEn: 'Full energy! Turbo boost!',
      coinCount: 3,
    };
  }

  return {
    ...base,
    id: `tm_tunnel_${idSuffix}`,
    kind,
    triggerRadiusM: Math.max(5.5, Math.min(8.5, base.segmentLength * 0.22)),
    approachRadiusM: Math.max(9.5, Math.min(14.5, base.segmentLength * 0.3)),
    accentColor: pickedColor.hex,
    titleId: 'TEROWONGAN KEJUTAN',
    titleEn: 'SURPRISE TUNNEL',
    promptId: 'Masuk terowongan... warna apa yang keluar?',
    promptEn: 'Into the tunnel... what color comes out?',
    doneId: `Kejutan! Jadi warna ${pickedColor.nameId}!`,
    doneEn: `Surprise! Now it is ${pickedColor.nameEn}!`,
    colorHex: pickedColor.hex,
    colorNameId: pickedColor.nameId,
    colorNameEn: pickedColor.nameEn,
  };
}
