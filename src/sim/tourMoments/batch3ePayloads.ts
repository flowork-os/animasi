import type { TourMomentKind, TourMomentSpec } from './defs.ts';
import type { TourVarietyBag } from './variety.ts';

export type Batch3eSceneKind = Extract<TourMomentKind, 'squeeze_gate' | 'domino_chain' | 'fragile_bridge'>;

export const BATCH3E_SCENE_IDS: ReadonlySet<string> = new Set([
  'squeeze_gate',
  'domino_chain',
  'fragile_bridge',
]);

export const SQUEEZE_COUNTDOWN_SEC = 2.6;
export const SQUEEZE_PASS_HOLD_SEC = 1.65;
export const DOMINO_COUNT = 6;
export const DOMINO_TOPPLE_INTERVAL_SEC = 0.42;
export const DOMINO_FINALE_HOLD_SEC = 1.5;
export const FRAGILE_PLANK_COUNT = 5;
export const FRAGILE_PLANK_INTERVAL_SEC = 0.46;
export const FRAGILE_DONE_HOLD_SEC = 1.5;

const SQUEEZE_PRESETS = [
  { gapLabel: '2.8×2.4m', labelId: 'Gerbang Sempit', labelEn: 'Tight Gate' },
  { gapLabel: '3.2×2.6m', labelId: 'Gerbang Pas', labelEn: 'Snug Gate' },
  { gapLabel: '3.6×2.8m', labelId: 'Gerbang Uji', labelEn: 'Test Gate' },
];

export function buildBatch3eSceneSpec(
  idSuffix: string,
  kind: Batch3eSceneKind,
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
  _variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'squeeze_gate') {
    const preset = SQUEEZE_PRESETS[Math.floor(rng() * SQUEEZE_PRESETS.length)];
    return {
      ...base,
      id: `tm_sqz_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(10.5, Math.min(16, base.segmentLength * 0.34)),
      adExclusionRadiusM: Math.max(base.adExclusionRadiusM ?? 12, 12),
      accentColor: '#06b6d4',
      titleId: 'BISA LEWAT?',
      titleEn: 'WILL IT FIT?',
      promptId: `${preset.labelId} ${preset.gapLabel}! Muat nggak ya?`,
      promptEn: `${preset.labelEn} ${preset.gapLabel}! Will it fit?`,
      doneId: 'LOLOS! Pas banget melewati gerbang!',
      doneEn: 'FIT! Clean squeeze through the gate!',
      dropLabel: preset.gapLabel,
      targetEmoji: '🚧',
    };
  }

  if (kind === 'fragile_bridge') {
    return {
      ...base,
      id: `tm_frag_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(11, Math.min(16.5, base.segmentLength * 0.34)),
      adExclusionRadiusM: Math.max(base.adExclusionRadiusM ?? 12, 12),
      accentColor: '#14b8a6',
      titleId: 'JEMBATAN RAPUH!',
      titleEn: 'FRAGILE BRIDGE!',
      promptId: `Cepat! Lewati ${FRAGILE_PLANK_COUNT} papan rapuh sebelum jatuh!`,
      promptEn: `Quick! Cross ${FRAGILE_PLANK_COUNT} fragile planks before they drop!`,
      doneId: 'SELAMAT! Lolos dari jembatan rapuh!',
      doneEn: 'SAFE! Cleared the fragile bridge!',
      plankCount: FRAGILE_PLANK_COUNT,
      targetEmoji: '🌉',
    };
  }

  return {
    ...base,
    id: `tm_domino_${idSuffix}`,
    kind,
    triggerRadiusM: safeHalf,
    approachRadiusM: Math.max(11, Math.min(16.5, base.segmentLength * 0.34)),
    adExclusionRadiusM: Math.max(base.adExclusionRadiusM ?? 12, 12),
    accentColor: '#f59e0b',
    titleId: 'RANTAI DOMINO!',
    titleEn: 'DOMINO CHAIN!',
    promptId: `Jatuhkan ${DOMINO_COUNT} domino sampai piramida emas!`,
    promptEn: `Topple ${DOMINO_COUNT} dominoes into the gold pyramid!`,
    doneId: 'BRAAAK! Semua domino tumbang sempurna!',
    doneEn: 'CRASH! Full domino cascade cleared!',
    plankCount: DOMINO_COUNT,
    targetEmoji: '🁢',
  };
}
