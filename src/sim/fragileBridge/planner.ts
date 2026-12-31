import { buildEndCtaText, buildGuessPrompt } from '../showEngagement.ts';
import type {
  BridgeSurfaceKind,
  FragileBridgeContender,
  FragileBridgePlan,
  FragileBridgePlank,
} from './types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface VehicleSpec {
  assetId: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  weightKg: number;
  speedMps: number;
}

const BRIDGE_VEHICLES: readonly VehicleSpec[] = [
  { assetId: 'tank_mini', labelId: 'Tank Mini', labelEn: 'Mini Tank', colorHex: '#22c55e', weightKg: 1450, speedMps: 10.5 },
  { assetId: 'sport_car', labelId: 'Sport Car', labelEn: 'Sport Car', colorHex: '#ef4444', weightKg: 1280, speedMps: 14.2 },
  { assetId: 'supercar_svj', labelId: 'Supercar', labelEn: 'Supercar', colorHex: '#facc15', weightKg: 1520, speedMps: 15.0 },
  { assetId: 'pickup_raptor', labelId: 'Pickup', labelEn: 'Pickup', colorHex: '#38bdf8', weightKg: 2450, speedMps: 11.4 },
  { assetId: 'suv_g63', labelId: 'SUV G63', labelEn: 'SUV G63', colorHex: '#a855f7', weightKg: 2680, speedMps: 11.0 },
  { assetId: 'monster_truck', labelId: 'Monster', labelEn: 'Monster', colorHex: '#f97316', weightKg: 3850, speedMps: 9.8 },
  { assetId: 'cargo_truck', labelId: 'Truk Kargo', labelEn: 'Cargo Truck', colorHex: '#ec4899', weightKg: 4600, speedMps: 9.2 },
  { assetId: 'city_bus', labelId: 'Bus Kota', labelEn: 'City Bus', colorHex: '#06b6d4', weightKg: 5400, speedMps: 8.8 },
];

const SURFACE_COLORS: Readonly<Record<BridgeSurfaceKind, string>> = {
  water: '#0284c7',
  mud: '#78350f',
  lava: '#ea580c',
};

export interface BuildFragileBridgePlanInput {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  surfaceKind?: BridgeSurfaceKind | 'random';
}

export function buildFragileBridgePlan(input: BuildFragileBridgePlanInput): FragileBridgePlan {
  const rng = mulberry32(input.seed || 2026);
  const lang = input.lang;
  const surfaces: readonly BridgeSurfaceKind[] = ['water', 'mud', 'lava'];
  const requested = input.surfaceKind ?? 'random';
  const surfaceKind: BridgeSurfaceKind =
    requested === 'random' ? surfaces[Math.floor(rng() * surfaces.length)] : requested;

  const startZ = -34;
  const bridgeStartZ = -18;
  const plankCount = 8;
  const plankLen = 4.6;
  const bridgeEndZ = bridgeStartZ + plankCount * plankLen; // 18.8
  const washZ = bridgeEndZ + 11; // 29.8
  const finishZ = washZ + 11; // 40.8

  const planks: FragileBridgePlank[] = Array.from({ length: plankCount }, (_, i) => {
    const zStart = bridgeStartZ + i * plankLen;
    const zEnd = zStart + plankLen;
    return {
      index: i,
      zStart,
      zEnd,
      zCenter: (zStart + zEnd) * 0.5,
      initialHp: i === 0 || i === plankCount - 1 ? 3 : i % 2 === 0 ? 2 : 1,
    };
  });

  // Shuffle 3 distinct vehicles (always include 1 light, 1 medium, 1 heavy for fun suspense!)
  const pool = [...BRIDGE_VEHICLES];
  const lights = pool.filter((v) => v.weightKg <= 1600);
  const mids = pool.filter((v) => v.weightKg > 1600 && v.weightKg <= 3000);
  const heavies = pool.filter((v) => v.weightKg > 3000);

  const pickOne = (arr: readonly VehicleSpec[]) => arr[Math.floor(rng() * arr.length)];
  const trio = [pickOne(lights), pickOne(mids), pickOne(heavies)];
  // Shuffle order so viewers can't easily guess!
  for (let i = trio.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [trio[i], trio[j]] = [trio[j], trio[i]];
  }

  // Pick 1 guaranteed survivor (prefer lightest/fastest) and 2 dramatic splashers
  const lightIdx = trio.reduce((best, v, idx) => (v.weightKg < trio[best].weightKg ? idx : best), 0);
  const contenders: FragileBridgeContender[] = trio.map((v, idx) => {
    const survives = idx === lightIdx;
    const breakPlankIndex = survives ? -1 : 2 + ((idx + Math.floor(rng() * 3)) % 4); // planks 2..5
    return {
      index: idx,
      assetId: v.assetId,
      labelId: v.labelId,
      labelEn: v.labelEn,
      colorHex: v.colorHex,
      weightKg: v.weightKg,
      speedMps: v.speedMps,
      breakPlankIndex,
      survives,
    };
  });

  const basePrompt = buildGuessPrompt(
    contenders.map((c) => ({
      label: lang === 'id' ? c.labelId : c.labelEn,
      colorHex: c.colorHex,
      assetId: c.assetId,
    })),
    lang,
    'pass',
  );
  const guessPrompt = {
    ...basePrompt,
    title: lang === 'id' ? 'SIAPA YANG SAMPAI UJUNG?' : 'WHO CROSSES THE BRIDGE?',
  };

  return {
    seed: input.seed,
    mapId: input.mapId,
    lang,
    surfaceKind,
    surfaceColorHex: SURFACE_COLORS[surfaceKind],
    startZ,
    bridgeStartZ,
    bridgeEndZ,
    washZ,
    finishZ,
    bridgeHalfWidth: 4.8,
    pitDepthM: 5.4,
    planks,
    contenders,
    winnerIndex: lightIdx,
    guessPrompt,
    endCta: buildEndCtaText(lang),
  };
}
