import type { TugBracketMatch, TugClashStyle, TugContenderSpec, TugMatchFormat, TugPlan } from './types.ts';

interface VehiclePowerSpec {
  assetId: string;
  label: string;
  defaultColor: string;
  weightTons: number;
  torqueKn: number;
  grip: number;
}

export const TUG_VEHICLE_ROSTER: readonly VehiclePowerSpec[] = [
  { assetId: 'tank_abrams', label: 'Abrams M1A2', defaultColor: '#a3a375', weightTons: 62, torqueKn: 98, grip: 1.18 },
  { assetId: 'tank_leopard', label: 'Leopard 2A7', defaultColor: '#6b7c59', weightTons: 60, torqueKn: 96, grip: 1.16 },
  { assetId: 'tank_t90', label: 'Tank T-90', defaultColor: '#4f6d52', weightTons: 48, torqueKn: 90, grip: 1.14 },
  { assetId: 'tank_merkava', label: 'Merkava Mk4', defaultColor: '#8d8768', weightTons: 64, torqueKn: 95, grip: 1.15 },
  { assetId: 'monster_truck', label: 'Monster Truck', defaultColor: '#f97316', weightTons: 12, torqueKn: 86, grip: 1.24 },
  { assetId: 'dump_truck', label: 'Dump Truck', defaultColor: '#facc15', weightTons: 28, torqueKn: 82, grip: 1.06 },
  { assetId: 'cargo_truck', label: 'Cargo Truck', defaultColor: '#38bdf8', weightTons: 24, torqueKn: 78, grip: 1.02 },
  { assetId: 'heavy_tractor', label: 'Heavy Tractor', defaultColor: '#ef4444', weightTons: 18, torqueKn: 88, grip: 1.28 },
  { assetId: 'city_bus', label: 'City Bus', defaultColor: '#22c55e', weightTons: 16, torqueKn: 68, grip: 0.96 },
  { assetId: 'farm_tractor', label: 'Farm Tractor', defaultColor: '#16a34a', weightTons: 11, torqueKn: 74, grip: 1.22 },
  { assetId: 'pickup_raptor', label: 'Raptor 4x4', defaultColor: '#0ea5e9', weightTons: 5.2, torqueKn: 62, grip: 1.1 },
  { assetId: 'suv_g63', label: 'SUV G63', defaultColor: '#22c55e', weightTons: 4.8, torqueKn: 58, grip: 1.06 },
  { assetId: 'supercar_svj', label: 'Aventador SVJ', defaultColor: '#eab308', weightTons: 2.8, torqueKn: 64, grip: 1.02 },
  { assetId: 'tank_mini', label: 'Mini Tank', defaultColor: '#94a3b8', weightTons: 15, torqueKn: 72, grip: 1.15 },
];

const ACCENT_PALETTE = ['#facc15', '#38bdf8', '#f97316', '#22c55e', '#f43f5e', '#a78bfa', '#ec4899', '#14b8a6'];

export function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 0x12345678;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getTugVehicleSpec(assetId: string): VehiclePowerSpec {
  return (
    TUG_VEHICLE_ROSTER.find((v) => v.assetId === assetId) ??
    {
      assetId,
      label: assetId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      defaultColor: '#38bdf8',
      weightTons: 6.5,
      torqueKn: 60,
      grip: 1.04,
    }
  );
}

function makeContender(spec: VehiclePowerSpec, id: string, colorHex: string, isHero: boolean): TugContenderSpec {
  return {
    id,
    assetId: spec.assetId,
    label: spec.label,
    colorHex,
    weightTons: spec.weightTons,
    torqueKn: spec.torqueKn,
    grip: spec.grip,
    isHero,
  };
}

export function buildTugPlan(opts: {
  seed?: number;
  mapId?: string;
  lang?: 'id' | 'en';
  format?: TugMatchFormat;
  clashStyle?: TugClashStyle;
  heroAssetId?: string | 'random';
  rivalAssetId?: string | 'random';
}): TugPlan {
  const seed = (opts.seed ?? 2026) >>> 0;
  const rng = createSeededRng(seed);
  const lang = opts.lang ?? 'id';
  const format: TugMatchFormat = opts.format ?? 'tournament';
  const clashStyle: TugClashStyle = opts.clashStyle ?? 'tug';

  const heroSpec =
    opts.heroAssetId && opts.heroAssetId !== 'random'
      ? getTugVehicleSpec(opts.heroAssetId)
      : TUG_VEHICLE_ROSTER[Math.floor(rng() * TUG_VEHICLE_ROSTER.length)];

  const others = TUG_VEHICLE_ROSTER.filter((v) => v.assetId !== heroSpec.assetId);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }

  let contenders: TugContenderSpec[];
  let matches: TugBracketMatch[];

  if (format === 'duel') {
    const rivalSpec =
      opts.rivalAssetId && opts.rivalAssetId !== 'random' && opts.rivalAssetId !== heroSpec.assetId
        ? getTugVehicleSpec(opts.rivalAssetId)
        : others[0];
    contenders = [
      makeContender(heroSpec, 'c0', heroSpec.defaultColor, true),
      makeContender(rivalSpec, 'c1', rivalSpec.defaultColor === heroSpec.defaultColor ? '#f43f5e' : rivalSpec.defaultColor, false),
    ];
    matches = [
      { index: 0, stage: 'duel', stageLabelId: 'DUEL VS', stageLabelEn: '1V1 DUEL', leftIdx: 0, rightIdx: 1, winnerIdx: null },
    ];
  } else {
    const picked = [heroSpec, ...others.slice(0, 7)];
    contenders = picked.map((spec, idx) =>
      makeContender(spec, `c${idx}`, idx === 0 ? spec.defaultColor : ACCENT_PALETTE[idx % ACCENT_PALETTE.length], idx === 0),
    );
    matches = [
      { index: 0, stage: 'qf', stageLabelId: '8 BESAR 1', stageLabelEn: 'QF 1', leftIdx: 0, rightIdx: 1, winnerIdx: null },
      { index: 1, stage: 'qf', stageLabelId: '8 BESAR 2', stageLabelEn: 'QF 2', leftIdx: 2, rightIdx: 3, winnerIdx: null },
      { index: 2, stage: 'qf', stageLabelId: '8 BESAR 3', stageLabelEn: 'QF 3', leftIdx: 4, rightIdx: 5, winnerIdx: null },
      { index: 3, stage: 'qf', stageLabelId: '8 BESAR 4', stageLabelEn: 'QF 4', leftIdx: 6, rightIdx: 7, winnerIdx: null },
      { index: 4, stage: 'sf', stageLabelId: 'SEMI 1', stageLabelEn: 'SF 1', leftIdx: -1, rightIdx: -1, winnerIdx: null },
      { index: 5, stage: 'sf', stageLabelId: 'SEMI 2', stageLabelEn: 'SF 2', leftIdx: -1, rightIdx: -1, winnerIdx: null },
      { index: 6, stage: 'final', stageLabelId: 'FINAL', stageLabelEn: 'FINAL', leftIdx: -1, rightIdx: -1, winnerIdx: null },
    ];
  }

  return {
    seed,
    mapId: opts.mapId ?? 'mega_ramp',
    lang,
    format,
    clashStyle,
    bridgeLength: clashStyle === 'push' ? 29 : 74,
    bridgeWidth: 16,
    winThresholdM: 8.5,
    contenders,
    matches,
  };
}
