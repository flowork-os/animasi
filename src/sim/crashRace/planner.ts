import type { CrashHazardSpec, CrashRacePlan, CrashRacerPlan, CrashTrackStyle } from './types.ts';

export const CRASH_RAMP_LENGTH = 11.0;

const MEGA_RAMP_MAPS = new Set(['mega_ramp', 'gurun_ngarai', 'gunung_berapi', 'gunung', 'udara']);
const CIRCUIT_MAPS = new Set(['sirkuit', 'tanjakan_bola', 'pelabuhan_kontainer', 'padang', 'parade_warna']);

const RIVAL_POOL: ReadonlyArray<{ assetId: string; label: string; colorHex: string }> = [
  { assetId: 'supercar_svj', label: 'Aventador SVJ', colorHex: '#f59e0b' },
  { assetId: 'sport_car', label: 'Mobil Sport', colorHex: '#ef4444' },
  { assetId: 'suv_g63', label: 'G-Class 63', colorHex: '#10b981' },
  { assetId: 'pickup_raptor', label: 'F-150 Raptor', colorHex: '#3b82f6' },
  { assetId: 'monster_truck', label: 'Monster Truck', colorHex: '#a855f7' },
  { assetId: 'police_car', label: 'Mobil Polisi', colorHex: '#0ea5e9' },
  { assetId: 'dump_truck', label: 'Truk Dump', colorHex: '#f97316' },
  { assetId: 'tank_mini', label: 'Tank Mini', colorHex: '#22c55e' },
  { assetId: 'suv_offroad', label: 'Off-Road 4x4', colorHex: '#eab308' },
  { assetId: 'city_bus', label: 'Bus Kota', colorHex: '#ec4899' },
];

/** Real multi-part prop plugins from `src/props/registry.generated.ts` repurposed as track obstacles. */
const PLUGIN_OBSTACLE_POOL: ReadonlyArray<{
  propId: string;
  width: number;
  height: number;
  knockable: boolean;
  heavy?: boolean;
  variants?: readonly string[];
}> = [
  { propId: 'barrier', width: 3.4, height: 1.25, knockable: true, heavy: true },
  { propId: 'traffic_cone', width: 2.2, height: 1.1, knockable: true },
  { propId: 'crate', width: 2.4, height: 1.6, knockable: true },
  { propId: 'domino_block', width: 2.6, height: 3.6, knockable: true },
  { propId: 'rock_cluster', width: 3.2, height: 1.8, knockable: true, heavy: true },
  { propId: 'physics_ball', width: 2.5, height: 2.2, knockable: true },
  { propId: 'mud_puddle', width: 7.2, height: 0.25, knockable: false },
  { propId: 'swing_gate', width: 8.2, height: 4.8, knockable: false },
  { propId: 'shape_block', width: 2.4, height: 2.3, knockable: true, variants: ['star', 'heart', 'cube', 'diamond', 'pyramid'] },
  { propId: 'number_block', width: 2.4, height: 2.2, knockable: true, variants: ['1', '2', '3', '5', '7', '10'] },
  { propId: 'letter_block', width: 2.4, height: 2.2, knockable: true, variants: ['A', 'B', 'C', 'F', 'G', 'R', 'S'] },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resolveTrackStyleForMap(mapId: string): CrashTrackStyle {
  if (MEGA_RAMP_MAPS.has(mapId)) return 'mega_ramp';
  if (CIRCUIT_MAPS.has(mapId)) return 'circuit_chaos';
  return 'convoy_hazard';
}

export interface BuildCrashRacePlanOptions {
  seed?: number;
  mapId?: string;
  heroAssetId?: string;
  heroLabel?: string;
  racerCount?: number;
  lang?: 'id' | 'en';
  durationSec?: number;
}

export function buildCrashRacePlan(opts: BuildCrashRacePlanOptions = {}): CrashRacePlan {
  const seed = (opts.seed ?? 202607) >>> 0;
  const rng = mulberry32(seed);
  const mapId = opts.mapId && opts.mapId !== 'random' ? opts.mapId : 'mega_ramp';
  const lang = opts.lang ?? 'id';
  const trackStyle = resolveTrackStyleForMap(mapId);
  const count = Math.max(3, Math.min(8, opts.racerCount ?? 3));
  const durationSec = Math.max(25, Math.min(180, opts.durationSec ?? 60));
  const trackLength = Math.max(460, Math.min(760, Math.round(durationSec * 12.5)));
  const finishZ = trackLength;
  const laneHalfWidth = 10.2;
  const roadHalfWidth = 13.2;

  const chosenHeroId =
    opts.heroAssetId && opts.heroAssetId !== 'random' ? opts.heroAssetId : 'supercar_svj';
  const heroMatch = RIVAL_POOL.find((r) => r.assetId === chosenHeroId);
  const heroLabel = opts.heroLabel ?? heroMatch?.label ?? chosenHeroId.replace(/_/g, ' ').toUpperCase();

  const availableRivals = RIVAL_POOL.filter((r) => r.assetId !== chosenHeroId);
  for (let i = availableRivals.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [availableRivals[i], availableRivals[j]] = [availableRivals[j], availableRivals[i]];
  }

  const survivorSlot = rng() < 0.7 ? 0 : Math.floor(rng() * count);
  const crashKinds: CrashRacerPlan['crashKind'][] = ['flip_launch', 'barrel_roll', 'side_swipe'];

  const racers: CrashRacerPlan[] = [];
  const crashZSlots = Array.from({ length: count - 1 }, (_, k) =>
    Math.round(finishZ * (0.28 + (k / Math.max(1, count - 1)) * 0.52) + (rng() - 0.5) * 18),
  );
  let crashCursor = 0;

  for (let i = 0; i < count; i++) {
    const isHero = i === 0;
    const picked = isHero
      ? { assetId: chosenHeroId, label: heroLabel, colorHex: heroMatch?.colorHex ?? '#38bdf8' }
      : availableRivals[(i - 1) % availableRivals.length];
    const spread = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
    const laneOffset = spread * (count === 3 ? 6.2 : laneHalfWidth - 2.4);
    const isSurvivor = i === survivorSlot;
    const crashTriggerZ = isSurvivor ? null : crashZSlots[crashCursor++];
    const crashKind = isSurvivor ? 'none' : crashKinds[Math.floor(rng() * crashKinds.length)];
    racers.push({
      slotIndex: i,
      assetId: picked.assetId,
      label: picked.label,
      laneOffset,
      colorHex: picked.colorHex,
      isHero,
      baseSpeed: (isSurvivor ? 49.5 : 44.5 + rng() * 4.5) + (isHero ? 1.2 : 0),
      crashTriggerZ,
      crashKind,
    });
  }

  // Mix asphalt stunt ramps with real plugin prop obstacles & barrel packs along the full road
  const hazards: CrashHazardSpec[] = [];
  const spacing = trackStyle === 'mega_ramp' ? 32 : 28;
  let hIdx = 0;
  for (let z = 36; z < finishZ - 32; z += spacing) {
    if (hIdx % 2 === 0 && (trackStyle === 'mega_ramp' || hIdx % 4 === 0)) {
      hazards.push({
        id: `hz_ramp_${hIdx}`,
        z: z + CRASH_RAMP_LENGTH * 0.5,
        laneX: ((hIdx / 2) % 3 - 1) * 4.8,
        kind: 'ramp',
        width: 8.6,
        height: trackStyle === 'mega_ramp' ? 3.5 : 2.4,
      });
    } else if (hIdx % 5 === 3) {
      hazards.push({
        id: `hz_barrel_${hIdx}`,
        z,
        laneX: (rng() - 0.5) * laneHalfWidth * 1.4,
        kind: 'barrel_pack',
        width: 3.8,
        height: 1.7,
        knockable: true,
        heavy: true,
      });
    } else {
      const pick = PLUGIN_OBSTACLE_POOL[Math.floor(rng() * PLUGIN_OBSTACLE_POOL.length)];
      const variantId = pick.variants ? pick.variants[Math.floor(rng() * pick.variants.length)] : undefined;
      const laneX = pick.propId === 'swing_gate' ? 0 : (rng() - 0.5) * laneHalfWidth * 1.45;
      hazards.push({
        id: `hz_prop_${hIdx}_${pick.propId}`,
        z,
        laneX,
        kind: 'plugin_prop',
        propId: pick.propId,
        variantId,
        width: pick.width,
        height: pick.height,
        knockable: pick.knockable,
        heavy: pick.heavy,
      });
    }
    if (hIdx % 3 === 1 && z + 15 < finishZ - 30) {
      const sidePick = PLUGIN_OBSTACLE_POOL[Math.floor(rng() * PLUGIN_OBSTACLE_POOL.length)];
      if (sidePick.propId !== 'swing_gate' && sidePick.propId !== 'mud_puddle') {
        const sx = (rng() < 0.5 ? -1 : 1) * (4.2 + rng() * (laneHalfWidth - 5.2));
        hazards.push({
          id: `hz_side_${hIdx}_${sidePick.propId}`,
          z: z + 15,
          laneX: sx,
          kind: 'plugin_prop',
          propId: sidePick.propId,
          variantId: sidePick.variants ? sidePick.variants[Math.floor(rng() * sidePick.variants.length)] : undefined,
          width: sidePick.width,
          height: sidePick.height,
          knockable: sidePick.knockable,
          heavy: sidePick.heavy,
        });
      }
    }
    hIdx += 1;
  }

  return {
    seed,
    mapId,
    lang,
    trackStyle,
    trackLength,
    laneHalfWidth,
    roadHalfWidth,
    rampLength: CRASH_RAMP_LENGTH,
    racers,
    hazards,
    finishZ,
    durationSec,
  };
}

/** Exact continuous vertical ramp profile shared 1:1 by pure physics & 3D ExtrudeGeometry wedges. */
export function sampleCrashTrackElevation(plan: CrashRacePlan, x: number, z: number): number {
  let y = 0;
  for (const hz of plan.hazards) {
    if (hz.kind !== 'ramp') continue;
    const dx = Math.abs(x - hz.laneX);
    if (dx > hz.width * 0.52) continue;
    const zStart = hz.z - plan.rampLength;
    const dz = z - zStart;
    if (dz >= 0 && dz <= plan.rampLength) {
      const t = dz / plan.rampLength;
      y = Math.max(y, t * t * hz.height);
    }
  }
  return y;
}

/** Exact slope pitch angle (rad, positive = nose UP) for smooth ramp driving. */
export function sampleCrashTrackSlopeRad(plan: CrashRacePlan, x: number, z: number): number {
  let slope = 0;
  let bestY = -1;
  for (const hz of plan.hazards) {
    if (hz.kind !== 'ramp') continue;
    const dx = Math.abs(x - hz.laneX);
    if (dx > hz.width * 0.52) continue;
    const dz = z - (hz.z - plan.rampLength);
    if (dz >= 0 && dz <= plan.rampLength) {
      const t = dz / plan.rampLength;
      const y = t * t * hz.height;
      if (y >= bestY) {
        bestY = y;
        slope = Math.atan2((2 * t * hz.height) / plan.rampLength, 1);
      }
    }
  }
  return slope;
}
