import { buildEndCtaText, buildGuessPrompt } from '../showEngagement.ts';
import type { RescueTeamPlan, RescueUnitSpec } from './types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface VictimOption {
  assetId: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
}

const VICTIM_OPTIONS: readonly VictimOption[] = [
  { assetId: 'pickup_raptor', labelId: 'Pickup Raptor', labelEn: 'Raptor Pickup', colorHex: '#38bdf8' },
  { assetId: 'suv_g63', labelId: 'SUV G63', labelEn: 'SUV G63', colorHex: '#a855f7' },
  { assetId: 'sport_car', labelId: 'Sport Car', labelEn: 'Sport Car', colorHex: '#f59e0b' },
  { assetId: 'school_bus', labelId: 'Bus Sekolah', labelEn: 'School Bus', colorHex: '#facc15' },
  { assetId: 'city_bus', labelId: 'Bus Kota', labelEn: 'City Bus', colorHex: '#06b6d4' },
];

const RESCUE_TEMPLATES: readonly Omit<RescueUnitSpec, 'index' | 'laneX' | 'cruiseSpeedMps' | 'isFastest'>[] = [
  { role: 'fire', assetId: 'fire_truck', labelId: 'Pemadam', labelEn: 'Fire Truck', colorHex: '#ef4444' },
  { role: 'ambulance', assetId: 'ambulance', labelId: 'Ambulans', labelEn: 'Ambulance', colorHex: '#10b981' },
  { role: 'police', assetId: 'police_car', labelId: 'Polisi', labelEn: 'Police Car', colorHex: '#3b82f6' },
];

export interface BuildRescueTeamPlanInput {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
}

export function buildRescueTeamPlan(input: BuildRescueTeamPlanInput): RescueTeamPlan {
  const rng = mulberry32(input.seed || 2028);
  const lang = input.lang;
  const victim = VICTIM_OPTIONS[Math.floor(rng() * VICTIM_OPTIONS.length)];

  // Deterministic winner (fastest rescue unit) so kids can guess LIKE / SUBSCRIBE / KOMEN
  const fastestIndex = Math.floor(rng() * RESCUE_TEMPLATES.length);
  const lanes = [-3.9, 0, 3.9];

  const units: RescueUnitSpec[] = RESCUE_TEMPLATES.map((tpl, idx) => {
    const isFastest = idx === fastestIndex;
    const baseSpeed = isFastest ? 14.8 : 11.4 + rng() * 1.4;
    return {
      ...tpl,
      index: idx,
      laneX: lanes[idx],
      cruiseSpeedMps: Number(baseSpeed.toFixed(2)),
      isFastest,
    };
  });

  const basePrompt = buildGuessPrompt(
    units.map((u) => ({
      label: lang === 'id' ? u.labelId : u.labelEn,
      colorHex: u.colorHex,
      assetId: u.assetId,
    })),
    lang,
    'win',
  );
  const guessPrompt = {
    ...basePrompt,
    title: lang === 'id' ? 'SIAPA PENYELAMAT TERCEPAT?' : 'WHO ARRIVES FIRST?',
  };

  return {
    seed: input.seed,
    mapId: input.mapId,
    lang,
    corridorHalfWidth: 6.4,
    startZ: -38,
    accidentZ: 0,
    washZ: 30,
    finishZ: 46,
    victimAssetId: victim.assetId,
    victimLabelId: victim.labelId,
    victimLabelEn: victim.labelEn,
    victimColorHex: victim.colorHex,
    units,
    fastestIndex,
    guessPrompt,
    endCta: buildEndCtaText(lang),
  };
}
