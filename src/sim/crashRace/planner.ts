import { buildCrashEduCheckpoints } from './eduBank.ts';
import type { CrashEduCategory, CrashEduQuestion, CrashRaceVariant } from './eduTypes.ts';
import type { CrashHazardSpec, CrashRacePlan, CrashRacerPlan, CrashTrackStyle } from './types.ts';

export const CRASH_RAMP_LENGTH = 13.0;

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

/** Rich pool of real multi-part prop plugins from `src/props/registry.generated.ts`. */
const PLUGIN_OBSTACLE_POOL: ReadonlyArray<{
  propId: string;
  width: number;
  height: number;
  knockable: boolean;
  heavy?: boolean;
  variants?: readonly string[];
}> = [
  { propId: 'barrier', width: 3.4, height: 1.25, knockable: true, heavy: true },
  { propId: 'traffic_cone', width: 2.4, height: 1.1, knockable: true },
  { propId: 'crate', width: 2.4, height: 1.6, knockable: true },
  { propId: 'domino_block', width: 2.6, height: 3.6, knockable: true },
  { propId: 'rock_cluster', width: 3.2, height: 1.8, knockable: true, heavy: true },
  { propId: 'physics_ball', width: 2.6, height: 2.2, knockable: true },
  { propId: 'trampoline', width: 5.2, height: 1.1, knockable: false },
  { propId: 'mud_puddle', width: 7.4, height: 0.25, knockable: false },
  { propId: 'swing_gate', width: 8.6, height: 4.8, knockable: false },
  { propId: 'color_tunnel', width: 8.8, height: 5.2, knockable: false },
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
  variant?: CrashRaceVariant;
  eduCategory?: CrashEduCategory;
}

export function getHazardLength(hz: CrashHazardSpec, plan: CrashRacePlan): number {
  return hz.length ?? plan.rampLength;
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

  const variant: CrashRaceVariant = opts.variant ?? 'stunt';
  const eduCategory: CrashEduCategory = opts.eduCategory ?? 'mixed';
  const survivorSlot = variant === 'edu' ? (rng() < 0.72 ? 0 : Math.floor(rng() * count)) : (rng() < 0.7 ? 0 : Math.floor(rng() * count));
  const crashKinds: CrashRacerPlan['crashKind'][] = ['flip_launch', 'barrel_roll', 'side_swipe'];

  const racers: CrashRacerPlan[] = [];
  const crashZSlots = Array.from({ length: count - 1 }, (_, k) =>
    Math.round(finishZ * (0.3 + (k / Math.max(1, count - 1)) * 0.48) + (rng() - 0.5) * 18),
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
    const crashTriggerZ = variant === 'edu' ? (isSurvivor ? null : finishZ * 0.86) : (isSurvivor ? null : crashZSlots[crashCursor++]);
    const crashKind = isSurvivor ? 'none' : crashKinds[Math.floor(rng() * crashKinds.length)];
    racers.push({
      slotIndex: i,
      assetId: picked.assetId,
      label: picked.label,
      laneOffset: variant === 'edu' ? [-7.0, 0, 7.0][i] ?? spread * 6.8 : spread * (count === 3 ? 6.2 : laneHalfWidth - 2.4),
      colorHex: picked.colorHex,
      isHero,
      baseSpeed: variant === 'edu' ? 43.5 + (isSurvivor ? 1.8 : rng() * 1.6) : (isSurvivor ? 49.5 : 44.5 + rng() * 4.5) + (isHero ? 1.2 : 0),
      crashTriggerZ,
      crashKind,
    });
  }

  const hazards: CrashHazardSpec[] = [];
  let eduQuestions: CrashEduQuestion[] | undefined;

  if (variant === 'edu') {
    eduQuestions = buildCrashEduCheckpoints(eduCategory, finishZ, rng);
    for (const q of eduQuestions) {
      for (const g of q.gates) {
        if (!g.isCorrect) {
          hazards.push({
            id: `hz_edu_barrel_${q.index}_${g.laneIndex}`,
            z: q.z + 2.8,
            laneX: g.laneX,
            kind: 'barrel_pack',
            width: 3.8,
            height: 1.7,
            knockable: true,
            heavy: true,
          });
        }
      }
    }
    // Add one scenic jump ramp between checkpoints far past the first gate for thrill
    const rampZ = eduQuestions.length > 0 ? Math.round((eduQuestions[0].z + (eduQuestions[1]?.z ?? finishZ - 40)) * 0.5) : 160;
    if (rampZ < finishZ - 55) {
      hazards.push({
        id: 'hz_edu_ramp_mid',
        z: rampZ + CRASH_RAMP_LENGTH,
        laneX: 0,
        kind: 'ramp',
        width: 19.5,
        height: 2.6,
        length: CRASH_RAMP_LENGTH,
      });
    }
  } else {
    const pushPlugin = (id: string, z: number, laneX: number, forcedProp?: string) => {
      const pick = forcedProp
        ? (PLUGIN_OBSTACLE_POOL.find((p) => p.propId === forcedProp) ?? PLUGIN_OBSTACLE_POOL[0])
        : PLUGIN_OBSTACLE_POOL[Math.floor(rng() * PLUGIN_OBSTACLE_POOL.length)];
      const variantId = pick.variants ? pick.variants[Math.floor(rng() * pick.variants.length)] : undefined;
      const safeX = (pick.propId === 'swing_gate' || pick.propId === 'color_tunnel') ? 0 : laneX;
      hazards.push({
        id, z, laneX: safeX, kind: 'plugin_prop', propId: pick.propId, variantId,
        width: pick.width, height: pick.height, knockable: pick.knockable, heavy: pick.heavy,
      });
    };

    let idx = 0;
    for (let z = 34; z < finishZ - 42; z += 22) {
      if (idx % 4 === 0) {
        const isBridge = idx % 8 === 4;
        const len = isBridge ? 17.0 : CRASH_RAMP_LENGTH;
        hazards.push({
          id: `hz_${isBridge ? 'bridge' : 'ramp'}_${idx}`,
          z: z + len,
          laneX: ((idx / 4) % 3 - 1) * 5.2,
          kind: isBridge ? 'bridge_jump' : 'ramp',
          width: isBridge ? 9.2 : 8.8,
          height: isBridge ? 3.9 : (trackStyle === 'mega_ramp' ? 4.1 : 3.2),
          length: len,
        });
        if (z + 6 < finishZ - 42) {
          const oppSide = ((idx / 4) % 3 - 1) >= 0 ? -6.5 : 6.5;
          hazards.push({ id: `hz_barrel_r_${idx}`, z: z + 5, laneX: oppSide, kind: 'barrel_pack', width: 3.8, height: 1.7, knockable: true, heavy: true });
        }
      } else if (idx % 4 === 1) {
        pushPlugin(`hz_pa_${idx}`, z, -5.8);
        pushPlugin(`hz_pb_${idx}`, z + 4, 5.8);
      } else if (idx % 4 === 2) {
        if (idx % 8 === 2) {
          pushPlugin(`hz_tramp_${idx}`, z, (rng() < 0.5 ? -1 : 1) * 2.5, 'trampoline');
        } else {
          hazards.push({ id: `hz_barrel_${idx}`, z, laneX: 0, kind: 'barrel_pack', width: 3.8, height: 1.7, knockable: true, heavy: true });
        }
        pushPlugin(`hz_pc_${idx}`, z + 8, (rng() < 0.5 ? -6.4 : 6.4));
      } else {
        const lanePick = idx % 12 === 3 ? 'swing_gate' : idx % 12 === 7 ? 'color_tunnel' : 'domino_block';
        pushPlugin(`hz_pd_${idx}`, z, lanePick === 'domino_block' ? (rng() - 0.5) * 8 : 0, lanePick);
      }
      idx += 1;
    }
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
    variant,
    eduCategory,
    eduQuestions,
  };
}

/** Exact continuous vertical ramp/bridge profile shared 1:1 by pure physics & 3D ExtrudeGeometry wedges. */
export function sampleCrashTrackElevation(plan: CrashRacePlan, x: number, z: number): number {
  let y = 0;
  for (const hz of plan.hazards) {
    if (hz.kind !== 'ramp' && hz.kind !== 'bridge_jump') continue;
    const dx = Math.abs(x - hz.laneX);
    if (dx > hz.width * 0.56) continue;
    const len = getHazardLength(hz, plan);
    const zStart = hz.z - len;
    const dz = z - zStart;
    if (dz >= 0 && dz <= len) {
      const t = dz / len;
      y = Math.max(y, t * t * hz.height);
    }
  }
  return y;
}

/** Exact slope pitch angle (rad, positive = nose UP) for smooth ramp/bridge climbing. */
export function sampleCrashTrackSlopeRad(plan: CrashRacePlan, x: number, z: number): number {
  let slope = 0;
  let bestY = -1;
  for (const hz of plan.hazards) {
    if (hz.kind !== 'ramp' && hz.kind !== 'bridge_jump') continue;
    const dx = Math.abs(x - hz.laneX);
    if (dx > hz.width * 0.56) continue;
    const len = getHazardLength(hz, plan);
    const dz = z - (hz.z - len);
    if (dz >= 0 && dz <= len) {
      const t = dz / len;
      const y = t * t * hz.height;
      if (y >= bestY) {
        bestY = y;
        slope = Math.atan2((2 * t * hz.height) / len, 1);
      }
    }
  }
  return slope;
}

/** Finds a ramp or bridge whose crest `hz.z` was crossed between `prevZ` and `nextZ` (guaranteed launch!). */
export function findCrossedCrashRamp(
  plan: CrashRacePlan,
  x: number,
  prevZ: number,
  nextZ: number,
) {
  for (const hz of plan.hazards) {
    if (hz.kind !== 'ramp' && hz.kind !== 'bridge_jump') continue;
    if (prevZ <= hz.z && nextZ > hz.z && Math.abs(x - hz.laneX) <= hz.width * 0.58) {
      return hz;
    }
  }
  return null;
}
