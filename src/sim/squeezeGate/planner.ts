import { buildEndCtaText, buildGuessPrompt } from '../showEngagement.ts';
import type {
  SqueezeContenderSpec,
  SqueezeGatePlan,
  SqueezeGateStyle,
  SqueezeVehicleChoice,
} from './types.ts';

export const SQUEEZE_STYLE_OPTIONS: ReadonlyArray<{
  id: SqueezeGateStyle;
  labelId: string;
  labelEn: string;
}> = [
  { id: 'mixed', labelId: 'Campur (Lebar + Tinggi)', labelEn: 'Mixed (Width + Height)' },
  { id: 'width_squeeze', labelId: 'Celah Lebar Sempit', labelEn: 'Narrow Width Gap' },
  { id: 'height_bar', labelId: 'Palang Tinggi Rendah', labelEn: 'Low Height Bar' },
];

export const SQUEEZE_VEHICLES: readonly SqueezeVehicleChoice[] = [
  { assetId: 'tank_mini', label: 'Tank Mini', colorHex: '#38bdf8', widthM: 1.9, heightM: 1.55, lengthM: 2.8, topSpeed: 22 },
  { assetId: 'sport_car', label: 'Sport Car', colorHex: '#f43f5e', widthM: 2.15, heightM: 1.35, lengthM: 4.4, topSpeed: 31 },
  { assetId: 'supercar_svj', label: 'Supercar SVJ', colorHex: '#facc15', widthM: 2.25, heightM: 1.28, lengthM: 4.7, topSpeed: 33 },
  { assetId: 'pickup_raptor', label: 'Pickup Raptor', colorHex: '#fb923c', widthM: 2.45, heightM: 2.05, lengthM: 5.4, topSpeed: 25 },
  { assetId: 'suv_g63', label: 'SUV G63', colorHex: '#a855f7', widthM: 2.4, heightM: 2.2, lengthM: 4.9, topSpeed: 24 },
  { assetId: 'monster_truck', label: 'Monster Truck', colorHex: '#22c55e', widthM: 3.35, heightM: 3.45, lengthM: 5.2, topSpeed: 23 },
  { assetId: 'cargo_truck', label: 'Truk Kargo', colorHex: '#60a5fa', widthM: 2.95, heightM: 3.65, lengthM: 7.4, topSpeed: 20 },
  { assetId: 'city_bus', label: 'Bus Kota', colorHex: '#eab308', widthM: 2.85, heightM: 3.55, lengthM: 9.2, topSpeed: 19 },
];

export interface BuildSqueezeGateOptions {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  style: SqueezeGateStyle | 'random';
  vehicleCount?: number;
}

function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function evaluateGateFit(
  vehicle: Pick<SqueezeVehicleChoice, 'widthM' | 'heightM'>,
  gapWidthM: number,
  gapHeightM: number,
): { pass: boolean; failReason: 'none' | 'too_wide' | 'too_tall'; clearanceM: number } {
  const widthMargin = gapWidthM - vehicle.widthM;
  const heightMargin = gapHeightM - vehicle.heightM;
  if (widthMargin < 0.08) {
    return { pass: false, failReason: 'too_wide', clearanceM: Number(widthMargin.toFixed(2)) };
  }
  if (heightMargin < 0.08) {
    return { pass: false, failReason: 'too_tall', clearanceM: Number(heightMargin.toFixed(2)) };
  }
  return {
    pass: true,
    failReason: 'none',
    clearanceM: Number(Math.min(widthMargin, heightMargin).toFixed(2)),
  };
}

function pickStyle(style: SqueezeGateStyle | 'random', rng: () => number): SqueezeGateStyle {
  if (style !== 'random') return style;
  const all: SqueezeGateStyle[] = ['mixed', 'width_squeeze', 'height_bar'];
  return all[Math.floor(rng() * all.length)] ?? 'mixed';
}

export function buildSqueezeGatePlan(opts: BuildSqueezeGateOptions): SqueezeGatePlan {
  const rng = makeRng(opts.seed);
  const style = pickStyle(opts.style, rng);
  const count = Math.max(4, Math.min(SQUEEZE_VEHICLES.length, Math.round(opts.vehicleCount ?? 6)));

  // Pick a balanced spread from small → medium → giant so tension builds naturally
  const sorted = [...SQUEEZE_VEHICLES].sort((a, b) => a.widthM * a.heightM - b.widthM * b.heightM);
  const chosen: SqueezeVehicleChoice[] = [];
  if (count >= sorted.length) {
    chosen.push(...sorted);
  } else {
    const step = (sorted.length - 1) / (count - 1);
    const used = new Set<number>();
    for (let i = 0; i < count; i++) {
      let idx = Math.round(i * step);
      while (used.has(idx) && idx < sorted.length - 1) idx += 1;
      used.add(idx);
      chosen.push(sorted[idx]);
    }
  }

  // Add slight deterministic variety to gate dimensions so every video feels unique
  const jitter = (rng() - 0.5) * 0.24;
  let gapWidthM = 2.65 + jitter;
  let gapHeightM = 2.45 + jitter;

  if (style === 'width_squeeze') {
    gapWidthM = 2.58 + jitter;
    gapHeightM = 5.2;
  } else if (style === 'height_bar') {
    gapWidthM = 5.4;
    gapHeightM = 2.28 + jitter;
  }

  gapWidthM = Number(Math.max(2.3, Math.min(5.8, gapWidthM)).toFixed(2));
  gapHeightM = Number(Math.max(1.9, Math.min(5.6, gapHeightM)).toFixed(2));

  const contenders: SqueezeContenderSpec[] = chosen.map((v, index) => {
    const fit = evaluateGateFit(v, gapWidthM, gapHeightM);
    return {
      index,
      assetId: v.assetId,
      label: v.label,
      colorHex: v.colorHex,
      widthM: v.widthM,
      heightM: v.heightM,
      lengthM: v.lengthM,
      topSpeed: v.topSpeed,
      expectedPass: fit.pass,
      failReason: fit.failReason,
      clearanceM: fit.clearanceM,
    };
  });

  // Feature 3 distinct vehicles (small, borderline, giant) for the LIKE / SUBSCRIBE / COMMENT hook
  const smallPick = contenders[0];
  const midPick = contenders[Math.floor(contenders.length * 0.5)];
  const bigPick = contenders[contenders.length - 1];
  const promptItems = [smallPick, midPick, bigPick].filter(Boolean).map((c) => ({
    label: c.label,
    colorHex: c.colorHex,
    assetId: c.assetId,
  }));

  const gateZ = 16;
  return {
    seed: opts.seed,
    mapId: opts.mapId,
    lang: opts.lang,
    style,
    corridorHalfWidth: 7.4,
    corridorLength: 92,
    startZ: -28,
    gateZ,
    finishZ: 44,
    gapWidthM,
    gapHeightM,
    gateSpec: {
      index: 0,
      z: gateZ,
      gapWidthM,
      gapHeightM,
      label:
        style === 'width_squeeze'
          ? `${gapWidthM.toFixed(1)}m`
          : style === 'height_bar'
            ? `${gapHeightM.toFixed(1)}m`
            : `${gapWidthM.toFixed(1)}×${gapHeightM.toFixed(1)}m`,
    },
    contenders,
    guessPrompt: buildGuessPrompt(promptItems, opts.lang, 'pass'),
    endCta: buildEndCtaText(opts.lang),
  };
}
